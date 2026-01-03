import React from 'react';
import { useApp } from '@/context/AppContext';
import Header from './Header';
import Sidebar from './Sidebar';
import Dashboard from './modules/Dashboard';
import Results from './modules/Results';
import LeadsList from './modules/LeadsList';
import ClientsList from './modules/ClientsList';
import CreateLead from './modules/CreateLead';
import FinanceModule from './modules/FinanceModule';
import AdmissionModule from './modules/AdmissionModule';
import VisaModule from './modules/VisaModule';
import HRModule from './modules/HRModule';
import MarketingModule from './modules/MarketingModule';
import MessagingModule from './modules/MessagingModule';
import AttendanceModule from './modules/AttendanceModule';
import LeaveRequestModule from './modules/LeaveRequestModule';
import HistoryModule from './modules/HistoryModule';
import UserManagement from './modules/UserManagement';
import RecyclingBin from './modules/RecyclingBin';
import AdminPolicies from './modules/AdminPolicies';
import UserPolicies from './modules/UserPolicies';
import IdleClients from './modules/IdleClients';
import IdleLeads from './modules/IdleLeads';
import CashFlowModule from './modules/CashFlowModule';
import DepartmentTargets from './modules/DepartmentTargets';
import ChallengesModule from './modules/ChallengesModule';
import AdminAnalytics from './modules/AdminAnalytics';
import TeamActivitiesModule from './modules/TeamActivitiesModule';
import SocialEventsModule from './modules/SocialEventsModule';
import BestPerformerModule from './modules/BestPerformerModule';

const BRAND_LOGO_URL = '/favicon.jpg';

const MainApp: React.FC = () => {
  const { currentModule } = useApp();

  const renderModule = () => {
    switch (currentModule) {
      case 'dashboard': return <Dashboard />;
      case 'results': return <Results />;
      case 'leads-list': return <LeadsList />;
      case 'clients-list': return <ClientsList />;
      case 'create-lead': return <CreateLead />;
      case 'finance-module': return <FinanceModule />;
      case 'admission-module': return <AdmissionModule />;
      case 'visa-module': return <VisaModule />;
      case 'hr-module': return <HRModule />;
      case 'marketing-module': return <MarketingModule />;
      case 'messaging': return <MessagingModule />;
      case 'attendance': return <AttendanceModule />;
      case 'leave-request': return <LeaveRequestModule />;
      case 'history': return <HistoryModule />;
      case 'user-management': return <UserManagement />;
      case 'recycling-bin': return <RecyclingBin />;
      case 'admin-policies': return <AdminPolicies />;
      case 'user-policies': return <UserPolicies />;
      case 'idle-clients': return <IdleClients />;
      case 'idle-leads': return <IdleLeads />;
      case 'cash-flow': return <CashFlowModule />;
      case 'department-targets': return <DepartmentTargets />;
      case 'challenges': return <ChallengesModule />;
      case 'admin-analytics': return <AdminAnalytics />;
      case 'team-activities': return <TeamActivitiesModule />;
      case 'social-events': return <SocialEventsModule />;
      case 'best-performers': return <BestPerformerModule />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-background relative">
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: `url(${BRAND_LOGO_URL})`, backgroundSize: '200px', backgroundRepeat: 'repeat', transform: 'rotate(-15deg) scale(1.5)' }} />
      </div>
      <Header />
      <div className="flex flex-col md:flex-row min-h-[calc(100vh-80px)]">
        <Sidebar />
        <main className="flex-1 p-4 md:p-6 overflow-y-auto relative z-10">{renderModule()}</main>
      </div>
      <footer className="gradient-primary text-primary-foreground text-center py-5 relative z-10">
        <p>© 2025 Fly Connect Global. All rights reserved.</p>
        <div className="flex justify-center gap-4 mt-2 text-sm">
          <a href="#" className="hover:underline">Privacy Policy</a>
          <a href="#" className="hover:underline">Terms of Service</a>
          <a href="#" className="hover:underline">Contact</a>
        </div>
        <div className="mt-2 text-sm">
          Designed by: <span className="font-semibold">Innovative Hub Tech</span> | 
          <a href="mailto:innovativet.hub@gmail.com" className="hover:underline ml-1">innovativet.hub@gmail.com</a>
        </div>
      </footer>
    </div>
  );
};

export default MainApp;
