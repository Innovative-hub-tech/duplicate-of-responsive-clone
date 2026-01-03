import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Copy, RefreshCw, Eye, EyeOff, UserPlus, Save, Key } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Department } from '@/types/crm';

const HRModule: React.FC = () => {
  const { users, leaveRequests, updateLeaveRequest, updateUser, registerByHR, canRegisterInDepartment } = useApp();
  const { toast } = useToast();
  const [selectedStaff, setSelectedStaff] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState<Record<string, boolean>>({});
  const [userPasswords, setUserPasswords] = useState<Record<string, string>>({});
  const [showRegisterDialog, setShowRegisterDialog] = useState(false);
  
  // New user registration form
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: '',
    phone: '',
    department: '' as Department | '',
  });
  const [generatedCredentials, setGeneratedCredentials] = useState<{ username: string; password: string } | null>(null);

  const departments: Department[] = [
    'Customer Care',
    'Business Development Office',
    'Admission',
    'Visa',
    'Finance',
    'HR',
    'Marketing',
    'Admin',
  ];

  const generatePassword = (userId?: string) => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (userId) {
      setUserPasswords(prev => ({ ...prev, [userId]: password }));
      // Update password, initialPassword, and needsPasswordChange flag
      // This is for regenerating password for existing users - they should change on next login
      updateUser(userId, { password, initialPassword: password, needsPasswordChange: true });
      toast({ title: 'Password Generated', description: 'New password has been generated. User will be prompted to change it on next login.' });
    }
    return password;
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: 'Copied!', description: `${label} copied to clipboard` });
    } catch {
      toast({ title: 'Error', description: 'Failed to copy', variant: 'destructive' });
    }
  };

  const togglePasswordVisibility = (userId: string) => {
    setShowPassword(prev => ({ ...prev, [userId]: !prev[userId] }));
  };

  const handleLeaveAction = (id: string, status: 'approved' | 'rejected') => {
    updateLeaveRequest(id, status);
    toast({ title: `Leave request ${status}` });
  };

  const handleRegisterUser = async () => {
    if (!newUserForm.name || !newUserForm.email || !newUserForm.phone || !newUserForm.department) {
      toast({ title: 'Error', description: 'Please fill all fields', variant: 'destructive' });
      return;
    }

    const { canRegister, message } = canRegisterInDepartment(newUserForm.department);
    if (!canRegister) {
      toast({ title: 'Error', description: message, variant: 'destructive' });
      return;
    }

    // Check if email already exists
    if (users.some(u => u.email.toLowerCase() === newUserForm.email.toLowerCase())) {
      toast({ title: 'Error', description: 'Email already exists', variant: 'destructive' });
      return;
    }

    const password = generatePassword();

    const success = await registerByHR({
      name: newUserForm.name,
      email: newUserForm.email,
      phone: newUserForm.phone,
      department: newUserForm.department,
    }, password);

    if (success) {
      setGeneratedCredentials({ username: newUserForm.email, password });
      toast({ title: 'User Registered', description: 'New user has been registered successfully! User will be prompted to change password on first login.' });
      setNewUserForm({ name: '', email: '', phone: '', department: '' });
    } else {
      toast({ title: 'Error', description: 'Failed to register user', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="module-card">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-primary">HR Management</h2>
          <Button onClick={() => setShowRegisterDialog(true)} className="bg-success hover:bg-success/90">
            <UserPlus className="w-4 h-4 mr-2" />
            Register New User
          </Button>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <div className="dashboard-card">
            <h3 className="text-sm text-muted-foreground mb-2">Total Staff</h3>
            <div className="text-3xl font-bold text-primary">{users.length}</div>
          </div>
          <div className="dashboard-card">
            <h3 className="text-sm text-muted-foreground mb-2">Active Staff</h3>
            <div className="text-3xl font-bold text-success">{users.filter(u => u.status === 'active').length}</div>
          </div>
          <div className="dashboard-card">
            <h3 className="text-sm text-muted-foreground mb-2">On Leave</h3>
            <div className="text-3xl font-bold text-warning">{leaveRequests.filter(r => r.status === 'approved').length}</div>
          </div>
          <div className="dashboard-card">
            <h3 className="text-sm text-muted-foreground mb-2">Pending Requests</h3>
            <div className="text-3xl font-bold text-info">{leaveRequests.filter(r => r.status === 'pending').length}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="font-semibold text-primary mb-4">Staff Directory</h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {users.map((user) => (
                <div
                  key={user.id}
                  className={`p-4 rounded-lg cursor-pointer transition-all ${
                    selectedStaff === user.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted hover:bg-muted/80'
                  }`}
                  onClick={() => setSelectedStaff(user.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary-light text-primary-foreground flex items-center justify-center font-bold">
                      {user.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </div>
                    <div>
                      <div className="font-medium">{user.name}</div>
                      <div className="text-sm opacity-80">{user.department}</div>
                    </div>
                    {user.role === 'team_lead' && (
                      <span className="ml-auto text-xs bg-warning text-warning-foreground px-2 py-1 rounded-full">
                        Team Lead
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            {selectedStaff ? (
              <div className="bg-card rounded-lg p-5 shadow-sm">
                <h3 className="font-semibold text-primary mb-4">Staff Details & Login Generation</h3>
                {(() => {
                  const staff = users.find(u => u.id === selectedStaff);
                  if (!staff) return null;
                  return (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="info-card">
                          <label className="text-sm font-semibold text-primary block mb-1">Staff Name</label>
                          <div>{staff.name}</div>
                        </div>
                        <div className="info-card">
                          <label className="text-sm font-semibold text-primary block mb-1">Employee ID</label>
                          <div>FCG-{staff.id.padStart(4, '0')}</div>
                        </div>
                        <div className="info-card">
                          <label className="text-sm font-semibold text-primary block mb-1">Department</label>
                          <div>{staff.department}</div>
                        </div>
                        <div className="info-card">
                          <label className="text-sm font-semibold text-primary block mb-1">Email</label>
                          <div className="truncate">{staff.email}</div>
                        </div>
                      </div>

                      <div className="bg-muted rounded-lg p-4 border-2 border-dashed border-primary">
                        <div className="flex items-center gap-2 mb-3">
                          <Key className="w-5 h-5 text-primary" />
                          <h4 className="font-semibold">Login Credentials Generator</h4>
                        </div>
                        <div className="space-y-3">
                          <div>
                            <Label>Username (Email - Cannot be changed)</Label>
                            <div className="flex gap-2 mt-1">
                              <Input value={staff.email} readOnly className="flex-1 bg-muted" />
                              <Button size="sm" variant="outline" onClick={() => copyToClipboard(staff.email, 'Username')}>
                                <Copy className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                          <div>
                            <Label>Password</Label>
                            <div className="flex gap-2 mt-1">
                              <div className="relative flex-1">
                                <Input 
                                  type={showPassword[staff.id] ? 'text' : 'password'}
                                  value={staff.initialPassword || '(User has changed password)'} 
                                  readOnly 
                                  className="pr-10" 
                                />
                                {staff.initialPassword && (
                                  <button
                                    type="button"
                                    onClick={() => togglePasswordVisibility(staff.id)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                  >
                                    {showPassword[staff.id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                  </button>
                                )}
                              </div>
                              {staff.initialPassword && (
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  onClick={() => copyToClipboard(staff.initialPassword || '', 'Password')}
                                >
                                  <Copy className="w-4 h-4" />
                                </Button>
                              )}
                              <Button 
                                size="sm" 
                                className="bg-warning hover:bg-warning/90"
                                onClick={() => generatePassword(staff.id)}
                              >
                                <RefreshCw className="w-4 h-4 mr-1" />
                                Generate
                              </Button>
                            </div>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground mt-3">
                          <em>Click "Generate" to create a new password for the staff member. The username (email) cannot be changed. Only the initial HR-generated password is shown here.</em>
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                Select a staff member to view details and generate login credentials
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="module-card">
        <h3 className="font-semibold text-primary mb-4">Leave Request Queue</h3>
        <div className="border border-border rounded-lg p-4 max-h-80 overflow-y-auto">
          {leaveRequests.filter(r => r.status === 'pending').length === 0 ? (
            <p className="text-muted-foreground text-center py-4">No pending leave requests</p>
          ) : (
            <div className="space-y-4">
              {leaveRequests.filter(r => r.status === 'pending').map((request) => (
                <div key={request.id} className="bg-muted p-4 rounded-lg">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="font-medium">{request.staffName}</div>
                      <div className="text-sm text-muted-foreground">{request.type}</div>
                    </div>
                    <span className="status-badge bg-warning/20 text-warning">
                      Pending
                    </span>
                  </div>
                  <div className="text-sm mb-3">
                    <span>{new Date(request.startDate).toLocaleDateString()}</span>
                    <span className="mx-2">to</span>
                    <span>{new Date(request.endDate).toLocaleDateString()}</span>
                    <span className="ml-2">({request.days} days)</span>
                  </div>
                  <p className="text-sm mb-3">{request.reason}</p>
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      className="bg-success hover:bg-success/90"
                      onClick={() => handleLeaveAction(request.id, 'approved')}
                    >
                      Approve
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive"
                      onClick={() => handleLeaveAction(request.id, 'rejected')}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="module-card">
        <h3 className="font-semibold text-primary mb-4">Department Overview</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {departments.map((dept) => (
            <div key={dept} className="bg-card rounded-lg p-4 shadow-sm border border-border">
              <h4 className="font-semibold text-primary mb-3 text-sm">{dept}</h4>
              <div className="text-center p-2 bg-muted rounded">
                <div className="text-2xl font-bold text-primary">
                  {users.filter(u => u.department === dept).length}
                </div>
                <div className="text-xs text-muted-foreground">Staff Members</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Register New User Dialog */}
      <Dialog open={showRegisterDialog} onOpenChange={setShowRegisterDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Register New Staff</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {!generatedCredentials ? (
              <>
                <div>
                  <Label>Full Name</Label>
                  <Input 
                    value={newUserForm.name} 
                    onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                    placeholder="Enter full name"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Email (will be used as username)</Label>
                  <Input 
                    type="email"
                    value={newUserForm.email} 
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    placeholder="Enter email address"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Phone Number</Label>
                  <Input 
                    value={newUserForm.phone} 
                    onChange={(e) => setNewUserForm({ ...newUserForm, phone: e.target.value })}
                    placeholder="Enter phone number"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Department</Label>
                  <Select value={newUserForm.department} onValueChange={(v) => setNewUserForm({ ...newUserForm, department: v as Department })}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((dept) => (
                        <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleRegisterUser} className="w-full">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Register User & Generate Login
                </Button>
              </>
            ) : (
              <div className="space-y-4">
                <div className="bg-success/10 border border-success rounded-lg p-4 text-center">
                  <p className="text-success font-semibold mb-2">User Registered Successfully!</p>
                  <p className="text-sm text-muted-foreground">Share these login credentials with the new staff member.</p>
                </div>
                <div className="bg-muted rounded-lg p-4 space-y-3">
                  <div>
                    <Label>Username (Email)</Label>
                    <div className="flex gap-2 mt-1">
                      <Input value={generatedCredentials.username} readOnly className="flex-1" />
                      <Button size="sm" variant="outline" onClick={() => copyToClipboard(generatedCredentials.username, 'Username')}>
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div>
                    <Label>Password (User can change later)</Label>
                    <div className="flex gap-2 mt-1">
                      <Input value={generatedCredentials.password} readOnly className="flex-1" />
                      <Button size="sm" variant="outline" onClick={() => copyToClipboard(generatedCredentials.password, 'Password')}>
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
                <Button 
                  onClick={() => { setGeneratedCredentials(null); setShowRegisterDialog(false); }} 
                  className="w-full"
                  variant="outline"
                >
                  Close
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default HRModule;
