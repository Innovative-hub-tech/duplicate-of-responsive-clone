import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Settings, Users, Shield, Save, Building2 } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Department } from '@/types/crm';

const UserManagement: React.FC = () => {
  const { users, updateUser, toggleTeamLead, adminSettings, updateMaxUsers, updateDepartmentLimit } = useApp();
  const { toast } = useToast();
  const [maxUsersInput, setMaxUsersInput] = useState(adminSettings.maxUsers.toString());
  const [departmentLimits, setDepartmentLimits] = useState<Record<string, string>>({});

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

  useEffect(() => {
    const limits: Record<string, string> = {};
    departments.forEach(dept => {
      limits[dept] = (adminSettings.departmentLimits[dept] || 10).toString();
    });
    setDepartmentLimits(limits);
  }, [adminSettings.departmentLimits]);

  const handleSaveDepartmentLimit = (dept: Department) => {
    const limit = parseInt(departmentLimits[dept] || '10');
    if (isNaN(limit) || limit < 1) {
      toast({ title: 'Error', description: 'Please enter a valid number', variant: 'destructive' });
      return;
    }
    updateDepartmentLimit(dept, limit);
    toast({ title: 'Success', description: `${dept} limit set to ${limit} users` });
  };

  const handleToggleTeamLead = (userId: string, department: Department) => {
    toggleTeamLead(userId, department);
    toast({ title: 'Team Lead status updated' });
  };

  const handleUpdateMaxUsers = () => {
    const max = parseInt(maxUsersInput);
    if (isNaN(max) || max < 1) {
      toast({ title: 'Error', description: 'Please enter a valid number', variant: 'destructive' });
      return;
    }
    updateMaxUsers(max);
    toast({ title: 'Max users updated', description: `Maximum users set to ${max}` });
  };

  const handleToggleStatus = (userId: string, currentStatus: 'active' | 'inactive') => {
    updateUser(userId, { status: currentStatus === 'active' ? 'inactive' : 'active' });
    toast({ title: `User ${currentStatus === 'active' ? 'deactivated' : 'activated'}` });
  };

  return (
    <div className="space-y-6">
      <div className="module-card">
        <h2 className="text-2xl font-bold text-primary mb-6">User Management</h2>

        <Tabs defaultValue="users">
          <TabsList className="mb-6">
            <TabsTrigger value="users" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              All Users
            </TabsTrigger>
            <TabsTrigger value="team-leads" className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Team Leads
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-muted">
                    <th className="p-3 text-left text-primary font-semibold">Name</th>
                    <th className="p-3 text-left text-primary font-semibold hidden md:table-cell">Email</th>
                    <th className="p-3 text-left text-primary font-semibold">Department</th>
                    <th className="p-3 text-left text-primary font-semibold hidden sm:table-cell">Role</th>
                    <th className="p-3 text-left text-primary font-semibold">Status</th>
                    <th className="p-3 text-left text-primary font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm overflow-hidden">
                            {user.avatar ? (
                              <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                              user.name.split(' ').map(n => n[0]).join('').slice(0, 2)
                            )}
                          </div>
                          <span className="font-medium">{user.name}</span>
                          {user.role === 'team_lead' && (
                            <span className="text-xs bg-warning text-warning-foreground px-2 py-0.5 rounded-full">
                              Lead
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 hidden md:table-cell">{user.email}</td>
                      <td className="p-3">{user.department}</td>
                      <td className="p-3 hidden sm:table-cell capitalize">{user.role.replace('_', ' ')}</td>
                      <td className="p-3">
                        <span className={`status-badge ${
                          user.status === 'active' 
                            ? 'bg-success/20 text-success' 
                            : 'bg-muted text-muted-foreground'
                        }`}>
                          {user.status}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className={user.status === 'active' ? 'text-destructive' : 'text-success'}
                            onClick={() => handleToggleStatus(user.id, user.status)}
                          >
                            {user.status === 'active' ? 'Deactivate' : 'Activate'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">
                Total Users: {users.length} / {adminSettings.maxUsers}
              </p>
            </div>
          </TabsContent>

          <TabsContent value="team-leads">
            <div className="space-y-6">
              <p className="text-muted-foreground">
                Toggle Team Lead / Team Manager status for users in each department.
              </p>
              
              {departments.map((dept) => {
                const deptUsers = users.filter(u => u.department === dept && u.role !== 'admin');
                const currentTeamLead = adminSettings.teamLeads[dept];
                
                return (
                  <div key={dept} className="border border-border rounded-lg p-4">
                    <h3 className="font-semibold text-primary mb-4">{dept}</h3>
                    
                    {deptUsers.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No staff in this department</p>
                    ) : (
                      <div className="space-y-3">
                        {deptUsers.map((user) => (
                          <div key={user.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                                {user.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                              </div>
                              <div>
                                <div className="font-medium">{user.name}</div>
                                <div className="text-sm text-muted-foreground">{user.email}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-sm text-muted-foreground">Team Lead</span>
                              <Switch
                                checked={currentTeamLead === user.id}
                                onCheckedChange={() => handleToggleTeamLead(user.id, dept)}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="settings">
            <div className="space-y-6">
              <div className="border border-border rounded-lg p-6">
                <h3 className="font-semibold text-primary mb-4">Overall User Registration Limit</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Set the maximum total users that can register in the CRM.
                  Current users: {users.length}
                </p>
                
                <div className="flex gap-3 items-end">
                  <div className="flex-1 max-w-xs">
                    <label className="text-sm font-medium mb-2 block">Maximum Users</label>
                    <Input
                      type="number"
                      value={maxUsersInput}
                      onChange={(e) => setMaxUsersInput(e.target.value)}
                      min="1"
                    />
                  </div>
                  <Button onClick={handleUpdateMaxUsers}>
                    <Save className="w-4 h-4 mr-2" />
                    Save
                  </Button>
                </div>
              </div>

              <div className="border border-border rounded-lg p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Building2 className="w-5 h-5 text-primary" />
                  <h3 className="font-semibold text-primary">Department User Limits</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  Set the maximum number of users that can be registered in each department.
                  When the limit is exceeded, new registrations will be blocked.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {departments.map((dept) => {
                    const currentCount = users.filter(u => u.department === dept).length;
                    const limit = parseInt(departmentLimits[dept] || '10');
                    const isExceeded = currentCount >= limit;
                    
                    return (
                      <div key={dept} className={`p-4 rounded-lg border ${isExceeded ? 'border-destructive bg-destructive/5' : 'border-border'}`}>
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-medium">{dept}</span>
                          <span className={`text-sm ${isExceeded ? 'text-destructive' : 'text-muted-foreground'}`}>
                            {currentCount} / {limit} users
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <Input
                            type="number"
                            value={departmentLimits[dept] || '10'}
                            onChange={(e) => setDepartmentLimits({ ...departmentLimits, [dept]: e.target.value })}
                            min="1"
                            className="flex-1"
                          />
                          <Button size="sm" onClick={() => handleSaveDepartmentLimit(dept)}>
                            <Save className="w-4 h-4" />
                          </Button>
                        </div>
                        {isExceeded && (
                          <p className="text-xs text-destructive mt-2">
                            Limit exceeded - Contact Admin
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border border-border rounded-lg p-6">
                <h3 className="font-semibold text-primary mb-4">Registration Status</h3>
                <div className={`p-4 rounded-lg ${users.length >= adminSettings.maxUsers ? 'bg-destructive/10' : 'bg-success/10'}`}>
                  {users.length >= adminSettings.maxUsers ? (
                    <p className="text-destructive font-medium">
                      Registration is closed. Maximum user limit reached ({adminSettings.maxUsers} users).
                    </p>
                  ) : (
                    <p className="text-success font-medium">
                      Registration is open. {adminSettings.maxUsers - users.length} slots remaining.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default UserManagement;
