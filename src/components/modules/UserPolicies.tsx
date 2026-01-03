import React, { useMemo, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Eye, FileText } from 'lucide-react';

const UserPolicies: React.FC = () => {
  const { notifications, policies, currentUser, markNotificationRead } = useApp();
  const [viewingPolicy, setViewingPolicy] = useState<typeof policies[0] | null>(null);
  const [showViewDialog, setShowViewDialog] = useState(false);

  // Get policies that were transferred to this user (via notifications)
  const transferredPolicies = useMemo(() => {
    if (!currentUser) return [];
    
    // Find notifications for policies transferred to current user
    const policyNotifications = notifications.filter(
      n => n.userId === currentUser.id && 
           n.targetModule === 'admin-policies' && 
           n.targetId
    );
    
    // Get unique policy IDs
    const policyIds = [...new Set(policyNotifications.map(n => n.targetId))];
    
    // Get the actual policies
    return policyIds
      .map(id => policies.find(p => p.id === id))
      .filter(Boolean) as typeof policies;
  }, [notifications, policies, currentUser]);

  const handleView = (policy: typeof policies[0]) => {
    setViewingPolicy(policy);
    setShowViewDialog(true);
    
    // Mark related notifications as read
    notifications
      .filter(n => n.targetId === policy.id && n.userId === currentUser?.id && !n.read)
      .forEach(n => markNotificationRead(n.id));
  };

  if (transferredPolicies.length === 0) {
    return (
      <div className="module-card">
        <h2 className="text-2xl font-bold text-primary mb-6">My Policies</h2>
        <div className="text-center py-12 text-muted-foreground">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No policies have been shared with you yet.</p>
          <p className="text-sm mt-2">When an admin transfers a policy to you, it will appear here.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="module-card">
      <h2 className="text-2xl font-bold text-primary mb-6">My Policies</h2>
      <p className="text-muted-foreground mb-6">Policies that have been shared with you by the admin.</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {transferredPolicies.map((policy) => (
          <div key={policy.id} className="bg-card rounded-lg shadow-sm p-5 border-l-4 border-primary hover:-translate-y-1 transition-transform">
            <h3 className="font-semibold text-primary mb-2">{policy.title}</h3>
            <p className="text-sm text-muted-foreground mb-3">{policy.description}</p>
            <div className="text-xs text-muted-foreground mb-4">
              Last updated: {new Date(policy.lastUpdated).toLocaleDateString()}
            </div>
            <Button size="sm" variant="outline" onClick={() => handleView(policy)}>
              <Eye className="w-4 h-4 mr-1" />View Policy
            </Button>
          </div>
        ))}
      </div>

      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{viewingPolicy?.title}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-muted-foreground mb-4">{viewingPolicy?.description}</p>
            <div className="bg-muted p-4 rounded-lg whitespace-pre-wrap">
              {viewingPolicy?.content || 'No detailed content available.'}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UserPolicies;
