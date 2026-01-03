import React from 'react';
import { useApp } from '@/context/AppContext';

const Results: React.FC = () => {
  const { leads, clients, currentUser, departmentTargets } = useApp();

  const isCustomerCare = currentUser?.department === 'Customer Care';
  const isBDO = currentUser?.department === 'Business Development Office';
  const isAdmission = currentUser?.department === 'Admission';
  const isVisa = currentUser?.department === 'Visa';
  const isFinance = currentUser?.department === 'Finance';
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'global_admin';

  // Get user-specific data
  const getUserLeads = () => {
    if (isAdmin) return leads;
    return leads.filter(l => l.assignedTo === currentUser?.id || l.createdBy === currentUser?.id);
  };

  const getUserClients = () => {
    if (isAdmin) return clients;
    return clients.filter(c => c.assignedTo === currentUser?.id);
  };

  const userLeads = getUserLeads();
  const userClients = getUserClients();

  // Lead conversions (for Customer Care) - leads they converted
  const leadsConverted = userLeads.filter(l => l.status === 'Converted').length;
  const conversionRate = userLeads.length > 0 ? ((leadsConverted / userLeads.length) * 100).toFixed(1) : '0';

  // Client/Lead resolved (cases with balance 0 for Finance, stage completed for others)
  const getResolvedCount = () => {
    if (isCustomerCare) {
      // Leads resolved = leads that are converted or transferred successfully
      return userLeads.filter(l => l.status === 'Converted' || l.status === 'Transferred').length;
    }
    // For other departments - clients resolved
    return userClients.filter(c => c.balance === 0).length;
  };

  const resolvedCount = getResolvedCount();
  const resolvedLabel = isCustomerCare ? 'Leads Resolved' : 'Clients Resolved';

  // Calculate My Performance based on targets
  const getMyPerformance = () => {
    const deptTarget = departmentTargets.find(t => t.department === currentUser?.department);
    if (deptTarget && deptTarget.targetValue > 0) {
      return Math.min(100, Math.round((deptTarget.currentValue / deptTarget.targetValue) * 100));
    }
    // Calculate based on activity
    if (isCustomerCare) {
      const activeLeads = userLeads.filter(l => l.status !== 'Not Interested').length;
      return userLeads.length > 0 ? Math.round((activeLeads / userLeads.length) * 100) : 0;
    }
    if (isBDO || isAdmission || isVisa || isFinance) {
      const completedClients = userClients.filter(c => c.balance === 0).length;
      return userClients.length > 0 ? Math.round((completedClients / Math.max(userClients.length, 1)) * 100) : 0;
    }
    return 85;
  };

  const myPerformance = getMyPerformance();

  const leadSources = ['Referral', 'Social Media', 'Website', 'Walk-in', 'Phone Call', 'Email', 'Webinar', 'Radio Advert'];
  const sourceStats = leadSources.map(source => ({
    source,
    count: userLeads.filter(l => l.source === source).length,
  }));
  const maxSourceCount = Math.max(...sourceStats.map(s => s.count), 1);

  // Show lead sources chart only for Customer Care, BDO, and Admin
  const showLeadSources = isCustomerCare || isBDO || isAdmin;

  return (
    <div className="space-y-6">
      <div className="module-card">
        <h2 className="text-2xl font-bold text-primary mb-6">Performance Results</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Lead Converted - only for Customer Care */}
          {(isCustomerCare || isAdmin) && (
            <div className="dashboard-card">
              <h3 className="text-sm text-muted-foreground mb-2">Leads Converted</h3>
              <div className="text-3xl font-bold text-primary">{leadsConverted}</div>
              <div className="text-sm text-muted-foreground">{conversionRate}% conversion rate</div>
            </div>
          )}
          
          {/* Clients Settled - NOT for Customer Care */}
          {!isCustomerCare && (
            <div className="dashboard-card">
              <h3 className="text-sm text-muted-foreground mb-2">Clients Settled</h3>
              <div className="text-3xl font-bold text-primary">{userClients.length}</div>
              <div className="text-sm text-muted-foreground">100% settlement rate</div>
            </div>
          )}
          
          {/* Resolved count - label changes based on department */}
          <div className="dashboard-card">
            <h3 className="text-sm text-muted-foreground mb-2">{resolvedLabel}</h3>
            <div className="text-3xl font-bold text-primary">{resolvedCount}</div>
            <div className="text-sm text-muted-foreground">
              {userLeads.length > 0 || userClients.length > 0 
                ? `${((resolvedCount / Math.max(isCustomerCare ? userLeads.length : userClients.length, 1)) * 100).toFixed(1)}% resolution rate`
                : '0% resolution rate'}
            </div>
          </div>
          
          {/* My Performance */}
          <div className="dashboard-card">
            <h3 className="text-sm text-muted-foreground mb-2">My Performance</h3>
            <div className="text-3xl font-bold text-primary">{myPerformance}%</div>
            <div className={`text-sm ${myPerformance >= 80 ? 'text-success' : myPerformance >= 60 ? 'text-warning' : 'text-destructive'}`}>
              {myPerformance >= 80 ? 'Excellent' : myPerformance >= 60 ? 'Good' : 'Needs Improvement'}
            </div>
          </div>
        </div>
      </div>

      {showLeadSources && (
        <div className="module-card">
          <h3 className="text-lg font-semibold text-primary mb-4">Lead Sources Performance</h3>
          <div className="flex items-end justify-around h-52 pt-8">
            {sourceStats.map((stat, index) => (
              <div key={index} className="flex flex-col items-center">
                <div 
                  className="w-12 sm:w-16 gradient-primary rounded-t-lg transition-all duration-500"
                  style={{ height: `${(stat.count / maxSourceCount) * 150}px`, minHeight: '20px' }}
                />
                <span className="text-xs text-muted-foreground mt-2 text-center">
                  {stat.source.split(' ')[0]}
                </span>
                <span className="text-sm font-medium">{stat.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="module-card">
        <h3 className="text-lg font-semibold text-primary mb-4">
          {isCustomerCare ? 'Recent Lead Conversions' : 'Recent Client Activity'}
        </h3>
        <div className="bg-muted rounded-lg p-4 min-h-[150px]">
          {isCustomerCare ? (
            userLeads.filter(l => l.status === 'Converted').length > 0 ? (
              <div className="space-y-3">
                {userLeads.filter(l => l.status === 'Converted').slice(0, 5).map((lead) => (
                  <div key={lead.id} className="flex items-center justify-between">
                    <span>{lead.name}</span>
                    <span className="text-sm text-muted-foreground">{lead.package}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center">No recent conversions</p>
            )
          ) : (
            userClients.length > 0 ? (
              <div className="space-y-3">
                {userClients.slice(0, 5).map((client) => (
                  <div key={client.id} className="flex items-center justify-between">
                    <span>{client.name}</span>
                    <span className="text-sm text-muted-foreground">{client.package}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center">No recent activity</p>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default Results;