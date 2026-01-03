import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, Lead, Client, Notification, LeaveRequest, Department, AdminSettings, CashFlow, DepartmentTarget, Challenge, Policy, SocialEvent, AttendanceState } from '@/types/crm';
import { useFirebaseAuth } from '@/hooks/useFirebaseAuth';
import { useCollection } from '@/hooks/useFirestore';
import { doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface AppState {
  currentUser: User | null;
  isAuthenticated: boolean;
  isDarkMode: boolean;
  currentModule: string;
  leads: Lead[];
  clients: Client[];
  notifications: Notification[];
  leaveRequests: LeaveRequest[];
  users: User[];
  adminSettings: AdminSettings;
  cashFlows: CashFlow[];
  departmentTargets: DepartmentTarget[];
  challenges: Challenge[];
  policies: Policy[];
  socialEvents: SocialEvent[];
  attendanceStates: AttendanceState[];
  loading: boolean;
}

interface AppContextType extends Omit<AppState, 'loading'> {
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; needsPasswordChange?: boolean; user?: User; error?: string }>;
  logout: () => Promise<void>;
  register: (user: Partial<User>, password: string) => Promise<boolean>;
  registerByHR: (user: Partial<User>, password: string) => Promise<boolean>;
  updatePassword: (userId: string, newPassword: string) => Promise<boolean>;
  toggleTheme: () => void;
  setCurrentModule: (module: string) => void;
  addLead: (lead: Omit<Lead, 'id' | 'createdAt' | 'activities' | 'documents'>) => Promise<void>;
  updateLead: (id: string, updates: Partial<Lead>) => Promise<void>;
  deleteLead: (id: string) => Promise<void>;
  transferLead: (leadId: string, toDepartment: Department, toUserId?: string) => Promise<void>;
  addClient: (client: Omit<Client, 'id' | 'payments'>) => Promise<void>;
  updateClient: (id: string, updates: Partial<Client>) => Promise<void>;
  transferClient: (clientId: string, toDepartment: Department, toUserId?: string) => Promise<void>;
  reactivateClient: (clientId: string) => Promise<void>;
  addFinanceClearance: (clientId: string, transferNumber: number, description?: string) => Promise<void>;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  getUserNotifications: () => Notification[];
  addLeaveRequest: (request: Omit<LeaveRequest, 'id' | 'status'>) => Promise<void>;
  updateLeaveRequest: (id: string, status: 'approved' | 'rejected') => Promise<void>;
  updateUser: (id: string, updates: Partial<User>) => Promise<void>;
  updateUserAvatar: (avatar: string) => Promise<void>;
  toggleTeamLead: (userId: string, department: Department) => Promise<void>;
  updateMaxUsers: (max: number) => Promise<void>;
  updateDepartmentLimit: (department: Department, limit: number) => Promise<void>;
  canRegisterInDepartment: (department: Department) => { canRegister: boolean; message: string };
  addCashFlow: (cashFlow: Omit<CashFlow, 'id' | 'date'>) => Promise<void>;
  updateDepartmentTarget: (target: Omit<DepartmentTarget, 'currentValue'>) => Promise<void>;
  addChallenge: (challenge: Omit<Challenge, 'id' | 'createdAt' | 'status'>) => Promise<void>;
  updateChallenge: (id: string, updates: Partial<Challenge>) => Promise<void>;
  addPolicy: (policy: Omit<Policy, 'id' | 'lastUpdated'>) => Promise<void>;
  updatePolicy: (id: string, updates: Partial<Policy>) => Promise<void>;
  deletePolicy: (id: string) => Promise<void>;
  addSocialEvent: (event: Omit<SocialEvent, 'id' | 'createdAt'>) => Promise<void>;
  getIdleClients: () => Client[];
  getIdleLeads: () => Lead[];
  isGlobalAdmin: () => boolean;
  canRegisterUsers: () => boolean;
  getDepartmentUsers: (department: Department) => User[];
  getTeamActivities: () => { user: User; activities: any[] }[];
  updateAttendanceState: (state: Partial<AttendanceState>) => Promise<void>;
  getAttendanceState: () => AttendanceState | undefined;
  resolveChallenge: (id: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const samplePolicies: Policy[] = [
  { id: '1', title: 'Leave Policy', description: 'Guidelines for requesting and approving employee leave including annual, sick, and compassionate leave.', content: 'Full leave policy content...', lastUpdated: new Date('2024-01-01') },
  { id: '2', title: 'Data Protection Policy', description: 'Rules for handling client and company data, ensuring GDPR compliance and data security.', content: 'Full data protection content...', lastUpdated: new Date('2024-01-05') },
  { id: '3', title: 'Attendance Policy', description: 'Guidelines for work hours, clock-in/out procedures, and handling of late arrivals or absences.', content: 'Full attendance policy...', lastUpdated: new Date('2024-01-10') },
  { id: '4', title: 'Commission Structure', description: 'Details of sales commission rates, eligibility criteria, and payment schedules.', content: 'Full commission structure...', lastUpdated: new Date('2024-01-15') },
  { id: '5', title: 'Client Handling Policy', description: 'Best practices for managing client relationships, communication standards, and escalation procedures.', content: 'Full client handling policy...', lastUpdated: new Date('2024-01-20') },
  { id: '6', title: 'Refund Policy', description: 'Conditions and procedures for processing client refunds and handling disputes.', content: 'Full refund policy...', lastUpdated: new Date('2024-01-25') },
];

const defaultAdminSettings: AdminSettings = {
  maxUsers: 50,
  teamLeads: {},
  departmentLimits: {
    'Customer Care': 10,
    'Business Development Office': 15,
    'Admission': 8,
    'Visa': 8,
    'Finance': 5,
    'HR': 3,
    'Marketing': 5,
    'Admin': 3,
  },
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('isDarkMode');
    return saved ? JSON.parse(saved) : false;
  });
  const [currentModule, setCurrentModuleState] = useState('dashboard');
  
  // Firebase Auth
  const { 
    appUser, 
    isAuthenticated, 
    loading: authLoading, 
    login: firebaseLogin,
    register: firebaseRegister,
    registerByHR: firebaseRegisterByHR,
    updatePassword: firebaseUpdatePassword,
    logout: firebaseLogout,
    setAppUser,
  } = useFirebaseAuth();
  
  // Firestore collections
  const { data: users, loading: usersLoading, addItem: addUserToDb, updateItem: updateUserInDb } = useCollection<User>('users');
  const { data: leads, loading: leadsLoading, addItem: addLeadToDb, updateItem: updateLeadInDb, deleteItem: deleteLeadFromDb } = useCollection<Lead>('leads');
  const { data: clients, loading: clientsLoading, addItem: addClientToDb, updateItem: updateClientInDb } = useCollection<Client>('clients');
  const { data: notifications, addItem: addNotificationToDb, updateItem: updateNotificationInDb } = useCollection<Notification>('notifications');
  const { data: leaveRequests, addItem: addLeaveRequestToDb, updateItem: updateLeaveRequestInDb } = useCollection<LeaveRequest>('leaveRequests');
  const { data: cashFlows, addItem: addCashFlowToDb } = useCollection<CashFlow>('cashFlows');
  const { data: departmentTargets, addItem: addTargetToDb, updateItem: updateTargetInDb } = useCollection<DepartmentTarget>('departmentTargets');
  const { data: challenges, addItem: addChallengeToDb, updateItem: updateChallengeInDb } = useCollection<Challenge>('challenges');
  const { data: policies, addItem: addPolicyToDb, updateItem: updatePolicyInDb, deleteItem: deletePolicyFromDb, setItem: setPolicyInDb } = useCollection<Policy>('policies');
  const { data: socialEvents, addItem: addSocialEventToDb } = useCollection<SocialEvent>('socialEvents');
  const { data: attendanceStates, addItem: addAttendanceToDb, updateItem: updateAttendanceInDb } = useCollection<AttendanceState>('attendanceStates');
  const { data: adminSettingsData, setItem: setAdminSettingsInDb } = useCollection<AdminSettings & { id: string }>('settings');
  
  const adminSettings = adminSettingsData.find(s => s.id === 'adminSettings') || { id: 'adminSettings', ...defaultAdminSettings };
  
  const loading = authLoading || usersLoading || leadsLoading || clientsLoading;

  // Initialize default policies if none exist
  useEffect(() => {
    if (!loading && policies.length === 0) {
      samplePolicies.forEach(policy => {
        setPolicyInDb(policy.id, { title: policy.title, description: policy.description, content: policy.content, lastUpdated: policy.lastUpdated });
      });
    }
  }, [loading, policies.length]);

  // Dark mode persistence
  useEffect(() => {
    localStorage.setItem('isDarkMode', JSON.stringify(isDarkMode));
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode(!isDarkMode);
  const setCurrentModule = (module: string) => setCurrentModuleState(module);

  // Auth functions
  const login = async (email: string, password: string) => {
    return firebaseLogin(email, password);
  };

  const logout = async () => {
    await firebaseLogout();
    setCurrentModuleState('dashboard');
  };

  const register = async (userData: Partial<User>, password: string): Promise<boolean> => {
    const isFirstUser = users.length === 0;
    if (!isFirstUser) return false;
    
    const result = await firebaseRegister(userData, password, isFirstUser);
    return result.success;
  };

  const registerByHR = async (userData: Partial<User>, password: string): Promise<boolean> => {
    const dept = userData.department || 'Customer Care';
    const { canRegister } = canRegisterInDepartment(dept);
    if (!canRegister) return false;
    
    if (users.some(u => u.email.toLowerCase() === userData.email?.toLowerCase())) {
      return false;
    }
    
    const result = await firebaseRegisterByHR(userData, password);
    return result.success;
  };

  const updatePassword = async (_userId: string, newPassword: string): Promise<boolean> => {
    try {
      const success = await firebaseUpdatePassword(newPassword);
      if (success && appUser) {
        setAppUser({ ...appUser, needsPasswordChange: false });
      }
      return success;
    } catch (error) {
      console.error('Password update failed:', error);
      return false;
    }
  };

  // Lead functions
  const addLead = async (lead: Omit<Lead, 'id' | 'createdAt' | 'activities' | 'documents'>) => {
    const newLead = {
      ...lead,
      createdAt: new Date(),
      assignedAt: new Date(),
      lastActivity: new Date(),
      activities: [],
      documents: [],
    };
    await addLeadToDb(newLead);
  };

  const updateLead = async (id: string, updates: Partial<Lead>) => {
    await updateLeadInDb(id, { ...updates, lastActivity: new Date() });
  };

  const deleteLead = async (id: string) => {
    await deleteLeadFromDb(id);
  };

  const transferLead = async (leadId: string, toDepartment: Department, toUserId?: string) => {
    const lead = leads.find(l => l.id === leadId);
    if (!lead || lead.status === 'Transferred') return;

    const fromDepartment = appUser?.department;
    const newActivity = {
      id: Date.now().toString(),
      type: 'status_change' as const,
      content: `Lead transferred to ${toDepartment}${toUserId ? ` - assigned to ${users.find(u => u.id === toUserId)?.name}` : ''}`,
      timestamp: new Date(),
      user: appUser?.name || 'System',
      userId: appUser?.id,
    };

    await updateLeadInDb(leadId, {
      status: 'Transferred' as const,
      assignedTo: toUserId,
      assignedAt: new Date(),
      lastActivity: new Date(),
      activities: [...lead.activities, newActivity],
      transferredFrom: fromDepartment,
      previousDepartment: fromDepartment,
    });

    await addNotification({
      type: 'lead',
      message: `Lead ${lead.name} has been transferred to ${toDepartment}`,
      read: false,
      targetModule: 'leads-list',
      targetId: leadId,
      userId: toUserId,
    });
  };

  // Client functions
  const addClient = async (client: Omit<Client, 'id' | 'payments'>) => {
    const newClient = {
      ...client,
      payments: [],
      convertedAt: new Date(),
      currentDepartment: 'Business Development Office' as Department,
      lastActivity: new Date(),
      isActive: true,
      activities: [],
      documents: [],
    };
    await addClientToDb(newClient);
  };

  const updateClient = async (id: string, updates: Partial<Client>) => {
    await updateClientInDb(id, { ...updates, lastActivity: new Date() });
  };

  const transferClient = async (clientId: string, toDepartment: Department, toUserId?: string) => {
    const client = clients.find(c => c.id === clientId);
    if (!client) return;

    const fromDepartment = appUser?.department;
    const isBDOTransfer = fromDepartment === 'Business Development Office';

    const stageUpdates: Partial<Client> = {};
    if (toDepartment === 'Admission') {
      stageUpdates.admissionStage = 1;
    } else if (toDepartment === 'Visa') {
      stageUpdates.visaStage = 1;
    }

    let financeTransferCount = client.financeTransferCount || 0;
    if (toDepartment === 'Finance') {
      financeTransferCount += 1;
    }

    const newActivity = {
      id: Date.now().toString(),
      type: 'status_change' as const,
      content: `Client transferred from ${fromDepartment} to ${toDepartment}${toUserId ? ` - assigned to ${users.find(u => u.id === toUserId)?.name}` : ''}`,
      timestamp: new Date(),
      user: appUser?.name || 'System',
      userId: appUser?.id,
    };

    await updateClientInDb(clientId, {
      currentDepartment: toDepartment,
      assignedTo: toUserId || client.assignedTo,
      assignedAt: new Date(),
      lastActivity: new Date(),
      transferredFrom: fromDepartment,
      previousDepartment: fromDepartment,
      bdoTransferredTo: isBDOTransfer ? toDepartment : client.bdoTransferredTo,
      isActiveInPreviousDept: isBDOTransfer ? false : undefined,
      activities: [...(client.activities || []), newActivity],
      financeTransferCount,
      ...stageUpdates,
    });

    await addNotification({
      type: 'client',
      message: `Client ${client.name} has been transferred to ${toDepartment}`,
      read: false,
      targetModule: toDepartment === 'Admission' ? 'admission-module' : toDepartment === 'Visa' ? 'visa-module' : 'finance-module',
      targetId: clientId,
      userId: toUserId,
    });
  };

  const reactivateClient = async (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    if (!client) return;

    await updateClientInDb(clientId, {
      currentDepartment: 'Business Development Office',
      isActive: true,
      isActiveInPreviousDept: true,
      bdoTransferredTo: undefined,
      lastActivity: new Date(),
    });

    await addNotification({
      type: 'client',
      message: `Client ${client.name} has been reactivated by ${appUser?.name}`,
      read: false,
      targetModule: 'clients-list',
      targetId: clientId,
    });
  };

  const addFinanceClearance = async (clientId: string, transferNumber: number, description?: string) => {
    const client = clients.find(c => c.id === clientId);
    if (!client) return;

    const newClearance = {
      id: Date.now().toString(),
      clearedAt: new Date(),
      clearedBy: appUser?.name || 'Unknown',
      transferNumber,
      description,
    };

    await updateClientInDb(clientId, {
      financeClearances: [...(client.financeClearances || []), newClearance],
      financeCleared: true,
      financeClearedAt: new Date(),
      financeClearedBy: appUser?.name,
      lastActivity: new Date(),
    });

    await addNotification({
      type: 'client',
      message: `Client ${client.name} has been verified/cleared by Finance (Transfer #${transferNumber})`,
      read: false,
      targetModule: 'clients-list',
      targetId: clientId,
    });
  };

  // Notification functions
  const addNotification = async (notification: Omit<Notification, 'id' | 'timestamp'>) => {
    await addNotificationToDb({
      ...notification,
      timestamp: new Date(),
    });
  };

  const markNotificationRead = async (id: string) => {
    await updateNotificationInDb(id, { read: true });
  };

  const getUserNotifications = () => {
    if (!appUser) return [];
    // Only show notifications that are specifically for this user
    // Global notifications (no userId) should only go to admins
    return notifications.filter(n => {
      if (n.userId) {
        return n.userId === appUser.id;
      }
      // Global notifications only for admin/global_admin
      return appUser.role === 'admin' || appUser.role === 'global_admin';
    });
  };

  // Leave request functions
  const addLeaveRequest = async (request: Omit<LeaveRequest, 'id' | 'status'>) => {
    await addLeaveRequestToDb({
      ...request,
      status: 'pending',
    });
  };

  const updateLeaveRequest = async (id: string, status: 'approved' | 'rejected') => {
    await updateLeaveRequestInDb(id, {
      status,
      processedById: appUser?.id,
      processedByName: appUser?.name,
      processedAt: new Date(),
    });
  };

  // User functions
  const updateUser = async (id: string, updates: Partial<User>) => {
    await updateUserInDb(id, updates);
    if (appUser?.id === id) {
      setAppUser({ ...appUser, ...updates });
    }
  };

  const updateUserAvatar = async (avatar: string) => {
    if (!appUser) return;
    await updateUserInDb(appUser.id, { avatar });
    setAppUser({ ...appUser, avatar });
  };

  const toggleTeamLead = async (userId: string, department: Department) => {
    const user = users.find(u => u.id === userId);
    if (!user) return;

    const currentTeamLead = adminSettings.teamLeads[department];
    
    if (currentTeamLead === userId) {
      await updateUserInDb(userId, { role: 'staff' });
      await setAdminSettingsInDb('adminSettings', {
        ...adminSettings,
        teamLeads: { ...adminSettings.teamLeads, [department]: '' },
      });
    } else {
      await updateUserInDb(userId, { role: 'team_lead' });
      if (currentTeamLead) {
        await updateUserInDb(currentTeamLead, { role: 'staff' });
      }
      await setAdminSettingsInDb('adminSettings', {
        ...adminSettings,
        teamLeads: { ...adminSettings.teamLeads, [department]: userId },
      });
    }
  };

  const updateMaxUsers = async (max: number) => {
    await setAdminSettingsInDb('adminSettings', {
      ...adminSettings,
      maxUsers: max,
    });
  };

  const updateDepartmentLimit = async (department: Department, limit: number) => {
    await setAdminSettingsInDb('adminSettings', {
      ...adminSettings,
      departmentLimits: { ...adminSettings.departmentLimits, [department]: limit },
    });
  };

  const canRegisterInDepartment = (department: Department): { canRegister: boolean; message: string } => {
    const deptUsers = users.filter(u => u.department === department);
    const limit = adminSettings.departmentLimits[department] || 10;
    
    if (deptUsers.length >= limit) {
      return { canRegister: false, message: `Department limit exceeded. Contact Admin.` };
    }
    return { canRegister: true, message: '' };
  };

  // Cash flow functions
  const addCashFlow = async (cashFlow: Omit<CashFlow, 'id' | 'date'>) => {
    await addCashFlowToDb({
      ...cashFlow,
      date: new Date(),
    });
  };

  // Target functions
  const updateDepartmentTarget = async (target: Omit<DepartmentTarget, 'currentValue'>) => {
    const existing = departmentTargets.find(
      t => t.department === target.department && t.targetType === target.targetType
    );
    
    if (existing) {
      await updateTargetInDb(existing.id as unknown as string, target);
    } else {
      await addTargetToDb({ ...target, currentValue: 0 });
    }
  };

  // Challenge functions
  const addChallenge = async (challenge: Omit<Challenge, 'id' | 'createdAt' | 'status'>) => {
    await addChallengeToDb({
      ...challenge,
      createdAt: new Date(),
      status: 'open',
    });
    
    await addNotification({
      type: 'system',
      message: `New ${challenge.priority} challenge reported: ${challenge.title}`,
      read: false,
      targetModule: 'challenges',
    });
  };

  const updateChallenge = async (id: string, updates: Partial<Challenge>) => {
    await updateChallengeInDb(id, updates);
  };

  const resolveChallenge = async (id: string) => {
    const challenge = challenges.find(c => c.id === id);
    if (!challenge) return;
    
    await updateChallengeInDb(id, {
      status: 'resolved',
      resolvedAt: new Date(),
      resolvedBy: appUser?.name,
    });
    
    await addNotification({
      type: 'system',
      message: `Your reported issue "${challenge.title}" has been resolved`,
      read: false,
      targetModule: 'challenges',
      userId: challenge.userId,
    });
  };

  // Policy functions
  const addPolicy = async (policy: Omit<Policy, 'id' | 'lastUpdated'>) => {
    await addPolicyToDb({
      ...policy,
      lastUpdated: new Date(),
    });
  };

  const updatePolicy = async (id: string, updates: Partial<Policy>) => {
    await updatePolicyInDb(id, { ...updates, lastUpdated: new Date() });
  };

  const deletePolicy = async (id: string) => {
    await deletePolicyFromDb(id);
  };

  // Social event functions
  const addSocialEvent = async (event: Omit<SocialEvent, 'id' | 'createdAt'>) => {
    await addSocialEventToDb({
      ...event,
      createdAt: new Date(),
    });
    
    await addNotification({
      type: 'system',
      message: `New Social Event: ${event.eventName} on ${new Date(event.dateToObserve).toLocaleDateString()}`,
      read: false,
      targetModule: 'social-events',
    });
  };

  // Attendance functions
  const updateAttendanceState = async (updates: Partial<AttendanceState>) => {
    if (!appUser) return;
    const today = new Date().toISOString().split('T')[0];
    const existing = attendanceStates.find(
      a => a.userId === appUser.id && a.date === today
    );
    
    if (existing) {
      await updateAttendanceInDb(existing.id, updates);
    } else {
      await addAttendanceToDb({
        userId: appUser.id,
        date: today,
        ...updates,
      });
    }
  };

  const getAttendanceState = (): AttendanceState | undefined => {
    if (!appUser) return undefined;
    const today = new Date().toISOString().split('T')[0];
    return attendanceStates.find(
      a => a.userId === appUser.id && a.date === today
    );
  };

  // Utility functions
  const getIdleClients = () => {
    const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
    return clients.filter(c => {
      const lastAct = c.lastActivity ? new Date(c.lastActivity) : new Date(c.assignedAt || c.convertedAt || new Date());
      return lastAct < fortyEightHoursAgo && c.isActive !== false;
    });
  };

  const getIdleLeads = () => {
    const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
    return leads.filter(l => {
      const lastAct = l.lastActivity ? new Date(l.lastActivity) : new Date(l.createdAt);
      return lastAct < fortyEightHoursAgo && l.status !== 'Converted' && l.status !== 'Transferred';
    });
  };

  const isGlobalAdmin = () => appUser?.role === 'global_admin';

  const canRegisterUsers = () => {
    const dept = appUser?.department;
    const role = appUser?.role;
    return dept === 'Admin' || dept === 'HR' || role === 'global_admin' || role === 'admin';
  };

  const getDepartmentUsers = (department: Department) => {
    return users.filter(u => u.department === department && u.status === 'active');
  };

  const getTeamActivities = () => {
    if (!appUser) return [];
    const dept = appUser.department;
    const deptUsers = users.filter(u => u.department === dept && u.id !== appUser.id);
    
    return deptUsers.map(user => {
      const userLeads = leads.filter(l => l.assignedTo === user.id);
      const userClients = clients.filter(c => c.assignedTo === user.id);
      
      const activities: any[] = [];
      userLeads.forEach(lead => {
        lead.activities.forEach(act => {
          if (act.userId === user.id) {
            activities.push({ ...act, leadName: lead.name, type: 'lead' });
          }
        });
      });
      
      return { user, activities, leadsCount: userLeads.length, clientsCount: userClients.length };
    });
  };

  return (
    <AppContext.Provider value={{
      currentUser: appUser,
      isAuthenticated,
      isDarkMode,
      currentModule,
      leads,
      clients,
      notifications,
      leaveRequests,
      users,
      adminSettings,
      cashFlows,
      departmentTargets,
      challenges,
      policies,
      socialEvents,
      attendanceStates,
      loading,
      login,
      logout,
      register,
      registerByHR,
      updatePassword,
      toggleTheme,
      setCurrentModule,
      addLead,
      updateLead,
      deleteLead,
      transferLead,
      addClient,
      updateClient,
      transferClient,
      reactivateClient,
      addNotification,
      markNotificationRead,
      getUserNotifications,
      addLeaveRequest,
      updateLeaveRequest,
      updateUser,
      updateUserAvatar,
      toggleTeamLead,
      updateMaxUsers,
      updateDepartmentLimit,
      canRegisterInDepartment,
      addCashFlow,
      updateDepartmentTarget,
      addChallenge,
      updateChallenge,
      addPolicy,
      updatePolicy,
      deletePolicy,
      addSocialEvent,
      getIdleClients,
      getIdleLeads,
      isGlobalAdmin,
      canRegisterUsers,
      getDepartmentUsers,
      getTeamActivities,
      addFinanceClearance,
      updateAttendanceState,
      getAttendanceState,
      resolveChallenge,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};
