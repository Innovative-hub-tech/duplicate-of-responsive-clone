import React, { useMemo, useRef } from 'react';
import { useApp } from '@/context/AppContext';
import { Trophy, Medal, Award, TrendingUp, Users, Download, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const BestPerformerModule: React.FC = () => {
  const { users, leads, clients, cashFlows } = useApp();
  const { toast } = useToast();
  const reportRef = useRef<HTMLDivElement>(null);

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const monthName = new Date(currentYear, currentMonth).toLocaleString('default', { month: 'long' });

  const performanceData = useMemo(() => {
    return users
      .filter(u => u.status === 'active' && u.department !== 'Admin')
      .map(user => {
        // Calculate performance metrics
        const userLeads = leads.filter(l => l.createdBy === user.id);
        const userClients = clients.filter(c => c.assignedTo === user.id);
        const userCashFlows = cashFlows.filter(cf => cf.recordedBy === user.id && cf.type === 'inflow');
        
        // Monthly performance
        const monthlyLeads = userLeads.filter(l => {
          const date = new Date(l.createdAt);
          return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
        });
        
        const monthlyClients = userClients.filter(c => {
          const date = new Date(c.convertedAt || c.assignedAt || new Date());
          return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
        });
        
        const monthlyRevenue = userCashFlows
          .filter(cf => {
            const date = new Date(cf.date);
            return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
          })
          .reduce((sum, cf) => sum + cf.amount, 0);
        
        // Calculate score based on department
        let score = 0;
        switch (user.department) {
          case 'Customer Care':
            score = monthlyLeads.length * 10;
            break;
          case 'Business Development Office':
            score = (monthlyClients.length * 20) + (monthlyLeads.length * 5);
            break;
          case 'Finance':
            score = monthlyRevenue / 10000;
            break;
          case 'Admission':
          case 'Visa':
            score = monthlyClients.length * 15;
            break;
          default:
            score = (monthlyLeads.length * 5) + (monthlyClients.length * 10);
        }
        
        return {
          user,
          leadsCreated: userLeads.length,
          clientsManaged: userClients.length,
          monthlyLeads: monthlyLeads.length,
          monthlyClients: monthlyClients.length,
          monthlyRevenue,
          score: Math.round(score),
        };
      })
      .sort((a, b) => b.score - a.score);
  }, [users, leads, clients, cashFlows, currentMonth, currentYear]);

  const topPerformer = performanceData[0];
  const topThree = performanceData.slice(0, 3);
  const restPerformers = performanceData.slice(3);

  const getRankIcon = (index: number) => {
    switch (index) {
      case 0: return <Trophy className="w-6 h-6 text-yellow-500" />;
      case 1: return <Medal className="w-6 h-6 text-gray-400" />;
      case 2: return <Award className="w-6 h-6 text-amber-600" />;
      default: return <span className="w-6 h-6 flex items-center justify-center font-bold text-muted-foreground">{index + 1}</span>;
    }
  };

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const exportPerformanceReport = () => {
    const reportDate = new Date().toLocaleDateString();
    let csvContent = `Performance Report - ${monthName} ${currentYear}\nGenerated: ${reportDate}\n\n`;
    csvContent += `Rank,Name,Department,Monthly Leads,Monthly Clients,Monthly Revenue,Score\n`;
    
    performanceData.forEach((performer, index) => {
      csvContent += `${index + 1},${performer.user.name},${performer.user.department},${performer.monthlyLeads},${performer.monthlyClients},₦${performer.monthlyRevenue.toLocaleString()},${performer.score}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Performance_Report_${monthName}_${currentYear}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);

    toast({ title: 'Performance report exported successfully!' });
  };

  return (
    <div className="module-card" ref={reportRef}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Trophy className="w-6 h-6 text-primary" />
          <h2 className="text-2xl font-bold text-primary">Best Performers</h2>
        </div>
        <Button onClick={exportPerformanceReport} variant="outline" className="gap-2">
          <Download className="w-4 h-4" />
          Export Report
        </Button>
      </div>

      {/* Best Performer of the Month */}
      {topPerformer && (
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 rounded-lg p-6 mb-6 border-2 border-primary/20">
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="w-5 h-5 text-yellow-500" />
            <h3 className="font-semibold text-primary">Best Performer of the Month</h3>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-xl">
              {topPerformer.user.avatar ? (
                <img src={topPerformer.user.avatar} alt="" className="w-full h-full object-cover rounded-full" />
              ) : (
                getInitials(topPerformer.user.name)
              )}
            </div>
            <div className="flex-1">
              <div className="text-xl font-bold">{topPerformer.user.name}</div>
              <div className="text-sm text-muted-foreground">{topPerformer.user.department}</div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-primary">{topPerformer.score}</div>
              <div className="text-sm text-muted-foreground">Performance Score</div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-border">
            <div className="text-center">
              <div className="text-lg font-bold text-success">{topPerformer.monthlyLeads}</div>
              <div className="text-xs text-muted-foreground">Monthly Leads</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-info">{topPerformer.monthlyClients}</div>
              <div className="text-xs text-muted-foreground">Monthly Clients</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-warning">₦{topPerformer.monthlyRevenue.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground">Monthly Revenue</div>
            </div>
          </div>
        </div>
      )}

      {/* Top 3 Performers */}
      {topThree.length > 1 && (
        <div className="mb-6">
          <h3 className="font-semibold text-primary mb-4 flex items-center gap-2">
            <Medal className="w-5 h-5" />
            Top 3 Performers
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topThree.map((performer, index) => (
              <div 
                key={performer.user.id} 
                className={`bg-card rounded-lg p-4 shadow-sm border ${
                  index === 0 ? 'border-yellow-500/50' : index === 1 ? 'border-gray-400/50' : 'border-amber-600/50'
                }`}
              >
                <div className="flex items-center gap-3 mb-3">
                  {getRankIcon(index)}
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center font-bold text-sm">
                    {performer.user.avatar ? (
                      <img src={performer.user.avatar} alt="" className="w-full h-full object-cover rounded-full" />
                    ) : (
                      getInitials(performer.user.name)
                    )}
                  </div>
                </div>
                <div className="font-semibold">{performer.user.name}</div>
                <div className="text-sm text-muted-foreground mb-2">{performer.user.department}</div>
                <div className="text-2xl font-bold text-primary">{performer.score} pts</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full Leaderboard */}
      <div>
        <h3 className="font-semibold text-primary mb-4 flex items-center gap-2">
          <Users className="w-5 h-5" />
          All Staff Performance
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted">
                <th className="p-3 text-left text-primary font-semibold">Rank</th>
                <th className="p-3 text-left text-primary font-semibold">Staff</th>
                <th className="p-3 text-left text-primary font-semibold hidden md:table-cell">Department</th>
                <th className="p-3 text-center text-primary font-semibold">Leads</th>
                <th className="p-3 text-center text-primary font-semibold">Clients</th>
                <th className="p-3 text-right text-primary font-semibold">Score</th>
              </tr>
            </thead>
            <tbody>
              {performanceData.map((performer, index) => (
                <tr key={performer.user.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                  <td className="p-3">
                    <div className="flex items-center justify-center w-8 h-8">
                      {getRankIcon(index)}
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center font-bold text-xs">
                        {performer.user.avatar ? (
                          <img src={performer.user.avatar} alt="" className="w-full h-full object-cover rounded-full" />
                        ) : (
                          getInitials(performer.user.name)
                        )}
                      </div>
                      <span className="font-medium">{performer.user.name}</span>
                    </div>
                  </td>
                  <td className="p-3 hidden md:table-cell text-muted-foreground">{performer.user.department}</td>
                  <td className="p-3 text-center">
                    <span className="inline-flex items-center gap-1">
                      <TrendingUp className="w-4 h-4 text-success" />
                      {performer.monthlyLeads}
                    </span>
                  </td>
                  <td className="p-3 text-center">{performer.monthlyClients}</td>
                  <td className="p-3 text-right">
                    <span className={`font-bold ${index < 3 ? 'text-primary' : 'text-foreground'}`}>
                      {performer.score}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default BestPerformerModule;
