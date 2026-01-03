import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import ProfilePictureUpload from './ProfilePictureUpload';
import { 
  LayoutDashboard, Users, UserPlus, DollarSign, GraduationCap, Plane, 
  MessageSquare, Clock, Settings, FileText, TrendingUp, Calendar, Trash2, 
  Shield, Briefcase, AlertTriangle, Target, ArrowUpDown, Eye
} from 'lucide-react';

interface MenuItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  departments?: string[];
  roles?: string[];
  excludeDepartments?: string[];
  globalAdminOnly?: boolean;
}

const Sidebar: React.FC = () => {
  const { currentUser, currentModule, setCurrentModule, getIdleClients, getIdleLeads, isGlobalAdmin } = useApp();
  const [showProfileUpload, setShowProfileUpload] = useState(false);

  // Filter idle clients/leads for current user only
  const userIdleClients = getIdleClients().filter(c => {
    if (currentUser?.role === 'admin' || currentUser?.role === 'global_admin') return true;

    if (currentUser?.department === 'Finance') {
      // Finance sees the entire Finance queue
      return c.currentDepartment === 'Finance';
    }

    if (currentUser?.department === 'Business Development Office') {
      // BDO idle badge should be per-user (assigned to me in BDO)
      return c.currentDepartment === 'Business Development Office' && c.assignedTo === currentUser.id;
    }

    // Other departments: only clients assigned to the current user
    return c.currentDepartment === currentUser?.department && c.assignedTo === currentUser?.id;
  });

  const userIdleLeads = getIdleLeads().filter(l => {
    if (currentUser?.role === 'admin' || currentUser?.role === 'global_admin') return true;
    // Idle leads badge should be per-user assignment
    return l.assignedTo === currentUser?.id;
  });
  const idleClientsCount = userIdleClients.length;
  const idleLeadsCount = userIdleLeads.length;
  const isTeamLead = currentUser?.role === 'team_lead';

  const menuItems: MenuItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'results', label: 'Results', icon: <TrendingUp className="w-5 h-5" />, excludeDepartments: ['HR'] },
    { id: 'team-activities', label: 'Team Activities', icon: <Eye className="w-5 h-5" />, roles: ['team_lead'] },
    { id: 'leads-list', label: 'Leads', icon: <Users className="w-5 h-5" />, departments: ['Customer Care', 'Business Development Office', 'Marketing', 'Admin'] },
    ...(idleLeadsCount > 0 ? [{ id: 'idle-leads', label: `Idle Leads (${idleLeadsCount})`, icon: <Clock className="w-5 h-5" />, departments: ['Customer Care', 'Admin'] }] : []),
    { id: 'clients-list', label: 'Clients', icon: <Briefcase className="w-5 h-5" />, departments: ['Business Development Office', 'Admission', 'Visa', 'Finance', 'Admin'] },
    ...(idleClientsCount > 0 ? [{ id: 'idle-clients', label: `Idle Clients (${idleClientsCount})`, icon: <Clock className="w-5 h-5" />, departments: ['Business Development Office', 'Admission', 'Visa', 'Finance', 'Admin'] }] : []),
    { id: 'create-lead', label: 'Create Lead', icon: <UserPlus className="w-5 h-5" />, departments: ['Customer Care', 'Business Development Office', 'Marketing'] },
    { id: 'cash-flow', label: 'Cash Flow', icon: <ArrowUpDown className="w-5 h-5" />, departments: ['Finance', 'Admin'] },
    { id: 'finance-module', label: 'Finance', icon: <DollarSign className="w-5 h-5" />, departments: ['Finance', 'Admin'] },
    { id: 'admission-module', label: 'Admission', icon: <GraduationCap className="w-5 h-5" />, departments: ['Admission', 'Admin'] },
    { id: 'visa-module', label: 'Visa', icon: <Plane className="w-5 h-5" />, departments: ['Visa', 'Admin'] },
    { id: 'hr-module', label: 'HR Management', icon: <Users className="w-5 h-5" />, departments: ['HR', 'Admin'] },
    { id: 'social-events', label: 'Social Events', icon: <Calendar className="w-5 h-5" />, departments: ['HR', 'Admin'] },
    { id: 'best-performers', label: 'Best Performers', icon: <TrendingUp className="w-5 h-5" />, departments: ['HR', 'Admin'] },
    { id: 'marketing-module', label: 'Marketing', icon: <TrendingUp className="w-5 h-5" />, departments: ['Admin'] },
    { id: 'messaging', label: 'Messaging', icon: <MessageSquare className="w-5 h-5" /> },
    { id: 'challenges', label: 'Report Issues', icon: <AlertTriangle className="w-5 h-5" />, globalAdminOnly: false },
    { id: 'attendance', label: 'Attendance', icon: <Clock className="w-5 h-5" /> },
    { id: 'leave-request', label: 'Leave Request', icon: <Calendar className="w-5 h-5" /> },
    { id: 'history', label: 'History', icon: <FileText className="w-5 h-5" /> },
    { id: 'admin-analytics', label: 'Analytics', icon: <TrendingUp className="w-5 h-5" />, departments: ['Admin'] },
    { id: 'department-targets', label: 'Targets', icon: <Target className="w-5 h-5" />, departments: ['Admin'] },
    { id: 'user-management', label: 'User Management', icon: <Settings className="w-5 h-5" />, departments: ['Admin'] },
    { id: 'recycling-bin', label: 'Recycling Bin', icon: <Trash2 className="w-5 h-5" />, departments: ['Admin'], globalAdminOnly: true },
    { id: 'admin-policies', label: 'Policies', icon: <Shield className="w-5 h-5" />, departments: ['Admin'] },
    { id: 'user-policies', label: 'My Policies', icon: <FileText className="w-5 h-5" />, excludeDepartments: ['Admin'] },
  ];

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const filteredMenuItems = menuItems.filter(item => {
    // Global admin only items
    if (item.globalAdminOnly && !isGlobalAdmin()) {
      return false;
    }

    // Exclude certain departments
    if (item.excludeDepartments?.includes(currentUser?.department || '')) {
      return false;
    }

    // Role-based items (e.g., team lead only)
    if (item.roles && !item.roles.includes(currentUser?.role || '')) {
      return false;
    }

    // Department-based filtering
    if (!item.departments) return true;
    if (currentUser?.role === 'admin' || currentUser?.role === 'global_admin') return true;
    return item.departments.includes(currentUser?.department || '');
  });

  // CRM Admin (non-global admin) restrictions
  const isCRMAdmin = currentUser?.role === 'admin' && !isGlobalAdmin();
  const finalMenuItems = isCRMAdmin 
    ? filteredMenuItems.filter(item => item.id !== 'challenges' && item.id !== 'recycling-bin')
    : filteredMenuItems;

  return (
    <>
      <aside className="w-64 lg:w-72 bg-sidebar flex-shrink-0 overflow-y-auto">
        <div className="p-5 border-b border-sidebar-border text-center">
          <button onClick={() => setShowProfileUpload(true)} className="w-16 h-16 rounded-full bg-sidebar-primary text-sidebar-primary-foreground flex items-center justify-center font-bold text-xl mx-auto mb-3 overflow-hidden hover:ring-2 hover:ring-primary transition-all cursor-pointer">
            {currentUser?.avatar ? <img src={currentUser.avatar} alt="" className="w-full h-full object-cover" /> : getInitials(currentUser?.name || 'U')}
          </button>
          <div className="text-sidebar-foreground font-semibold">{currentUser?.name}</div>
          <div className="text-sidebar-foreground/70 text-sm">{currentUser?.department}</div>
          {currentUser?.role === 'team_lead' && <span className="inline-block mt-2 px-2 py-1 bg-warning text-warning-foreground text-xs rounded-full">Team Lead</span>}
          {currentUser?.role === 'global_admin' && <span className="inline-block mt-2 px-2 py-1 bg-primary text-primary-foreground text-xs rounded-full">Global Admin</span>}
          {currentUser?.role === 'admin' && !isGlobalAdmin() && <span className="inline-block mt-2 px-2 py-1 bg-info text-info-foreground text-xs rounded-full">CRM Admin</span>}
        </div>
        <nav className="py-4">
          <ul>
            {finalMenuItems.map((item) => (
              <li key={item.id}>
                <button onClick={() => setCurrentModule(item.id)} className={`sidebar-link w-full flex items-center gap-3 text-left ${currentModule === item.id ? 'active bg-sidebar-accent' : ''}`}>
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <ProfilePictureUpload isOpen={showProfileUpload} onClose={() => setShowProfileUpload(false)} />
    </>
  );
};

export default Sidebar;
