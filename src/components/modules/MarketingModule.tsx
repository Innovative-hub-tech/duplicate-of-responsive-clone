import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Send, Eye } from 'lucide-react';
import LeadDetails from './LeadDetails';

const MarketingModule: React.FC = () => {
  const { leads, clients, currentUser, users, transferLead } = useApp();
  const { toast } = useToast();
  const [showTransferDialog, setShowTransferDialog] = useState(false);
  const [transferLeadId, setTransferLeadId] = useState('');
  const [transferUserId, setTransferUserId] = useState('');
  const [selectedLead, setSelectedLead] = useState<string | null>(null);

  // Filter leads created by the current user only - exclude transferred leads from main queue
  const userLeads = leads.filter(l => l.createdBy === currentUser?.id && l.status !== 'Transferred');
  const allUserLeads = leads.filter(l => l.createdBy === currentUser?.id);
  const marketingLeads = allUserLeads.filter(l => l.source === 'Social Media' || l.source === 'Website');
  const transferredLeads = allUserLeads.filter(l => l.status === 'Transferred').length;
  const userLeadIds = userLeads.map(l => l.id);
  const convertedFromMarketing = clients.filter(c => userLeadIds.includes(c.leadId)).length;

  // Get BDO users for transfer
  const bdoUsers = users.filter(u => u.department === 'Business Development Office' && u.status === 'active');

  const openTransferDialog = (leadId: string) => {
    setTransferLeadId(leadId);
    setShowTransferDialog(true);
  };

  const handleTransfer = () => {
    if (!transferLeadId || !transferUserId) {
      toast({ title: 'Error', description: 'Please select a user', variant: 'destructive' });
      return;
    }
    
    transferLead(transferLeadId, 'Business Development Office', transferUserId);
    toast({ title: 'Lead transferred successfully!' });
    setShowTransferDialog(false);
    setTransferLeadId('');
    setTransferUserId('');
  };

  // If a lead is selected, show the details view
  if (selectedLead) {
    const lead = leads.find(l => l.id === selectedLead);
    if (lead) {
      return <LeadDetails lead={lead} onBack={() => setSelectedLead(null)} />;
    }
  }

  return (
    <div className="space-y-6">
      <div className="module-card">
        <h2 className="text-2xl font-bold text-primary mb-6">Marketing Dashboard</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <div className="dashboard-card">
            <h3 className="text-sm text-muted-foreground mb-2">Leads Generated</h3>
            <div className="text-3xl font-bold text-primary">{marketingLeads.length}</div>
            <div className="text-sm text-success">+12% from last month</div>
          </div>
          <div className="dashboard-card">
            <h3 className="text-sm text-muted-foreground mb-2">Leads Transferred</h3>
            <div className="text-3xl font-bold text-primary">{transferredLeads}</div>
            <div className="text-sm text-muted-foreground">Leads transferred to BDO</div>
          </div>
          <div className="dashboard-card">
            <h3 className="text-sm text-muted-foreground mb-2">Conversion Rate</h3>
            <div className="text-3xl font-bold text-primary">
              {marketingLeads.length > 0 
                ? ((convertedFromMarketing / marketingLeads.length) * 100).toFixed(1) 
                : 0}%
            </div>
            <div className="text-sm text-muted-foreground">Lead to client conversion</div>
          </div>
          <div className="dashboard-card">
            <h3 className="text-sm text-muted-foreground mb-2">Performance Score</h3>
            <div className="text-3xl font-bold text-primary">78%</div>
            <div className="text-sm text-success">+5% from last month</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg p-6">
            <h3 className="text-xl font-bold mb-4">Campaign Performance</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span>Social Media Campaigns</span>
                <span className="font-bold">
                  {userLeads.filter(l => l.source === 'Social Media').length} leads
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>Website Conversions</span>
                <span className="font-bold">
                  {userLeads.filter(l => l.source === 'Website').length} leads
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>Referral Program</span>
                <span className="font-bold">
                  {userLeads.filter(l => l.source === 'Referral').length} leads
                </span>
              </div>
            </div>
          </div>

          <div className="module-card !mb-0">
            <h3 className="font-semibold text-primary mb-4">Lead Source Analytics</h3>
            <div className="space-y-3">
              {['Social Media', 'Website', 'Referral', 'Walk-in', 'Phone Call', 'Email'].map((source) => {
                const count = userLeads.filter(l => l.source === source).length;
                const percentage = userLeads.length > 0 ? (count / userLeads.length) * 100 : 0;
                return (
                  <div key={source}>
                    <div className="flex justify-between text-sm mb-1">
                      <span>{source}</span>
                      <span>{count} ({percentage.toFixed(0)}%)</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full gradient-primary rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="module-card">
        <h3 className="font-semibold text-primary mb-4">Marketing Leads</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted">
                <th className="p-3 text-left text-primary font-semibold">Name</th>
                <th className="p-3 text-left text-primary font-semibold hidden md:table-cell">Source</th>
                <th className="p-3 text-left text-primary font-semibold">Status</th>
                <th className="p-3 text-left text-primary font-semibold hidden sm:table-cell">Date</th>
                <th className="p-3 text-left text-primary font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {userLeads.map((lead) => (
                <tr key={lead.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                  <td className="p-3">
                    <div className="font-medium">{lead.name}</div>
                    <div className="text-sm text-muted-foreground">{lead.package}</div>
                  </td>
                  <td className="p-3 hidden md:table-cell">{lead.source}</td>
                  <td className="p-3">
                    <span className={`status-badge ${
                      lead.status === 'Ready' ? 'bg-success/20 text-success' :
                      lead.status === 'Interested' ? 'bg-info/20 text-info' :
                      lead.status === 'Transferred' ? 'bg-warning/20 text-warning' :
                      'bg-muted text-muted-foreground'
                    }`}>
                      {lead.status}
                    </span>
                  </td>
                  <td className="p-3 hidden sm:table-cell">
                    {new Date(lead.createdAt).toLocaleDateString()}
                  </td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => setSelectedLead(lead.id)}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View
                      </Button>
                      {lead.status !== 'Transferred' && lead.status !== 'Converted' && (
                        <Button 
                          size="sm" 
                          className="bg-warning hover:bg-warning/90"
                          onClick={() => openTransferDialog(lead.id)}
                        >
                          <Send className="w-4 h-4 mr-1" />
                          Transfer
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {userLeads.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No marketing leads yet
            </div>
          )}
        </div>
      </div>

      {/* Transfer Dialog */}
      <Dialog open={showTransferDialog} onOpenChange={setShowTransferDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfer Lead to BDO</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Select BDO User</label>
              <Select value={transferUserId} onValueChange={setTransferUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select user" />
                </SelectTrigger>
                <SelectContent>
                  {bdoUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>{user.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {bdoUsers.length === 0 && (
              <div className="text-sm text-muted-foreground text-center py-2">
                No active BDO users found
              </div>
            )}

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowTransferDialog(false)} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleTransfer} className="flex-1" disabled={!transferUserId}>
                Transfer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MarketingModule;
