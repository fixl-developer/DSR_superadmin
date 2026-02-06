/**
 * ADMIN / HR ACCESS CONTROL
 * 
 * By default, Admin/HR cannot see report content.
 * Access is granted only through:
 * - Audit mode (explicit, logged)
 * - Escalation context (when report is escalated)
 * 
 * Org Owner sees only aggregated data, never individual content.
 */

import type { User, DSR, WSR, AuditLog, AuditAction } from '@/types';

export interface AuditModeSession {
  id: string;
  userId: string;
  userName: string;
  reason: string;
  startTime: Date;
  endTime?: Date;
  isActive: boolean;
  accessedReports: string[];
}

export class AdminAccessControlService {
  private auditSessions: Map<string, AuditModeSession> = new Map();
  private auditLogs: AuditLog[] = [];

  /**
   * Start audit mode session
   * Requires explicit reason and is fully logged
   */
  startAuditMode(
    userId: string,
    userName: string,
    reason: string
  ): { sessionId: string; session: AuditModeSession } {
    const sessionId = `audit_${Date.now()}_${userId}`;
    
    const session: AuditModeSession = {
      id: sessionId,
      userId,
      userName,
      reason,
      startTime: new Date(),
      isActive: true,
      accessedReports: [],
    };

    this.auditSessions.set(sessionId, session);

    this.logAction(userId, 'audit_mode_enter', 'audit_session', sessionId, true, reason);

    return { sessionId, session };
  }

  /**
   * End audit mode session
   */
  endAuditMode(sessionId: string): void {
    const session = this.auditSessions.get(sessionId);
    if (!session) {
      throw new Error('Audit session not found');
    }

    session.isActive = false;
    session.endTime = new Date();

    this.logAction(
      session.userId,
      'audit_mode_exit',
      'audit_session',
      sessionId,
      true,
      `Accessed ${session.accessedReports.length} reports`
    );
  }

  /**
   * Check if user can access report content in audit mode
   */
  canAccessInAuditMode(
    sessionId: string,
    reportId: string,
    reportType: 'dsr' | 'wsr'
  ): { allowed: boolean; reason: string } {
    const session = this.auditSessions.get(sessionId);

    if (!session) {
      return { allowed: false, reason: 'No active audit session' };
    }

    if (!session.isActive) {
      return { allowed: false, reason: 'Audit session expired' };
    }

    // Log the access
    session.accessedReports.push(reportId);
    this.logAction(
      session.userId,
      'report_view',
      reportType,
      reportId,
      true,
      `Audit mode: ${session.reason}`
    );

    return { allowed: true, reason: 'Audit mode active' };
  }

  /**
   * Check if user can access report through escalation
   */
  canAccessThroughEscalation(
    userId: string,
    report: DSR | WSR
  ): { allowed: boolean; reason: string } {
    if (report.reportStatus !== 'escalated') {
      return { allowed: false, reason: 'Report not escalated' };
    }

    if (!report.escalatedTo || !report.escalatedTo.includes(userId)) {
      return { allowed: false, reason: 'Not in escalation chain' };
    }

    this.logAction(
      userId,
      'report_view',
      'escalated_report',
      report.id,
      true,
      'Escalation access'
    );

    return { allowed: true, reason: 'Escalation access granted' };
  }

  /**
   * Org Owner can only see aggregated data
   * This method returns sanitized metrics without individual content
   */
  getOrgOwnerView(
    reports: (DSR | WSR)[],
    reportType: 'dsr' | 'wsr'
  ): {
    totalReports: number;
    submittedReports: number;
    pendingReports: number;
    approvedReports: number;
    escalatedReports: number;
    avgCompletionTime: number;
    departmentBreakdown: Record<string, number>;
  } {
    const submitted = reports.filter(r => r.reportStatus === 'submitted').length;
    const pending = reports.filter(r => r.reportStatus === 'under_review').length;
    const approved = reports.filter(r => r.reportStatus === 'approved').length;
    const escalated = reports.filter(r => r.reportStatus === 'escalated').length;

    // Calculate avg completion time (submitted to approved)
    const completedReports = reports.filter(r => 
      r.reportStatus === 'approved' && r.submittedAt && r.reviewedAt
    );
    
    const totalTime = completedReports.reduce((sum, r) => {
      const submitted = new Date(r.submittedAt!).getTime();
      const reviewed = new Date(r.reviewedAt!).getTime();
      return sum + (reviewed - submitted);
    }, 0);

    const avgCompletionTime = completedReports.length > 0
      ? totalTime / completedReports.length / (1000 * 60 * 60) // hours
      : 0;

    // Department breakdown (count only, no content)
    const departmentBreakdown: Record<string, number> = {};
    reports.forEach(r => {
      // Note: We'd need to join with user data to get department
      // For now, this is a placeholder
      departmentBreakdown['Unknown'] = (departmentBreakdown['Unknown'] || 0) + 1;
    });

    return {
      totalReports: reports.length,
      submittedReports: submitted,
      pendingReports: pending,
      approvedReports: approved,
      escalatedReports: escalated,
      avgCompletionTime,
      departmentBreakdown,
    };
  }

