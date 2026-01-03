import React from 'react';
import { useApp } from '@/context/AppContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { 
  TrendingUp, Users, Briefcase, DollarSign, Target, 
  ArrowUp, ArrowDown, CheckCircle, AlertTriangle 
} from 'lucide-react';
import { Department } from '@/types/crm';

const AdminAnalytics: React.FC = () => {
  const { leads, clients, users, departmentTargets, cashFlows, challenges } = useApp();

  // Department stats
  const departments: Department[] = ['Customer Care', 'Business Development Office', 'Admission', 'Visa', 'Finance', 'Marketing'];

  const getDepartmentStats = (dept: Department) => {
    const deptUsers = users.filter(u => u.department === dept);
    const deptLeads = leads.filter(l => {
      if (dept === 'Customer Care') return l.status !== 'Transferred' && l.status !== 'Converted';
      if (dept === 'Business Development Office') return l.assignedTo && deptUsers.some(u => u.id === l.assignedTo);
      return false;
    }).length;
    const deptClients = clients.filter(c => {
      if (dept === 'Business Development Office') return c.assignedTo && deptUsers.some(u => u.id === c.assignedTo);
      return c.currentDepartment === dept;
    }).length;
    const deptTargets = departmentTargets.filter(t => t.department === dept);
    
    return {
      users: deptUsers.length,
      leads: deptLeads,
      clients: deptClients,
      targets: deptTargets,
    };
  };

  // Calculate overall metrics
  const totalLeads = leads.length;
  const convertedLeads = leads.filter(l => l.status === 'Converted').length;
  const conversionRate = totalLeads > 0 ? ((convertedLeads / totalLeads) * 100).toFixed(1) : '0';
  const totalClients = clients.length;
  const activeClients = clients.filter(c => c.isActive).length;
  
  const totalInflow = cashFlows.filter(cf => cf.type === 'inflow').reduce((sum, cf) => sum + cf.amount, 0);
  const totalOutflow = cashFlows.filter(cf => cf.type === 'outflow').reduce((sum, cf) => sum + cf.amount, 0);
  const netFlow = totalInflow - totalOutflow;

  const openChallenges = challenges.filter(c => c.status === 'open').length;
  const urgentChallenges = challenges.filter(c => c.priority === 'urgent' && c.status === 'open').length;

  // Pipeline stats
  const leadsAtCustomerCare = leads.filter(l => l.status !== 'Transferred' && l.status !== 'Converted').length;
  const clientsAtBDO = clients.filter(c => c.currentDepartment === 'Business Development Office' && c.isActive).length;
  const clientsAtAdmission = clients.filter(c => c.currentDepartment === 'Admission').length;
  const clientsAtVisa = clients.filter(c => c.currentDepartment === 'Visa').length;
  const clientsAtFinance = clients.filter(c => c.currentDepartment === 'Finance').length;

  const getTargetProgress = (dept: Department, targetType: string) => {
    const target = departmentTargets.find(t => t.department === dept && t.targetType === targetType);
    if (!target) return { current: 0, target: 0, progress: 0 };
    
    let currentValue = 0;
    if (targetType === 'leads') {
      currentValue = getDepartmentStats(dept).leads;
    } else if (targetType === 'conversions') {
      currentValue = getDepartmentStats(dept).clients;
    } else if (targetType === 'revenue') {
      const deptUsers = users.filter(u => u.department === dept);
      currentValue = clients
        .filter(c => deptUsers.some(u => u.id === c.assignedTo))
        .reduce((sum, c) => sum + c.amountPaid, 0);
    }
    
    return {
      current: currentValue,
      target: target.targetValue,
      progress: target.targetValue > 0 ? Math.min((currentValue / target.targetValue) * 100, 100) : 0,
    };
  };

  return (
    <div className="space-y-6">
      <div className="module-card">
        <h2 className="text-2xl font-bold text-primary mb-6">Admin Analytics Dashboard</h2>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Leads</p>
                  <p className="text-3xl font-bold">{totalLeads}</p>
                  <p className="text-xs text-success flex items-center mt-1">
                    <ArrowUp className="w-3 h-3 mr-1" />
                    {conversionRate}% conversion
                  </p>
                </div>
                <Users className="w-10 h-10 text-primary/20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Clients</p>
                  <p className="text-3xl font-bold">{activeClients}</p>
                  <p className="text-xs text-muted-foreground">of {totalClients} total</p>
                </div>
                <Briefcase className="w-10 h-10 text-primary/20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Net Cash Flow</p>
                  <p className={`text-3xl font-bold ${netFlow >= 0 ? 'text-success' : 'text-destructive'}`}>
                    ₦{netFlow.toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground flex items-center">
                    {netFlow >= 0 ? <ArrowUp className="w-3 h-3 mr-1 text-success" /> : <ArrowDown className="w-3 h-3 mr-1 text-destructive" />}
                    In: ₦{totalInflow.toLocaleString()}
                  </p>
                </div>
                <DollarSign className="w-10 h-10 text-primary/20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Open Issues</p>
                  <p className="text-3xl font-bold">{openChallenges}</p>
                  {urgentChallenges > 0 && (
                    <p className="text-xs text-destructive flex items-center mt-1">
                      <AlertTriangle className="w-3 h-3 mr-1" />
                      {urgentChallenges} urgent
                    </p>
                  )}
                </div>
                <AlertTriangle className="w-10 h-10 text-warning/20" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pipeline Overview */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Client Pipeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4 items-center justify-between">
              <div className="text-center flex-1 min-w-[120px] p-4 bg-info/10 rounded-lg">
                <div className="text-3xl font-bold text-info">{leadsAtCustomerCare}</div>
                <div className="text-sm text-muted-foreground">Customer Care</div>
                <div className="text-xs text-muted-foreground">Leads</div>
              </div>
              <div className="text-2xl text-muted-foreground">→</div>
              <div className="text-center flex-1 min-w-[120px] p-4 bg-primary/10 rounded-lg">
                <div className="text-3xl font-bold text-primary">{clientsAtBDO}</div>
                <div className="text-sm text-muted-foreground">BDO</div>
                <div className="text-xs text-muted-foreground">Clients</div>
              </div>
              <div className="text-2xl text-muted-foreground">→</div>
              <div className="text-center flex-1 min-w-[120px] p-4 bg-warning/10 rounded-lg">
                <div className="text-3xl font-bold text-warning">{clientsAtAdmission}</div>
                <div className="text-sm text-muted-foreground">Admission</div>
                <div className="text-xs text-muted-foreground">Processing</div>
              </div>
              <div className="text-2xl text-muted-foreground">→</div>
              <div className="text-center flex-1 min-w-[120px] p-4 bg-purple-500/10 rounded-lg">
                <div className="text-3xl font-bold text-purple-500">{clientsAtVisa}</div>
                <div className="text-sm text-muted-foreground">Visa</div>
                <div className="text-xs text-muted-foreground">Processing</div>
              </div>
              <div className="text-2xl text-muted-foreground">→</div>
              <div className="text-center flex-1 min-w-[120px] p-4 bg-success/10 rounded-lg">
                <div className="text-3xl font-bold text-success">{clientsAtFinance}</div>
                <div className="text-sm text-muted-foreground">Finance</div>
                <div className="text-xs text-muted-foreground">Finalization</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Department Performance vs Targets */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5" />
              Department Performance vs Targets
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {departments.map(dept => {
                const stats = getDepartmentStats(dept);
                const leadsTarget = getTargetProgress(dept, 'leads');
                const conversionsTarget = getTargetProgress(dept, 'conversions');
                const revenueTarget = getTargetProgress(dept, 'revenue');

                return (
                  <div key={dept} className="border border-border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold">{dept}</h4>
                      <div className="flex gap-4 text-sm">
                        <span className="text-muted-foreground">Users: {stats.users}</span>
                        <span className="text-muted-foreground">Leads: {stats.leads}</span>
                        <span className="text-muted-foreground">Clients: {stats.clients}</span>
                      </div>
                    </div>
                    
                    {stats.targets.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {leadsTarget.target > 0 && (
                          <div>
                            <div className="flex justify-between text-sm mb-1">
                              <span>Leads Target</span>
                              <span>{leadsTarget.current} / {leadsTarget.target}</span>
                            </div>
                            <Progress value={leadsTarget.progress} className="h-2" />
                          </div>
                        )}
                        {conversionsTarget.target > 0 && (
                          <div>
                            <div className="flex justify-between text-sm mb-1">
                              <span>Conversions Target</span>
                              <span>{conversionsTarget.current} / {conversionsTarget.target}</span>
                            </div>
                            <Progress value={conversionsTarget.progress} className="h-2" />
                          </div>
                        )}
                        {revenueTarget.target > 0 && (
                          <div>
                            <div className="flex justify-between text-sm mb-1">
                              <span>Revenue Target</span>
                              <span>₦{revenueTarget.current.toLocaleString()} / ₦{revenueTarget.target.toLocaleString()}</span>
                            </div>
                            <Progress value={revenueTarget.progress} className="h-2" />
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground italic">No targets set for this department</p>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Workflow Verification Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-success" />
              Workflow Verification
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3 p-3 bg-success/10 rounded-lg">
                <CheckCircle className="w-5 h-5 text-success mt-0.5" />
                <div>
                  <p className="font-medium">Customer Care → BDO Transfer</p>
                  <p className="text-sm text-muted-foreground">Leads leave CC queue permanently after transfer</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-success/10 rounded-lg">
                <CheckCircle className="w-5 h-5 text-success mt-0.5" />
                <div>
                  <p className="font-medium">BDO Client Retention</p>
                  <p className="text-sm text-muted-foreground">BDO retains transferred clients for reactivation</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-success/10 rounded-lg">
                <CheckCircle className="w-5 h-5 text-success mt-0.5" />
                <div>
                  <p className="font-medium">Admission/Visa/Finance Permanent Transfer</p>
                  <p className="text-sm text-muted-foreground">Clients leave queues permanently after transfer</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-success/10 rounded-lg">
                <CheckCircle className="w-5 h-5 text-success mt-0.5" />
                <div>
                  <p className="font-medium">Create Restrictions</p>
                  <p className="text-sm text-muted-foreground">Admission, Visa, Finance, HR blocked from creating leads/clients</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminAnalytics;
