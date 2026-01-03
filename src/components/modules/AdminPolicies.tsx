import React, { useMemo, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Edit, Trash2, Plus, Eye, Send } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const AdminPolicies: React.FC = () => {
  const { policies, addPolicy, updatePolicy, deletePolicy, users, currentUser, addNotification } = useApp();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingPolicy, setViewingPolicy] = useState<typeof policies[0] | null>(null);
  const [formData, setFormData] = useState({ title: '', description: '', content: '' });

  const [showTransferDialog, setShowTransferDialog] = useState(false);
  const [transferPolicy, setTransferPolicy] = useState<typeof policies[0] | null>(null);
  const [transferUserId, setTransferUserId] = useState<string>('');

  const activeUsers = useMemo(() => users.filter(u => u.status === 'active'), [users]);

  const handleSubmit = () => {
    if (!formData.title || !formData.description) {
      toast({ title: 'Error', description: 'Please fill required fields', variant: 'destructive' });
      return;
    }
    if (editingId) {
      updatePolicy(editingId, formData);
      toast({ title: 'Policy updated' });
    } else {
      addPolicy(formData);
      toast({ title: 'Policy added' });
    }
    setShowDialog(false);
    setFormData({ title: '', description: '', content: '' });
    setEditingId(null);
  };

  const handleEdit = (policy: typeof policies[0]) => {
    setEditingId(policy.id);
    setFormData({ title: policy.title, description: policy.description, content: policy.content });
    setShowDialog(true);
  };

  const handleDelete = (id: string) => {
    deletePolicy(id);
    toast({ title: 'Policy deleted' });
  };

  const handleView = (policy: typeof policies[0]) => {
    setViewingPolicy(policy);
    setShowViewDialog(true);
  };

  const openTransfer = (policy: typeof policies[0]) => {
    setTransferPolicy(policy);
    setTransferUserId('');
    setShowTransferDialog(true);
  };

  const handleTransfer = async () => {
    if (!transferPolicy || !transferUserId) {
      toast({ title: 'Error', description: 'Please select a user', variant: 'destructive' });
      return;
    }

    const targetUser = users.find(u => u.id === transferUserId);

    await addNotification({
      type: 'system',
      message: `Policy shared by ${currentUser?.name || 'Admin'}: ${transferPolicy.title}`,
      read: false,
      targetModule: 'admin-policies',
      targetId: transferPolicy.id,
      userId: transferUserId,
    });

    toast({
      title: 'Policy transferred',
      description: `Sent to ${targetUser?.name || 'selected user'}`,
    });

    setShowTransferDialog(false);
    setTransferPolicy(null);
    setTransferUserId('');
  };

  return (
    <div className="space-y-6">
      <div className="module-card">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-primary">Company Policies</h2>
          <Button onClick={() => { setEditingId(null); setFormData({ title: '', description: '', content: '' }); setShowDialog(true); }}>
            <Plus className="w-4 h-4 mr-2" />Add New Policy
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {policies.map((policy) => (
            <div key={policy.id} className="bg-card rounded-lg shadow-sm p-5 border-l-4 border-primary hover:-translate-y-1 transition-transform">
              <h3 className="font-semibold text-primary mb-2">{policy.title}</h3>
              <p className="text-sm text-muted-foreground mb-3">{policy.description}</p>
              <div className="text-xs text-muted-foreground mb-4">Last updated: {new Date(policy.lastUpdated).toLocaleDateString()}</div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => handleView(policy)}><Eye className="w-4 h-4 mr-1" />View</Button>
                <Button size="sm" variant="outline" onClick={() => handleEdit(policy)}><Edit className="w-4 h-4" /></Button>
                <Button size="sm" variant="outline" onClick={() => openTransfer(policy)}><Send className="w-4 h-4 mr-1" />Transfer</Button>
                <Button size="sm" variant="outline" className="text-destructive" onClick={() => handleDelete(policy.id)}><Trash2 className="w-4 h-4" /></Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingId ? 'Edit Policy' : 'Add New Policy'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div><label className="text-sm font-medium mb-2 block">Title *</label><Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} /></div>
            <div><label className="text-sm font-medium mb-2 block">Description *</label><Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={2} /></div>
            <div><label className="text-sm font-medium mb-2 block">Full Content</label><Textarea value={formData.content} onChange={(e) => setFormData({ ...formData, content: e.target.value })} rows={6} /></div>
            <div className="flex gap-3"><Button variant="outline" onClick={() => setShowDialog(false)} className="flex-1">Cancel</Button><Button onClick={handleSubmit} className="flex-1">{editingId ? 'Update' : 'Add'} Policy</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{viewingPolicy?.title}</DialogTitle></DialogHeader>
          <div className="py-4">
            <p className="text-muted-foreground mb-4">{viewingPolicy?.description}</p>
            <div className="bg-muted p-4 rounded-lg whitespace-pre-wrap">{viewingPolicy?.content || 'No detailed content available.'}</div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showTransferDialog} onOpenChange={setShowTransferDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfer Policy</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="text-sm text-muted-foreground">
              Select a user to send: <span className="font-medium text-foreground">{transferPolicy?.title}</span>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">User</label>
              <Select value={transferUserId} onValueChange={setTransferUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a user" />
                </SelectTrigger>
                <SelectContent>
                  {activeUsers.map(u => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name} ({u.department})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setShowTransferDialog(false)}>Cancel</Button>
              <Button className="flex-1" onClick={handleTransfer} disabled={!transferUserId}>Transfer</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPolicies;
