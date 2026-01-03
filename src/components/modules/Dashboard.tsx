import React from 'react';
import { useApp } from '@/context/AppContext';
import { Users, DollarSign, TrendingUp, CheckCircle, ArrowUpCircle, ArrowDownCircle, UserCheck, Target, BarChart3 } from 'lucide-react';

const Dashboard: React.FC = () => {
  const { leads, clients, currentUser, cashFlows, departmentTargets } = useApp();

  const isBDO = currentUser?.department === 'Business Development Office';
  const isAdmission = currentUser?.department === 'Admission';
  const isVisa = currentUser?.department === 'Visa';
  const isFinance = currentUser?.department === 'Finance';
  const isCustomerCare = currentUser?.department === 'Customer Care';
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'global_admin';
  const isHR = currentUser?.department === 'HR';
  const isMarketing = currentUser?.department === 'Marketing';
  const canSeeRevenue = ['Admin', 'Finance', 'Business Development Office'].includes(currentUser?.department || '');

  // Calculate user-specific revenue
  const calculateRevenue = () => {
    if (isBDO && !isAdmin) {
      return clients.filter(c => c.assignedTo === currentUser?.id).reduce((sum, c) => sum + c.amountPaid, 0);
    }
    if (isFinance && !isAdmin) {
      return clients.filter(c => c.assignedTo === currentUser?.id).reduce((sum, c) => sum + c.amountPaid, 0);
    }
    return clients.reduce((sum, c) => sum + c.amountPaid, 0);
  };

  // Filter leads based on current user
  const getUserLeads = () => {
    if (isAdmin) return leads;
    if (isCustomerCare) {
      return leads.filter(l => l.assignedTo === currentUser?.id || l.createdBy === currentUser?.id);
    }
    if (isBDO) {
      return leads.filter(l => l.assignedTo === currentUser?.id);
    }
    if (isMarketing) {
      return leads.filter(l => l.createdBy === currentUser?.id);
    }
    if (isHR) {
      return leads; // HR sees all leads
    }
    return leads.filter(l => l.assignedTo === currentUser?.id || l.createdBy === currentUser?.id);
  };

  // Filter clients based on current user and department
  const getUserClients = () => {
    if (isAdmin) return clients;
    if (isHR) return clients; // HR sees all clients
    if (isBDO) {
      return clients.filter(c => c.assignedTo === currentUser?.id);
    }
    if (isAdmission) {
      return clients.filter(c => c.currentDepartment === 'Admission' && c.assignedTo === currentUser?.id);
    }
    if (isVisa) {
      return clients.filter(c => c.currentDepartment === 'Visa' && c.assignedTo === currentUser?.id);
    }
    if (isFinance) {
      return clients.filter(c => c.currentDepartment === 'Finance' && c.assignedTo === currentUser?.id);
    }
    return clients.filter(c => c.assignedTo === currentUser?.id);
  };

  // Calculate conversions - leads converted by this user
  const getUserConversions = () => {
    if (isAdmin || isHR) {
      return leads.filter(l => l.status === 'Converted').length;
    }
    return leads.filter(l => l.status === 'Converted' && (l.createdBy === currentUser?.id || l.assignedTo === currentUser?.id)).length;
  };

  // Stage progressions for Admission/Visa
  const getStageConversions = () => {
    const userClients = getUserClients();
    if (isAdmission) {
      const stage2 = userClients.filter(c => c.admissionStage && c.admissionStage >= 2).length;
      const stage3 = userClients.filter(c => c.admissionStage && c.admissionStage >= 3).length;
      return stage2 + stage3;
    }
    if (isVisa) {
      const stage2 = userClients.filter(c => c.visaStage && c.visaStage >= 2).length;
      const stage3 = userClients.filter(c => c.visaStage && c.visaStage >= 3).length;
      const stage4 = userClients.filter(c => c.visaStage && c.visaStage >= 4).length;
      return stage2 + stage3 + stage4;
    }
    return userClients.length;
  };

  // Get user's target achievement
  const getUserTargetAchievement = () => {
    const deptTarget = departmentTargets.find(t => t.department === currentUser?.department);
    if (deptTarget && deptTarget.targetValue > 0) {
      return Math.min(100, Math.round((deptTarget.currentValue / deptTarget.targetValue) * 100));
    }
    return 0;
  };

  const userLeads = getUserLeads();
  const userClients = getUserClients();
  const userConversions = getUserConversions();
  const revenue = calculateRevenue();

  const totalInflow = cashFlows.filter(f => f.type === 'inflow').reduce((sum, f) => sum + f.amount, 0);
  const totalOutflow = cashFlows.filter(f => f.type === 'outflow').reduce((sum, f) => sum + f.amount, 0);

  const showCashFlow = (isAdmin || isFinance) && !isHR;

  // Build stats based on department
  const getStats = () => {
    // Customer Care - leads focused, no clients section
    if (isCustomerCare && !isAdmin) {
      return [
        { label: 'Total Leads', value: userLeads.length, icon: <Users className="w-8 h-8" />, color: 'text-primary', show: true },
        { label: 'Active Leads', value: userLeads.filter(l => l.status !== 'Converted' && l.status !== 'Transferred').length, icon: <TrendingUp className="w-8 h-8" />, color: 'text-info', show: true },
        { label: 'Conversions', value: userConversions, icon: <CheckCircle className="w-8 h-8" />, color: 'text-success', show: true },
      ];
    }

    // Marketing - leads focused, show marketing stats in dashboard
    if (isMarketing && !isAdmin) {
      const leadsBySource = {
        'Social Media': userLeads.filter(l => l.source === 'Social Media').length,
        'Referral': userLeads.filter(l => l.source === 'Referral').length,
        'Website': userLeads.filter(l => l.source === 'Website').length,
      };
      const topSource = Object.entries(leadsBySource).reduce((a, b) => a[1] > b[1] ? a : b, ['None', 0]);
      const conversionRate = userLeads.length > 0 ? ((userLeads.filter(l => l.status === 'Converted').length / userLeads.length) * 100).toFixed(1) : '0';
      
      return [
        { label: 'Leads Generated', value: userLeads.length, icon: <Users className="w-8 h-8" />, color: 'text-primary', show: true },
        { label: 'Leads Transferred', value: userLeads.filter(l => l.status === 'Transferred').length, icon: <TrendingUp className="w-8 h-8" />, color: 'text-info', show: true },
        { label: 'Conversion Rate', value: `${conversionRate}%`, icon: <Target className="w-8 h-8" />, color: 'text-success', show: true },
        { label: 'Top Source', value: topSource[0], icon: <BarChart3 className="w-8 h-8" />, color: 'text-warning', show: true },
      ];
    }

    // BDO - full view
    if (isBDO && !isAdmin) {
      return [
        { label: 'Total Leads', value: userLeads.length, icon: <Users className="w-8 h-8" />, color: 'text-primary', show: true },
        { label: 'Active Clients', value: userClients.filter(c => c.isActive !== false).length, icon: <CheckCircle className="w-8 h-8" />, color: 'text-success', show: true },
        { label: 'Conversions', value: userConversions, icon: <TrendingUp className="w-8 h-8" />, color: 'text-info', show: true },
        { label: 'My Earnings', value: `₦${(revenue / 1000000).toFixed(1)}M`, icon: <DollarSign className="w-8 h-8" />, color: 'text-warning', show: true },
      ];
    }

    // Admission and Visa - clients only
    if ((isAdmission || isVisa) && !isAdmin) {
      return [
        { label: 'Active Clients', value: userClients.length, icon: <UserCheck className="w-8 h-8" />, color: 'text-primary', show: true },
        { label: 'Stage Progressions', value: getStageConversions(), icon: <TrendingUp className="w-8 h-8" />, color: 'text-info', show: true },
      ];
    }

    // Finance - clients and revenue
    if (isFinance && !isAdmin) {
      return [
        { label: 'Active Clients', value: userClients.length, icon: <UserCheck className="w-8 h-8" />, color: 'text-primary', show: true },
        { label: 'Revenue', value: `₦${(revenue / 1000000).toFixed(1)}M`, icon: <DollarSign className="w-8 h-8" />, color: 'text-warning', show: true },
      ];
    }

    // HR - sees all leads and clients from all departments
    if (isHR && !isAdmin) {
      return [
        { label: 'Total Leads', value: leads.length, icon: <Users className="w-8 h-8" />, color: 'text-primary', show: true },
        { label: 'Active Clients', value: clients.filter(c => c.isActive !== false).length, icon: <CheckCircle className="w-8 h-8" />, color: 'text-success', show: true },
        { label: 'All Conversions', value: leads.filter(l => l.status === 'Converted').length, icon: <TrendingUp className="w-8 h-8" />, color: 'text-info', show: true },
      ];
    }

    // Admin - full view
    return [
      { label: 'Total Leads', value: userLeads.length, icon: <Users className="w-8 h-8" />, color: 'text-primary', show: true },
      { label: 'Active Clients', value: userClients.length, icon: <CheckCircle className="w-8 h-8" />, color: 'text-success', show: true },
      { label: 'Conversions', value: userConversions, icon: <TrendingUp className="w-8 h-8" />, color: 'text-info', show: true },
      { label: 'Revenue', value: `₦${(revenue / 1000000).toFixed(1)}M`, icon: <DollarSign className="w-8 h-8" />, color: 'text-warning', show: canSeeRevenue },
    ].filter(stat => stat.show);
  };

  const stats = getStats();

  // Determine what to show in recent sections
  const showLeadsSection = isCustomerCare || isBDO || isAdmin || isHR;
  const showClientsSection = !isCustomerCare && !isMarketing;

  return (
    <div className="space-y-6">
      <div className="module-card">
        <h2 className="text-2xl font-bold text-primary mb-6">Welcome back, {currentUser?.name}!</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {stats.map((stat, index) => (
            <div key={index} className="dashboard-card text-center">
              <div className={`${stat.color} mb-3 flex justify-center`}>{stat.icon}</div>
              <h3 className="text-muted-foreground text-sm mb-1">{stat.label}</h3>
              <div className="text-3xl font-bold text-primary">{stat.value}</div>
            </div>
          ))}
        </div>
      </div>

      {showCashFlow && (
        <div className="module-card">
          <h3 className="text-lg font-semibold text-primary mb-4">Cash Flow Summary</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="dashboard-card text-center bg-success/10"><ArrowUpCircle className="w-6 h-6 text-success mx-auto mb-2" /><p className="text-sm text-muted-foreground">Total Inflow</p><p className="text-xl font-bold text-success">₦{totalInflow.toLocaleString()}</p></div>
            <div className="dashboard-card text-center bg-destructive/10"><ArrowDownCircle className="w-6 h-6 text-destructive mx-auto mb-2" /><p className="text-sm text-muted-foreground">Total Outflow</p><p className="text-xl font-bold text-destructive">₦{totalOutflow.toLocaleString()}</p></div>
            <div className={`dashboard-card text-center ${totalInflow - totalOutflow >= 0 ? 'bg-success/10' : 'bg-destructive/10'}`}><DollarSign className={`w-6 h-6 mx-auto mb-2 ${totalInflow - totalOutflow >= 0 ? 'text-success' : 'text-destructive'}`} /><p className="text-sm text-muted-foreground">Net Flow</p><p className={`text-xl font-bold ${totalInflow - totalOutflow >= 0 ? 'text-success' : 'text-destructive'}`}>₦{(totalInflow - totalOutflow).toLocaleString()}</p></div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {showLeadsSection && (
          <div className="module-card">
            <h3 className="text-lg font-semibold text-primary mb-4">Recent Leads</h3>
            <div className="space-y-3">
              {userLeads.slice(0, 5).map((lead) => (
                <div key={lead.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div><div className="font-medium">{lead.name}</div><div className="text-sm text-muted-foreground">{lead.package}</div></div>
                  <span className={`status-badge ${lead.status === 'Ready' ? 'bg-success/20 text-success' : lead.status === 'Interested' ? 'bg-info/20 text-info' : 'bg-muted text-muted-foreground'}`}>{lead.status}</span>
                </div>
              ))}
              {userLeads.length === 0 && <p className="text-muted-foreground text-center py-4">No leads yet</p>}
            </div>
          </div>
        )}
        
        {showClientsSection && (
          <div className="module-card">
            <h3 className="text-lg font-semibold text-primary mb-4">Recent Clients</h3>
            <div className="space-y-3">
              {userClients.slice(0, 5).map((client) => (
                <div key={client.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div><div className="font-medium">{client.name}</div><div className="text-sm text-muted-foreground">{client.invoiceNo}</div></div>
                  <div className="text-right"><div className="font-medium text-success">₦{client.amountPaid.toLocaleString()}</div><div className="text-xs text-muted-foreground">Paid</div></div>
                </div>
              ))}
              {userClients.length === 0 && <p className="text-muted-foreground text-center py-4">No clients yet</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;