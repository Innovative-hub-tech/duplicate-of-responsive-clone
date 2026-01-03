import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Eye, UserPlus, Phone } from 'lucide-react';
import LeadDetails from './LeadDetails';

const LeadsList: React.FC = () => {
  const { leads, setCurrentModule, currentUser } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLead, setSelectedLead] = useState<string | null>(null);

  // Filter leads based on user's department and assignment
  const getFilteredLeads = () => {
    let filtered = leads;
    
    // BDO users see leads they created OR assigned to them (not converted yet)
    if (currentUser?.department === 'Business Development Office' && currentUser?.role !== 'admin' && currentUser?.role !== 'global_admin') {
      filtered = leads.filter(l => 
        (l.assignedTo === currentUser.id || l.createdBy === currentUser.id) && 
        l.status !== 'Converted'
      );
    }
    // Customer Care sees leads they created or are assigned to (not transferred)
    else if (currentUser?.department === 'Customer Care') {
      filtered = leads.filter(l => 
        (l.assignedTo === currentUser.id || l.createdBy === currentUser.id) && 
        l.status !== 'Transferred' && 
        l.status !== 'Converted'
      );
    }
    // Marketing sees only leads they created
    else if (currentUser?.department === 'Marketing') {
      filtered = leads.filter(l => l.createdBy === currentUser.id);
    }
    // Admin sees all
    else if (currentUser?.role === 'admin' || currentUser?.role === 'global_admin') {
      filtered = leads;
    }
    
    return filtered.filter(lead =>
      lead.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.phone.includes(searchTerm)
    );
  };

  const filteredLeads = getFilteredLeads();

  if (selectedLead) {
    const lead = leads.find(l => l.id === selectedLead);
    if (lead) {
      return <LeadDetails lead={lead} onBack={() => setSelectedLead(null)} />;
    }
  }

  return (
    <div className="module-card">
      <h2 className="text-2xl font-bold text-primary mb-6">All Leads</h2>
      
      <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
        {(currentUser?.department === 'Customer Care' || 
          currentUser?.department === 'Business Development Office' ||
          currentUser?.department === 'Marketing' ||
          currentUser?.role === 'admin') && (
          <Button onClick={() => setCurrentModule('create-lead')}>
            <UserPlus className="w-4 h-4 mr-2" />
            Create New Lead
          </Button>
        )}
        
        <div className="flex gap-2">
          <Input
            placeholder="Search leads..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-64"
          />
          <Button variant="outline" size="icon">
            <Search className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-muted">
              <th className="p-3 text-left text-primary font-semibold">Name</th>
              <th className="p-3 text-left text-primary font-semibold hidden md:table-cell">Email</th>
              <th className="p-3 text-left text-primary font-semibold hidden sm:table-cell">Phone</th>
              <th className="p-3 text-left text-primary font-semibold">Status</th>
              <th className="p-3 text-left text-primary font-semibold hidden lg:table-cell">Source</th>
              <th className="p-3 text-left text-primary font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredLeads.map((lead) => (
              <tr key={lead.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                <td className="p-3">
                  <div className="font-medium">{lead.name}</div>
                  <div className="text-sm text-muted-foreground md:hidden">{lead.email}</div>
                </td>
                <td className="p-3 hidden md:table-cell">{lead.email}</td>
                <td className="p-3 hidden sm:table-cell">{lead.phone}</td>
                <td className="p-3">
                  <span className={`status-badge ${
                    lead.status === 'Ready' ? 'bg-success/20 text-success' :
                    lead.status === 'Interested' ? 'bg-info/20 text-info' :
                    lead.status === 'Converted' ? 'bg-primary/20 text-primary' :
                    lead.status === 'Transferred' ? 'bg-warning/20 text-warning' :
                    'bg-muted text-muted-foreground'
                  }`}>
                    {lead.status}
                  </span>
                </td>
                <td className="p-3 hidden lg:table-cell">{lead.source}</td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setSelectedLead(lead.id)}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="bg-success/10 hover:bg-success/20"
                      onClick={() => window.open(`tel:${lead.phone}`)}
                    >
                      <Phone className="w-4 h-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {filteredLeads.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No leads found
          </div>
        )}
      </div>
    </div>
  );
};

export default LeadsList;