  /**
   * HR can see compliance metrics but not content
   */
  getHRView(
    users: User[],
    reports: (DSR | WSR)[],
    reportType: 'dsr' | 'wsr'
  ): {
    totalUsers: number;
    activeUsers: number;
    submissionRate: number;
    onTimeSubmissions: number;
    lateSubmissions: number;
    missingSubmissions: number;
    userBreakdown: Array<{
      userId: string;
      userName: string;
      department: string;
      submissionCount: number;
      onTimeCount: number;
      lateCount: number;
    }>;
  } {
    const activeUsers = users.filter(u => u.isActive);
    const userReportCounts = new Map<string, { onTime: number; late: number }>();

    reports.forEach(report => {
      const counts = userReportCounts.get(report.userId) || { onTime: 0, late: 0 };
      
      // Determine if submission was on time
      if (report.submittedAt) {
        const isOnTime = this.isSubmissionOnTime(report, reportType);
        if (isOnTime) {
          counts.onTime++;
        } else {
          counts.late++;
        }
      }
      
      userReportCounts.set(report.userId, counts);
    });

    const userBreakdown = activeUsers.map(user => {
      const counts = userReportCounts.get(user.id) || { onTime: 0, late: 0 };
      return {
        userId: user.id,
        userName: user.name,
        department: user.department,
        submissionCount: counts.onTime + counts.late,
        onTimeCount: counts.onTime,
        lateCount: counts.late,
      };
    });

    const totalSubmissions = reports.filter(r => r.submittedAt).length;
    const onTimeSubmissions = Array.from(userReportCounts.values())
      .reduce((sum, counts) => sum + counts.onTime, 0);
    const lateSubmissions = Array.from(userReportCounts.values())
      .reduce((sum, counts) => sum + counts.late, 0);

    return {
      totalUsers: activeUsers.length,
      activeUsers: activeUsers.length,
      submissionRate: activeUsers.length > 0 ? (totalSubmissions / activeUsers.length) * 100 : 0,
      onTimeSubmissions,
      lateSubmissions,
      missingSubmissions: 0, // Would need to calculate expected vs actual
      userBreakdown,
    };
  }

  /**
   * Get all audit sessions (for admin review)
   */
  getAuditSessions(filters?: {
    userId?: string;
    isActive?: boolean;
    startDate?: Date;
    endDate?: Date;
  }): AuditModeSession[] {
    let sessions = Array.from(this.auditSessions.values());

    if (filters?.userId) {
      sessions = sessions.filter(s => s.userId === filters.userId);
    }

    if (filters?.isActive !== undefined) {
      sessions = sessions.filter(s => s.isActive === filters.isActive);
    }

    if (filters?.startDate) {
      sessions = sessions.filter(s => s.startTime >= filters.startDate!);
    }

    if (filters?.endDate) {
      sessions = sessions.filter(s => s.startTime <= filters.endDate!);
    }

    return sessions;
  }

  /**
   * Helper: Check if submission was on time
   */
  private isSubmissionOnTime(report: DSR | WSR, reportType: 'dsr' | 'wsr'): boolean {
    if (!report.submittedAt) return false;

    const submittedAt = new Date(report.submittedAt);

    if (reportType === 'dsr') {
      const dsr = report as DSR;
      const reportDate = new Date(dsr.date);
      reportDate.setHours(23, 59, 59, 999);
      return submittedAt <= reportDate;
    }

    if (reportType === 'wsr') {
      const wsr = report as WSR;
      const weekEnd = new Date(wsr.weekEndDate);
      weekEnd.setHours(23, 59, 59, 999);
      return submittedAt <= weekEnd;
    }

    return false;
  }

  /**
   * Immutable audit logging
   */
  private logAction(
    userId: string,
    action: AuditAction,
    resource: string,
    resourceId: string,
    success: boolean,
    details: string
  ): void {
    const log: AuditLog = {
      id: `audit_${Date.now()}_${Math.random()}`,
      userId,
      userName: '', // Should be populated from user service
      action,
      resource,
      resourceId,
      details,
      timestamp: new Date(),
      success,
    };

    this.auditLogs.push(log);
  }

  /**
   * Get audit logs (read-only)
   */
  getAuditLogs(filters?: {
    userId?: string;
    action?: AuditAction;
    startDate?: Date;
    endDate?: Date;
  }): AuditLog[] {
    let logs = [...this.auditLogs];

    if (filters?.userId) {
      logs = logs.filter(log => log.userId === filters.userId);
    }

    if (filters?.action) {
      logs = logs.filter(log => log.action === filters.action);
    }

    if (filters?.startDate) {
      logs = logs.filter(log => log.timestamp >= filters.startDate!);
    }

    if (filters?.endDate) {
      logs = logs.filter(log => log.timestamp <= filters.endDate!);
    }

    return logs;
  }
}
