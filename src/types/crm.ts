export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: Department;
  role: 'staff' | 'team_lead' | 'admin' | 'global_admin';
  avatar?: string;
  status: 'active' | 'inactive';
  password?: string;
  initialPassword?: string; // Password created by HR
  needsPasswordChange?: boolean;
  createdAt?: Date;
  createdById?: string;
  createdByName?: string;
}

export type Department =
  | 'Customer Care'
  | 'Business Development Office'
  | 'Admission'
  | 'Visa'
  | 'Finance'
  | 'HR'
  | 'Admin'
  | 'Marketing';

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  gender: 'Male' | 'Female' | 'Other';
  package: string;
  age: number;
  country: string;
  state: string;
  source: LeadSource;
  status: LeadStatus;
  createdBy: string;
  createdAt: Date;
  assignedTo?: string;
  assignedAt?: Date;
  lastActivity?: Date;
  activities: Activity[];
  documents: Document[];
  transferredFrom?: string;
  previousDepartment?: string;
}

export type LeadSource =
  | 'Referral'
  | 'Social Media'
  | 'Website'
  | 'Walk-in'
  | 'Phone Call'
  | 'Email'
  | 'Webinar'
  | 'Radio Advert'
  | 'Other';

export type LeadStatus =
  | 'Interested'
  | 'Ready'
  | 'Enquiry'
  | 'Not Interested'
  | 'Converted'
  | 'Transferred';

export interface Activity {
  id: string;
  type: 'note' | 'call' | 'email' | 'whatsapp' | 'voice_note' | 'status_change';
  content: string;
  timestamp: Date;
  user: string;
  userId?: string;
}

export interface Document {
  id: string;
  name: string;
  url: string;
  uploadedAt: Date;
}

export interface FinanceClearance {
  id: string;
  clearedAt: Date;
  clearedBy: string;
  transferNumber: number;
  description?: string;
}

export interface Client {
  id: string;
  leadId: string;
  name: string;
  email: string;
  phone: string;
  package: string;
  packageAmount: number;
  amountPaid: number;
  balance: number;
  invoiceNo: string;
  payments: Payment[];
  admissionStage?: number;
  visaStage?: number;
  assignedTo?: string;
  assignedAt?: Date;
  convertedAt?: Date;
  currentDepartment?: Department;
  lastActivity?: Date;
  transferredFrom?: string;
  previousDepartment?: string;
  bdoTransferredTo?: Department;
  isActiveInPreviousDept?: boolean;
  isActive?: boolean;
  financeCleared?: boolean;
  financeClearedAt?: Date;
  financeClearedBy?: string;
  financeClearances?: FinanceClearance[]; // Track each finance verification
  financeTransferCount?: number; // How many times transferred to Finance
  activities?: Activity[];
  documents?: Document[];
}

export interface Payment {
  id: string;
  amount: number;
  method: 'Cash' | 'Bank Transfer' | 'POS' | 'Cheque/Draft' | 'Multiple Methods';
  date: Date;
  description?: string;
  bankName?: string;
}

export interface CashFlow {
  id: string;
  type: 'inflow' | 'outflow';
  name: string;
  description: string;
  amount: number;
  paymentMode: 'Cash' | 'Cheques' | 'Bank Transfer' | 'POS' | 'Others';
  date: Date;
  recordedBy: string;
  receiptNo: string;
  clientId?: string;
  clientEmail?: string;
  clientBalance?: number;
  amountPaid?: number;
}

export interface DepartmentTarget {
  id?: string;
  department: Department;
  targetType: string;
  targetValue: number;
  currentValue: number;
  period: string;
}

export interface Challenge {
  id: string;
  userId: string;
  userName: string;
  department: Department;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved';
  createdAt: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
}

export interface AttendanceState {
  id: string;
  userId: string;
  date: string;
  clockInTime?: Date;
  clockOutTime?: Date;
  breakStartTime?: Date;
  breakEndTime?: Date;
  isOnBreak?: boolean;
  totalBreakDuration?: number;
}

export interface Policy {
  id: string;
  title: string;
  description: string;
  content: string;
  lastUpdated: Date;
}

export interface Notification {
  id: string;
  type: 'lead' | 'client' | 'payment' | 'system' | 'message' | 'idle';
  message: string;
  read: boolean;
  timestamp: Date;
  targetModule?: string;
  targetId?: string;
  userId?: string;
}

export interface LeaveRequest {
  id: string;
  staffId: string;
  staffName: string;
  staffDepartment?: Department;
  type: 'Annual Leave' | 'Compassionate Leave' | 'Sick Leave' | 'Maternity Leave' | 'Paternity Leave';
  startDate: Date;
  endDate: Date;
  days: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  hrAssigned?: string;
  processedById?: string;
  processedByName?: string;
  processedAt?: Date;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  date: Date;
  clockIn?: Date;
  clockOut?: Date;
  breakStart?: Date;
  breakEnd?: Date;
}

export interface AdminSettings {
  maxUsers: number;
  teamLeads: Record<string, string>;
  departmentLimits: Record<string, number>;
}

export interface SocialEvent {
  id: string;
  eventName: string;
  dateToObserve: Date;
  significance: string;
  organizationVision: string;
  whoCelebrates: 'all_staff_admin' | 'all_staff' | 'public_and_staff';
  howCelebrated: string;
  createdBy: string;
  createdAt: Date;
}

