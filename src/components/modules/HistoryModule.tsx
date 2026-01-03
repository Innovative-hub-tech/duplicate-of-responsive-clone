import React, { useMemo } from 'react';
import { useApp } from '@/context/AppContext';

type HistoryRow = {
  type: 'lead' | 'client' | 'cashflow' | 'leave' | 'social' | 'user';
  name: string;
  action: string;
  date: Date;
};

const HistoryModule: React.FC = () => {
  const { clients, leads, currentUser, cashFlows, leaveRequests, socialEvents, users } = useApp();

  const calculateDaysOnQueue = (date: Date) => {
    const now = new Date();
    const assignedDate = new Date(date);
    const diffTime = Math.abs(now.getTime() - assignedDate.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'global_admin';
  const isHR = currentUser?.department === 'HR';
  const isFinance = currentUser?.department === 'Finance';

  const showActivityHistory = isHR || isFinance || isAdmin;

  const activityHistory: HistoryRow[] = useMemo(() => {
    if (!currentUser) return [];

    const rows: HistoryRow[] = [];

    // Cashflow actions (Finance/Admin)
    cashFlows
      .filter(cf => (cf.recordedBy || '').toLowerCase() === (currentUser.name || '').toLowerCase())
      .forEach(cf => {
        rows.push({
          type: 'cashflow',
          name: cf.name,
          action: `${cf.type === 'inflow' ? 'Recorded inflow' : 'Recorded outflow'} (₦${cf.amount.toLocaleString()})`,
          date: new Date(cf.date),
        });
      });

    // Lead created
    leads
      .filter(l => l.createdBy === currentUser.id)
      .forEach(l => {
        rows.push({
          type: 'lead',
          name: l.name,
          action: `Created lead (${l.status})`,
          date: new Date(l.createdAt),
        });
      });

    // Client items assigned to user (still useful context)
    clients
      .filter(c => c.assignedTo === currentUser.id)
      .forEach(c => {
        rows.push({
          type: 'client',
          name: c.name,
          action: `Client on your queue (${c.currentDepartment || 'Unknown'})`,
          date: new Date(c.assignedAt || c.convertedAt || c.lastActivity || Date.now()),
        });
      });

    // Leave requests: submitted by user OR processed by user
    leaveRequests
      .filter(r => r.staffId === currentUser.id || r.processedById === currentUser.id)
      .forEach(r => {
        const who = r.staffId === currentUser.id ? 'Submitted' : 'Processed';
        rows.push({
          type: 'leave',
          name: r.staffName,
          action: `${who} leave request (${r.status})`,
          date: new Date(r.processedAt || r.startDate),
        });
      });

    // Social events created (HR/Admin)
    socialEvents
      .filter(e => (e.createdBy || '').toLowerCase() === (currentUser.name || '').toLowerCase())
      .forEach(e => {
        rows.push({
          type: 'social',
          name: e.eventName,
          action: 'Created social event',
          date: new Date(e.createdAt),
        });
      });

    // Users created by HR/Admin (new field captured going forward)
    users
      .filter(u => u.createdById === currentUser.id)
      .forEach(u => {
        rows.push({
          type: 'user',
          name: u.name,
          action: `Created staff account (${u.department})`,
          date: new Date(u.createdAt || Date.now()),
        });
      });

    return rows.sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [cashFlows, clients, currentUser, leads, leaveRequests, socialEvents, users]);

  const clientLeadHistory = useMemo(() => {
    // Non-admin users see only their own history; admins see everything
    const getUserLeads = () => {
      if (isAdmin) return leads;
      return leads.filter(l => l.createdBy === currentUser?.id || l.assignedTo === currentUser?.id);
    };

    const getUserClients = () => {
      if (isAdmin) return clients;
      return clients.filter(c => c.assignedTo === currentUser?.id);
    };

    return [
      ...getUserClients().map(c => ({
        type: 'client' as const,
        name: c.name,
        action: 'Converted to client',
        package: c.package,
        date: c.convertedAt || c.assignedAt || new Date(),
        assignedAt: c.assignedAt,
        daysOnQueue: c.assignedAt ? calculateDaysOnQueue(c.assignedAt) : 0,
      })),
      ...getUserLeads().map(l => ({
        type: 'lead' as const,
        name: l.name,
        action: `Lead created (${l.status})`,
        package: l.package,
        date: l.createdAt,
        assignedAt: l.assignedAt,
        daysOnQueue: l.assignedAt ? calculateDaysOnQueue(l.assignedAt) : 0,
      })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [clients, currentUser, isAdmin, leads]);

  if (showActivityHistory) {
    return (
      <div className="module-card">
        <h2 className="text-2xl font-bold text-primary mb-6">My Activity History</h2>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted">
                <th className="p-3 text-left text-primary font-semibold">Item</th>
                <th className="p-3 text-left text-primary font-semibold">Action</th>
                <th className="p-3 text-left text-primary font-semibold">Date</th>
              </tr>
            </thead>
            <tbody>
              {activityHistory.map((item, idx) => (
                <tr key={idx} className="border-b border-border hover:bg-muted/50 transition-colors">
                  <td className="p-3">
                    <div className="font-medium">{item.name}</div>
                    <span className="text-xs px-2 py-0.5 rounded bg-primary/10 text-primary">
                      {item.type}
                    </span>
                  </td>
                  <td className="p-3">{item.action}</td>
                  <td className="p-3">{new Date(item.date).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {activityHistory.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">No activity records found</div>
          )}
        </div>

        <div className="mt-4 text-xs text-muted-foreground">
          Note: this view tracks actions from cashflows, leave processing, social events, and staff creation going forward.
        </div>
      </div>
    );
  }

  return (
    <div className="module-card">
      <h2 className="text-2xl font-bold text-primary mb-6">
        {isAdmin ? 'All Client & Lead History' : 'My Client & Lead History'}
      </h2>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-muted">
              <th className="p-3 text-left text-primary font-semibold">Name</th>
              <th className="p-3 text-left text-primary font-semibold">Action</th>
              <th className="p-3 text-left text-primary font-semibold hidden md:table-cell">Package</th>
              <th className="p-3 text-left text-primary font-semibold">Days on Queue</th>
              <th className="p-3 text-left text-primary font-semibold">Date</th>
            </tr>
          </thead>
          <tbody>
            {clientLeadHistory.map((item, idx) => (
              <tr key={idx} className="border-b border-border hover:bg-muted/50 transition-colors">
                <td className="p-3">
                  <div className="font-medium">{item.name}</div>
                  <span className={`text-xs px-2 py-0.5 rounded ${
                    item.type === 'client' ? 'bg-info/20 text-info' : 'bg-success/20 text-success'
                  }`}>
                    {item.type}
                  </span>
                </td>
                <td className="p-3">{item.action}</td>
                <td className="p-3 hidden md:table-cell">{item.package}</td>
                <td className="p-3">
                  <span className={`font-medium ${
                    item.daysOnQueue > 14 ? 'text-destructive' :
                    item.daysOnQueue > 7 ? 'text-warning' :
                    'text-success'
                  }`}>
                    {item.daysOnQueue} days
                  </span>
                </td>
                <td className="p-3">{new Date(item.date).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {clientLeadHistory.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No history records found
          </div>
        )}
      </div>

      <div className="mt-6 p-4 bg-muted rounded-lg">
        <h3 className="font-semibold text-primary mb-3">Queue Duration Legend</h3>
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-success" />
            <span className="text-sm">0-7 days (Good)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-warning" />
            <span className="text-sm">8-14 days (Review)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-destructive" />
            <span className="text-sm">15+ days (Action needed)</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HistoryModule;
