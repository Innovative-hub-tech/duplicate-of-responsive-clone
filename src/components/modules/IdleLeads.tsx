import React from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Phone, Mail, MessageCircle, Clock, AlertTriangle } from 'lucide-react';

const IdleLeads: React.FC = () => {
  const { getIdleLeads, currentUser, updateLead } = useApp();
  
  const idleLeads = getIdleLeads().filter(l => {
    if (currentUser?.role === 'admin' || currentUser?.role === 'global_admin') return true;
    // Per-user: only leads assigned to me
    return l.assignedTo === currentUser?.id;
  });

  const getDaysSinceContact = (lastActivity?: Date, createdAt?: Date) => {
    const date = lastActivity || createdAt;
    if (!date) return 'N/A';
    const days = Math.floor((Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24));
    return `${days} days`;
  };

  const handleContact = (leadId: string, type: 'call' | 'email' | 'whatsapp', contact: string) => {
    updateLead(leadId, { lastActivity: new Date() });
    
    if (type === 'call') window.open(`tel:${contact}`);
    else if (type === 'email') window.open(`mailto:${contact}`);
    else if (type === 'whatsapp') window.open(`https://wa.me/${contact.replace(/\D/g, '')}`, '_blank');
  };

  return (
    <div className="module-card">
      <div className="flex items-center gap-2 mb-6">
        <AlertTriangle className="w-6 h-6 text-warning" />
        <h2 className="text-2xl font-bold text-primary">Idle Leads (48+ hours)</h2>
      </div>

      <div className="bg-warning/10 border border-warning rounded-lg p-4 mb-6">
        <p className="text-sm text-warning-foreground">
          These leads have not been contacted for more than 48 hours. Please follow up immediately.
        </p>
      </div>
      
      {idleLeads.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No idle leads. All leads have been contacted within the last 48 hours.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {idleLeads.map((lead) => (
            <div key={lead.id} className="border border-warning/50 bg-warning/5 rounded-lg p-4">
              <div className="flex flex-col sm:flex-row justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-lg">{lead.name}</h3>
                  <p className="text-sm text-muted-foreground">{lead.package}</p>
                  <p className="text-sm text-muted-foreground">{lead.email}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs bg-warning/20 text-warning px-2 py-1 rounded">
                      Last contact: {getDaysSinceContact(lead.lastActivity, lead.createdAt)}
                    </span>
                    <span className={`text-xs px-2 py-1 rounded ${
                      lead.status === 'Interested' ? 'bg-info/20 text-info' :
                      lead.status === 'Ready' ? 'bg-success/20 text-success' :
                      'bg-muted text-muted-foreground'
                    }`}>
                      {lead.status}
                    </span>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  <Button 
                    size="sm" 
                    className="bg-success hover:bg-success/90"
                    onClick={() => handleContact(lead.id, 'call', lead.phone)}
                  >
                    <Phone className="w-4 h-4 mr-1" />
                    Call
                  </Button>
                  <Button 
                    size="sm" 
                    className="bg-info hover:bg-info/90"
                    onClick={() => handleContact(lead.id, 'email', lead.email)}
                  >
                    <Mail className="w-4 h-4 mr-1" />
                    Email
                  </Button>
                  <Button 
                    size="sm" 
                    className="bg-green-500 hover:bg-green-600"
                    onClick={() => handleContact(lead.id, 'whatsapp', lead.phone)}
                  >
                    <MessageCircle className="w-4 h-4 mr-1" />
                    WhatsApp
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default IdleLeads;
