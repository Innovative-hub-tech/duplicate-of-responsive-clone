import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Eye, Phone, Send, RotateCcw, UserCheck } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Department, Client } from '@/types/crm';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, ChevronUp, CheckCircle, ArrowRight } from 'lucide-react';
import ClientDetailView from './ClientDetailView';

const ClientsList: React.FC = () => {
  const { clients, currentUser, transferClient, reactivateClient, leads, users } = useApp();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [showTransferDialog, setShowTransferDialog] = useState(false);
  const [transferClientId, setTransferClientId] = useState('');
  const [transferDept, setTransferDept] = useState<Department | ''>('');
  const [transferUserId, setTransferUserId] = useState('');
  const [expandedSummary, setExpandedSummary] = useState<string | null>(null);
  const [showDetailView, setShowDetailView] = useState(false);

  // Filter clients based on current user's department and assignment
  const getFilteredClients = () => {
    let filtered = clients;
    
    if (currentUser?.role === 'admin' || currentUser?.role === 'global_admin') {
      // Admins see all clients
      filtered = clients;
    } else if (currentUser?.department === 'Business Development Office') {
      // BDO sees all clients that are currently in BDO department OR were transferred from BDO
      filtered = clients.filter(c => 
        c.currentDepartment === 'Business Development Office' || 
        c.transferredFrom === 'Business Development Office' ||
        (c.bdoTransferredTo && c.assignedTo === currentUser?.id)
      );
    } else if (currentUser?.department === 'Admission') {
      // Admission sees clients transferred to their department and assigned to them
      filtered = clients.filter(c => 
        c.currentDepartment === 'Admission' && 
        (c.assignedTo === currentUser?.id || !c.assignedTo)
      );
    } else if (currentUser?.department === 'Visa') {
      // Visa sees clients transferred to their department and assigned to them
      filtered = clients.filter(c => 
        c.currentDepartment === 'Visa' && 
        (c.assignedTo === currentUser?.id || !c.assignedTo)
      );
    } else if (currentUser?.department === 'Finance') {
      // Finance sees ALL clients that are in Finance or have been in Finance
      // Finance should retain visibility of all transferred clients
      filtered = clients.filter(c => c.currentDepartment === 'Finance');
    } else {
      // Other departments see clients in their department
      filtered = clients.filter(c => c.currentDepartment === currentUser?.department);
    }
    
    return filtered.filter(client =>
      client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.invoiceNo.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const filteredClients = getFilteredClients();

  const departmentUsers = users.filter(u => u.department === transferDept && u.status === 'active');

  const handleTransfer = () => {
    if (!transferDept || !transferClientId || !transferUserId) {
      toast({ title: 'Error', description: 'Please select a department and user', variant: 'destructive' });
      return;
    }
    
    transferClient(transferClientId, transferDept, transferUserId);
    toast({ title: 'Client transferred successfully!' });
    setShowTransferDialog(false);
    setTransferDept('');
    setTransferUserId('');
    setTransferClientId('');
  };

  const openTransferDialog = (clientId: string) => {
    setTransferClientId(clientId);
    setShowTransferDialog(true);
  };

  const handleReactivate = (clientId: string) => {
    reactivateClient(clientId);
    toast({ title: 'Client reactivated', description: 'Client has been moved back to BDO queue' });
  };

  const canReactivate = currentUser?.department === 'Business Development Office' || currentUser?.role === 'admin' || currentUser?.role === 'global_admin';

  // Check if client can be reactivated - BDO can reactivate clients unlimited times
  // Shows reactivate button for any client NOT currently in BDO
  const canShowReactivate = (client: Client) => {
    return canReactivate && 
           client.currentDepartment !== 'Business Development Office';
  };

  // Check if user can transfer this client
  // BDO can transfer clients that are currently in BDO department - unlimited times
  // Other departments can also transfer clients in their department
  const canTransferClient = (client: Client) => {
    if (currentUser?.role === 'admin' || currentUser?.role === 'global_admin') {
      return true; // Admins can transfer any client
    }
    if (currentUser?.department === 'Business Development Office') {
      return client.currentDepartment === 'Business Development Office';
    }
    // Finance, Admission, Visa can transfer clients in their department
    if (currentUser?.department === client.currentDepartment) {
      return true;
    }
    return false;
  };

  const getClientSummary = (client: Client) => {
    const lead = leads.find(l => l.id === client.leadId);
    const activities = lead?.activities || [];
    const recentNotes = activities.slice(-3).map(a => a.content).join(' | ');
    return recentNotes || 'No activity summary available.';
  };

  const getDaysOnQueue = (date?: Date) => {
    if (!date) return 0;
    const now = new Date();
    const assigned = new Date(date);
    const diffTime = Math.abs(now.getTime() - assigned.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const handleViewDetails = (client: Client) => {
    setSelectedClient(client);
    setShowDetailView(true);
  };

  // Show detail view
  if (showDetailView && selectedClient) {
    return (
      <ClientDetailView
        client={selectedClient}
        onBack={() => {
          setShowDetailView(false);
          setSelectedClient(null);
        }}
        showTransferButton={currentUser?.department === 'Business Development Office' && selectedClient.currentDepartment === 'Business Development Office' && !selectedClient.bdoTransferredTo}
        showFinanceClearance={false}
        allowedTransferDepts={currentUser?.department === 'Finance'
          ? ['Admission', 'Visa', 'Business Development Office']
          : ['Admission', 'Visa', 'Finance']
        }
      />
    );
  }

  return (
    <div className="module-card">
      <h2 className="text-2xl font-bold text-primary mb-6">Clients</h2>
      
      <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
        <div className="flex gap-2">
          <Input
            placeholder="Search clients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-64"
          />
          <Button variant="outline" size="icon">
            <Search className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {filteredClients.map((client) => (
          <div key={client.id} className="border border-border rounded-lg overflow-hidden">
            <Collapsible open={expandedSummary === client.id} onOpenChange={() => setExpandedSummary(expandedSummary === client.id ? null : client.id)}>
              <CollapsibleTrigger asChild>
                <div className="p-4 bg-card hover:bg-muted cursor-pointer transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <div className="font-medium">{client.name}</div>
                        <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">
                          {client.invoiceNo}
                        </span>
                        {client.currentDepartment && (
                          <span className="text-xs bg-info/10 text-info px-2 py-0.5 rounded">
                            {client.currentDepartment}
                          </span>
                        )}
                        {client.bdoTransferredTo && currentUser?.department === 'Business Development Office' && (
                          <span className="text-xs bg-warning/10 text-warning px-2 py-0.5 rounded flex items-center gap-1">
                            <ArrowRight className="w-3 h-3" />
                            {client.bdoTransferredTo}
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {client.package} • {getDaysOnQueue(client.assignedAt)} days on queue
                      </div>
                      {/* Show finance clearances as multiple ticks */}
                      {client.financeClearances && client.financeClearances.length > 0 && (
                        <div className="flex items-center gap-1 mt-1 flex-wrap">
                          {client.financeClearances.map((clearance, idx) => (
                            <div key={clearance.id} className="flex items-center gap-0.5" title={`Transfer #${clearance.transferNumber}: Cleared by ${clearance.clearedBy}`}>
                              <CheckCircle className="w-3 h-3 text-success" />
                              <span className="text-xs text-success">#{clearance.transferNumber}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {client.financeCleared && !client.financeClearances?.length && (
                        <div className="flex items-center gap-1 mt-1">
                          <CheckCircle className="w-3 h-3 text-success" />
                          <span className="text-xs text-success">Finance Cleared</span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right mr-4">
                        <div className="font-medium text-success">₦{client.amountPaid.toLocaleString()}</div>
                        <div className="text-xs text-muted-foreground">Balance: ₦{client.balance.toLocaleString()}</div>
                      </div>
                      {expandedSummary === client.id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </div>
                </div>
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <div className="p-4 bg-muted/50 border-t border-border">
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Email:</span>
                      <p>{client.email}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Phone:</span>
                      <p>{client.phone}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Status:</span>
                      <p className="capitalize">{client.currentDepartment}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-muted-foreground">Balance:</span>
                      <p>₦{client.balance.toLocaleString()}</p>
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <span className="text-sm font-medium text-muted-foreground">Activity Summary:</span>
                    <p className="text-sm mt-1">{getClientSummary(client)}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleViewDetails(client)}>
                      <Eye className="w-4 h-4 mr-2" />
                      View Details
                    </Button>
                    <Button size="sm" variant="outline" className="bg-success/10" onClick={() => window.open(`tel:${client.phone}`)}>
                      <Phone className="w-4 h-4 mr-2" />
                      Call
                    </Button>
                    {canTransferClient(client) && (
                      <Button size="sm" variant="outline" className="bg-warning/10" onClick={() => openTransferDialog(client.id)}>
                        <Send className="w-4 h-4 mr-2" />
                        Transfer
                      </Button>
                    )}
                    {canShowReactivate(client) && (
                      <Button size="sm" variant="outline" className="bg-info/10" onClick={() => handleReactivate(client.id)}>
                        <RotateCcw className="w-4 h-4 mr-2" />
                        Reactivate
                      </Button>
                    )}
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        ))}
      </div>
      
      {filteredClients.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          No clients found
        </div>
      )}

      {/* Transfer Dialog with User Selection */}
      <Dialog open={showTransferDialog} onOpenChange={setShowTransferDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfer Client</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Select Department</label>
              <Select value={transferDept} onValueChange={(v) => { setTransferDept(v as Department); setTransferUserId(''); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {currentUser?.department === 'Finance' ? (
                    <>
                      <SelectItem value="Admission">Admission</SelectItem>
                      <SelectItem value="Visa">Visa</SelectItem>
                      <SelectItem value="Business Development Office">Business Development Office</SelectItem>
                    </>
                  ) : (
                    <>
                      <SelectItem value="Admission">Admission</SelectItem>
                      <SelectItem value="Visa">Visa</SelectItem>
                      <SelectItem value="Finance">Finance</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            {transferDept && departmentUsers.length > 0 && (
              <div>
                <label className="text-sm font-medium mb-2 block">Select User (Required)</label>
                <Select value={transferUserId} onValueChange={setTransferUserId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select user" />
                  </SelectTrigger>
                  <SelectContent>
                    {departmentUsers.map((user) => (
                      <SelectItem key={user.id} value={user.id}>{user.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {transferDept && departmentUsers.length === 0 && (
              <div className="text-sm text-muted-foreground text-center py-2">
                No active users found in {transferDept} department
              </div>
            )}

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowTransferDialog(false)} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleTransfer} className="flex-1" disabled={!transferDept || !transferUserId}>
                Transfer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ClientsList;
