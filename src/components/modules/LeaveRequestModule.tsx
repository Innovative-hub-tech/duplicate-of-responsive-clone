import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Eye } from 'lucide-react';

const LeaveRequestModule: React.FC = () => {
  const { currentUser, users, leaveRequests, addLeaveRequest, updateLeaveRequest, addNotification } = useApp();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    type: '',
    startDate: '',
    endDate: '',
    days: '',
    hrAssigned: '',
    reason: '',
  });
  const [selectedRequest, setSelectedRequest] = useState<any>(null);

  const isHR = currentUser?.department === 'HR' || currentUser?.role === 'admin' || currentUser?.role === 'global_admin';
  const hrStaff = users.filter(u => u.department === 'HR');
  const myRequests = leaveRequests.filter(r => r.staffId === currentUser?.id);
  
  // HR sees ALL requests from all departments (pending, approved, rejected)
  const allHRRequests = isHR 
    ? leaveRequests.sort((a, b) => {
        // Sort by status: pending first, then by date
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (a.status !== 'pending' && b.status === 'pending') return 1;
        return new Date(b.startDate).getTime() - new Date(a.startDate).getTime();
      })
    : [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.type || !formData.startDate || !formData.endDate || !formData.days || !formData.reason) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }

    addLeaveRequest({
      staffId: currentUser?.id || '',
      staffName: currentUser?.name || '',
      staffDepartment: currentUser?.department,
      type: formData.type as any,
      startDate: new Date(formData.startDate),
      endDate: new Date(formData.endDate),
      days: parseInt(formData.days),
      reason: formData.reason,
      hrAssigned: formData.hrAssigned,
    });

    toast({ title: 'Leave request submitted successfully!' });
    setFormData({
      type: '',
      startDate: '',
      endDate: '',
      days: '',
      hrAssigned: '',
      reason: '',
    });
  };

  const handleAction = (id: string, status: 'approved' | 'rejected') => {
    const request = leaveRequests.find(r => r.id === id);
    if (!request) return;

    if (request.status !== 'pending') {
      toast({
        title: 'Already processed',
        description: `This request was already ${request.status}.`,
        variant: 'destructive',
      });
      return;
    }

    updateLeaveRequest(id, status);

    // Notify the user about the decision
    addNotification({
      type: 'system',
      message: `Your leave request has been ${status}`,
      read: false,
      userId: request.staffId,
    });

    toast({ title: `Leave request ${status}` });
    setSelectedRequest(null);
  };

  return (
    <div className="space-y-6">
      <div className="module-card">
        <h2 className="text-2xl font-bold text-primary mb-6">Leave Management</h2>

        {isHR && (
          <div className="mb-8">
            <h3 className="font-semibold text-primary mb-4">
              Leave Request Queue ({allHRRequests.filter(r => r.status === 'pending').length} pending, {allHRRequests.length} total)
            </h3>
            <div className="border border-border rounded-lg p-4 max-h-96 overflow-y-auto">
              {allHRRequests.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No leave requests</p>
              ) : (
                <div className="space-y-4">
                  {allHRRequests.map((request) => (
                    <div key={request.id} className={`p-4 rounded-lg ${
                      request.status === 'pending' ? 'bg-muted' : 
                      request.status === 'approved' ? 'bg-success/10 border border-success/30' :
                      'bg-destructive/10 border border-destructive/30'
                    }`}>
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="font-medium">{request.staffName}</div>
                          <div className="text-sm text-muted-foreground">{request.type}</div>
                          {request.staffDepartment && (
                            <div className="text-xs text-info mt-1">Department: {request.staffDepartment}</div>
                          )}
                        </div>
                        <span className={`status-badge ${
                          request.status === 'approved' ? 'bg-success/20 text-success' :
                          request.status === 'rejected' ? 'bg-destructive/20 text-destructive' :
                          'bg-warning/20 text-warning'
                        }`}>
                          {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                        </span>
                      </div>
                      <div className="text-sm mb-3">
                        <span>{new Date(request.startDate).toLocaleDateString()}</span>
                        <span className="mx-2">to</span>
                        <span>{new Date(request.endDate).toLocaleDateString()}</span>
                        <span className="ml-2">({request.days} days)</span>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => setSelectedRequest(request)}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View Details
                        </Button>
                        {request.status === 'pending' && (
                          <>
                            <Button 
                              size="sm" 
                              className="bg-success hover:bg-success/90"
                              onClick={() => handleAction(request.id, 'approved')}
                            >
                              Approve
                            </Button>
                            <Button 
                              size="sm" 
                              variant="destructive"
                              onClick={() => handleAction(request.id, 'rejected')}
                            >
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div>
          <h3 className="font-semibold text-primary mb-4">Request Leave</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Staff Name</Label>
                <Input value={currentUser?.name || ''} readOnly />
              </div>
              <div className="space-y-2">
                <Label>Leave Type *</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value) => setFormData({ ...formData, type: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Annual Leave">Annual Leave</SelectItem>
                    <SelectItem value="Compassionate Leave">Compassionate Leave</SelectItem>
                    <SelectItem value="Sick Leave">Sick Leave</SelectItem>
                    <SelectItem value="Maternity Leave">Maternity Leave</SelectItem>
                    <SelectItem value="Paternity Leave">Paternity Leave</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date *</Label>
                <Input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>End Date *</Label>
                <Input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Number of Days *</Label>
                <Input
                  type="number"
                  value={formData.days}
                  onChange={(e) => setFormData({ ...formData, days: e.target.value })}
                  min="1"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Send to HR</Label>
                <Select
                  value={formData.hrAssigned}
                  onValueChange={(value) => setFormData({ ...formData, hrAssigned: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select HR Staff" />
                  </SelectTrigger>
                  <SelectContent>
                    {hrStaff.map((staff) => (
                      <SelectItem key={staff.id} value={staff.id}>{staff.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Reason *</Label>
              <Textarea
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                rows={3}
                required
              />
            </div>

            <Button type="submit" className="w-full">Submit Leave Request</Button>
          </form>
        </div>
      </div>

      <div className="module-card">
        <h3 className="font-semibold text-primary mb-4">My Leave Requests</h3>
        <div className="space-y-3">
          {myRequests.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No leave requests yet</p>
          ) : (
            myRequests.map((request) => (
              <div key={request.id} className="bg-muted p-4 rounded-lg flex justify-between items-center">
                <div>
                  <div className="font-medium">{request.type}</div>
                  <div className="text-sm text-muted-foreground">
                    {new Date(request.startDate).toLocaleDateString()} - {new Date(request.endDate).toLocaleDateString()} ({request.days} days)
                  </div>
                </div>
                <span className={`status-badge ${
                  request.status === 'approved' ? 'bg-success/20 text-success' :
                  request.status === 'rejected' ? 'bg-destructive/20 text-destructive' :
                  'bg-warning/20 text-warning'
                }`}>
                  {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Request Detail Dialog */}
      <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Leave Request Details</DialogTitle>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Staff Name</Label>
                  <p className="font-medium">{selectedRequest.staffName}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Department</Label>
                  <p className="font-medium">{selectedRequest.staffDepartment || 'N/A'}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Leave Type</Label>
                  <p className="font-medium">{selectedRequest.type}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Duration</Label>
                  <p className="font-medium">{selectedRequest.days} days</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Start Date</Label>
                  <p className="font-medium">{new Date(selectedRequest.startDate).toLocaleDateString()}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">End Date</Label>
                  <p className="font-medium">{new Date(selectedRequest.endDate).toLocaleDateString()}</p>
                </div>
              </div>
              <div>
                <Label className="text-muted-foreground">Reason</Label>
                <p className="font-medium mt-1">{selectedRequest.reason}</p>
              </div>
              {selectedRequest.status === 'pending' ? (
                <div className="flex gap-3 pt-4">
                  <Button
                    className="flex-1 bg-success hover:bg-success/90"
                    onClick={() => handleAction(selectedRequest.id, 'approved')}
                  >
                    Approve
                  </Button>
                  <Button
                    className="flex-1"
                    variant="destructive"
                    onClick={() => handleAction(selectedRequest.id, 'rejected')}
                  >
                    Reject
                  </Button>
                </div>
              ) : (
                <div className="pt-4">
                  <p className="text-sm text-muted-foreground">
                    This request has already been {selectedRequest.status}.
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LeaveRequestModule;