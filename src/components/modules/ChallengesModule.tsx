import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { AlertTriangle, Plus, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const ChallengesModule: React.FC = () => {
  const { challenges, addChallenge, updateChallenge, resolveChallenge, currentUser } = useApp();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
  });

  const isAdmin = currentUser?.department === 'Admin' || currentUser?.role === 'admin' || currentUser?.role === 'global_admin';

  const handleSubmit = () => {
    if (!formData.title || !formData.description) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }

    addChallenge({
      userId: currentUser?.id || '',
      userName: currentUser?.name || '',
      department: currentUser?.department || 'Customer Care',
      title: formData.title,
      description: formData.description,
      priority: formData.priority,
    });

    toast({ title: 'Success', description: 'Challenge reported successfully' });
    setShowDialog(false);
    setFormData({ title: '', description: '', priority: 'medium' });
  };

  const handleStatusChange = (id: string, status: 'open' | 'in_progress' | 'resolved') => {
    if (status === 'resolved') {
      resolveChallenge(id);
    } else {
      updateChallenge(id, { status });
    }
    toast({ title: 'Status updated' });
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-destructive text-destructive-foreground';
      case 'high': return 'bg-warning text-warning-foreground';
      case 'medium': return 'bg-info text-info-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'resolved': return <CheckCircle className="w-4 h-4 text-success" />;
      case 'in_progress': return <Clock className="w-4 h-4 text-warning" />;
      default: return <AlertCircle className="w-4 h-4 text-destructive" />;
    }
  };

  // Users see their own challenges, admins see all
  const filteredChallenges = isAdmin 
    ? challenges 
    : challenges.filter(c => c.userId === currentUser?.id);

  const urgentChallenges = filteredChallenges.filter(c => c.priority === 'urgent' && c.status !== 'resolved');

  return (
    <div className="module-card">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-6">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-6 h-6 text-warning" />
          <h2 className="text-2xl font-bold text-primary">Challenges & Issues</h2>
        </div>
        <Button onClick={() => setShowDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Report Issue
        </Button>
      </div>

      {isAdmin && urgentChallenges.length > 0 && (
        <div className="bg-destructive/10 border-2 border-destructive rounded-lg p-4 mb-6 animate-pulse">
          <h3 className="font-bold text-destructive flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5" />
            URGENT ISSUES ({urgentChallenges.length})
          </h3>
          <div className="space-y-2">
            {urgentChallenges.map(c => (
              <div key={c.id} className="bg-card p-3 rounded border border-destructive/50">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{c.title}</p>
                    <p className="text-sm text-muted-foreground">{c.userName} - {c.department}</p>
                  </div>
                  {isAdmin && (
                    <Select
                      value={c.status}
                      onValueChange={(v) => handleStatusChange(c.id, v as any)}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="resolved">Resolved</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Tabs defaultValue="open">
        <TabsList>
          <TabsTrigger value="open">Open ({filteredChallenges.filter(c => c.status === 'open').length})</TabsTrigger>
          <TabsTrigger value="in_progress">In Progress</TabsTrigger>
          <TabsTrigger value="resolved">Resolved</TabsTrigger>
        </TabsList>

        {['open', 'in_progress', 'resolved'].map(status => (
          <TabsContent key={status} value={status}>
            <div className="space-y-4">
              {filteredChallenges
                .filter(c => c.status === status)
                .sort((a, b) => {
                  const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
                  return priorityOrder[a.priority] - priorityOrder[b.priority];
                })
                .map(challenge => (
                  <div key={challenge.id} className="border border-border rounded-lg p-4">
                    <div className="flex flex-col sm:flex-row justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {getStatusIcon(challenge.status)}
                          <h4 className="font-semibold">{challenge.title}</h4>
                          <span className={`text-xs px-2 py-0.5 rounded ${getPriorityColor(challenge.priority)}`}>
                            {challenge.priority.toUpperCase()}
                          </span>
                          {challenge.status === 'resolved' && (
                            <span className="text-xs px-2 py-0.5 rounded bg-success/20 text-success font-medium">
                              RESOLVED
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{challenge.description}</p>
                        <div className="flex gap-3 text-xs text-muted-foreground">
                          <span>By: {challenge.userName}</span>
                          <span>Dept: {challenge.department}</span>
                          <span>{new Date(challenge.createdAt).toLocaleDateString()}</span>
                          {challenge.resolvedAt && (
                            <span className="text-success">Resolved: {new Date(challenge.resolvedAt).toLocaleDateString()}</span>
                          )}
                        </div>
                      </div>
                      
                      {isAdmin && challenge.status !== 'resolved' && (
                        <Select
                          value={challenge.status}
                          onValueChange={(v) => handleStatusChange(challenge.id, v as any)}
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="open">Open</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="resolved">Resolved</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>
                ))}
                
              {filteredChallenges.filter(c => c.status === status).length === 0 && (
                <p className="text-center py-8 text-muted-foreground">
                  No {status.replace('_', ' ')} issues
                </p>
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report Challenge/Issue</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Title *</label>
              <Input
                placeholder="Brief title of the issue"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Description *</label>
              <Textarea
                placeholder="Describe the challenge or issue in detail"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Priority</label>
              <Select
                value={formData.priority}
                onValueChange={(v) => setFormData({ ...formData, priority: v as any })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowDialog(false)} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleSubmit} className="flex-1">
                Submit Report
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ChallengesModule;