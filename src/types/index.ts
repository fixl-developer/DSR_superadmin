// User & Role Types
export type UserRole = 'employee' | 'team_lead' | 'manager' | 'hr' | 'admin' | 'intern';

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: UserRole;
  department: string;
  departmentId?: string | null;
  permissions?: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Assignment & Hierarchy Types
export interface Assignment {
  id: string;
  userId: string; // The person being assigned
  seniorId: string; // The person they report to
  assignmentType: 'direct' | 'project' | 'dotted_line';
  isPrimaryReviewer: boolean; // Only one primary reviewer per user
  canApprove: boolean; // Can this senior approve reports
  isActive: boolean;
  startDate: Date;
  endDate?: Date;
  createdAt: Date;
  createdBy: string;
}

export interface HierarchyNode {
  user: User;
  seniors: Assignment[]; // People this user reports to
  juniors: Assignment[]; // People reporting to this user
  depth: number; // Distance from org root
}

// Report Types
export type ReportStatus = 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'escalated';
export type ReportType = 'dsr' | 'wsr';
export type BlockerSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface DSR {
  id: string;
  userId: string;
  userName: string;
  date: Date;
  taskTitle: string;
  taskDescription: string;
  status: string;
  priority: string;
  workType: string;
  project: string;
  timeSpent: string;
  eta: string;
  links: string;
  tasksCompleted: string;
  tasksInProgress: string;
  blockers: string;
  blockerSeverity?: BlockerSeverity;
  notes?: string;
  reportStatus: ReportStatus;
  attachments?: Attachment[];
  isEditable: boolean; // Locked after submission day
  submittedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  reviewedBy?: string;
  reviewedAt?: Date;
  reviewNote?: string;
  escalatedTo?: string[];
  escalatedAt?: Date;
}

export interface WSR {
  id: string;
  userId: string;
  userName: string;
  weekStartDate: Date;
  weekEndDate: Date;
  achievements: string;
  challenges: string;
  nextWeekPlan: string;
  blockers: string;
  blockerSeverity?: BlockerSeverity;
  notes?: string;
  reportStatus: ReportStatus;
  attachments?: Attachment[];
  isEditable: boolean; // Locked after week ends
  submittedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  reviewedBy?: string;
  reviewedAt?: Date;
  reviewNote?: string;
  escalatedTo?: string[];
  escalatedAt?: Date;
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: string;
  size: number;
}

// Analytics Types
export interface AnalyticsData {
  totalReports: number;
  pendingApprovals: number;
  approvedReports: number;
  rejectedReports: number;
  submissionRate: number;
  weeklyTrend: WeeklyTrend[];
  departmentStats: DepartmentStat[];
}

export interface WeeklyTrend {
  week: string;
  dsr: number;
  wsr: number;
}

export interface DepartmentStat {
  department: string;
  submitted: number;
  pending: number;
  approved: number;
}

// Notification Types
export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
}

// Admin Types
export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: AuditAction;
  resource: string;
  resourceId: string;
  details: string;
  timestamp: Date;
  ip?: string;
  userAgent?: string;
  success: boolean;
}

export type AuditAction =
  | 'report_view'
  | 'report_create'
  | 'report_edit'
  | 'report_submit'
  | 'report_approve'
  | 'report_reject'
  | 'report_escalate'
  | 'assignment_create'
  | 'assignment_modify'
  | 'assignment_delete'
  | 'user_create'
  | 'user_modify'
  | 'user_deactivate'
  | 'admin_access'
  | 'hr_access'
  | 'audit_mode_enter'
  | 'audit_mode_exit';

export interface SystemHealth {
  status: 'healthy' | 'degraded' | 'down';
  uptime: number;
  lastChecked: Date;
  services: ServiceStatus[];
}

export interface ServiceStatus {
  name: string;
  status: 'operational' | 'degraded' | 'down';
  latency?: number;
}

// Compliance & Submission Tracking
export interface SubmissionCompliance {
  userId: string;
  userName: string;
  department: string;
  period: Date; // For DSR: the day, for WSR: week start
  reportType: ReportType;
  isSubmitted: boolean;
  submittedAt?: Date;
  isLate: boolean;
  daysOverdue?: number;
}

export interface ComplianceMetrics {
  totalUsers: number;
  compliantUsers: number;
  nonCompliantUsers: number;
  complianceRate: number;
  avgSubmissionTime: number; // hours
  departmentBreakdown: DepartmentCompliance[];
}

export interface DepartmentCompliance {
  department: string;
  totalUsers: number;
  compliantUsers: number;
  complianceRate: number;
}

// Navigation Types
export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  badge?: number;
}
