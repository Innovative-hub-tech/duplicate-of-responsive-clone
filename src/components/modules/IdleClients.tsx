import React from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Phone, Mail, MessageCircle, Clock } from 'lucide-react';

const IdleClients: React.FC = () => {
  const { getIdleClients, currentUser, updateClient } = useApp();
  
  const idleClients = getIdleClients().filter(c => {
    if (currentUser?.role === 'admin' || currentUser?.role === 'global_admin') return true;

    if (currentUser?.department === 'Finance') {
      // Finance works a shared queue
      return c.currentDepartment === 'Finance';
    }

    if (currentUser?.department === 'Business Development Office') {
      // Per-user idle list (clients assigned to me in BDO)
      return c.currentDepartment === 'Business Development Office' && c.assignedTo === currentUser.id;
    }

    return c.currentDepartment === currentUser?.department && c.assignedTo === currentUser?.id;
  });

  const getDaysSinceContact = (lastActivity?: Date) => {
    if (!lastActivity) return 'N/A';
    const days = Math.floor((Date.now() - new Date(lastActivity).getTime()) / (1000 * 60 * 60 * 24));
    return `${days} days`;
  };

  const handleContact = (clientId: string, type: 'call' | 'email' | 'whatsapp', contact: string) => {
    updateClient(clientId, { lastActivity: new Date() });
    
    if (type === 'call') window.open(`tel:${contact}`);
    else if (type === 'email') window.open(`mailto:${contact}`);
    else if (type === 'whatsapp') window.open(`https://wa.me/${contact.replace(/\D/g, '')}`, '_blank');
  };

  return (
    <div className="module-card">
      <div className="flex items-center gap-2 mb-6">
        <Clock className="w-6 h-6 text-warning" />
        <h2 className="text-2xl font-bold text-primary">Idle Clients (48+ hours)</h2>
      </div>
      
      {idleClients.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No idle clients. All clients have been contacted within the last 48 hours.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {idleClients.map((client) => (
            <div key={client.id} className="border border-warning/50 bg-warning/5 rounded-lg p-4">
              <div className="flex flex-col sm:flex-row justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-lg">{client.name}</h3>
                  <p className="text-sm text-muted-foreground">{client.package}</p>
                  <p className="text-sm text-muted-foreground">{client.invoiceNo}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs bg-warning/20 text-warning px-2 py-1 rounded">
                      Last contact: {getDaysSinceContact(client.lastActivity)}
                    </span>
                    {client.currentDepartment && (
                      <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                        {client.currentDepartment}
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  <Button 
                    size="sm" 
                    className="bg-success hover:bg-success/90"
                    onClick={() => handleContact(client.id, 'call', client.phone)}
                  >
                    <Phone className="w-4 h-4 mr-1" />
                    Call
                  </Button>
                  <Button 
                    size="sm" 
                    className="bg-info hover:bg-info/90"
                    onClick={() => handleContact(client.id, 'email', client.email)}
                  >
                    <Mail className="w-4 h-4 mr-1" />
                    Email
                  </Button>
                  <Button 
                    size="sm" 
                    className="bg-green-500 hover:bg-green-600"
                    onClick={() => handleContact(client.id, 'whatsapp', client.phone)}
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

export default IdleClients;
