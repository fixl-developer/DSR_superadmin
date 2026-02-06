/**
 * HIERARCHY ENFORCEMENT SERVICE
 * 
 * This service implements strict assignment-based visibility and access control.
 * 
 * CORE RULES:
 * 1. Visibility is ONLY through assignments, never through roles
 * 2. Reports move upward only - no peer or downward visibility
 * 3. One report per person per period
 * 4. No self-review or self-approval
 * 5. All access is logged immutably
 */

import type { User, Assignment, DSR, WSR, AuditLog, AuditAction } from '@/types';

export class HierarchyEnforcementService {
  private assignments: Map<string, Assignment[]> = new Map();
  private auditLogs: AuditLog[] = [];

  constructor(assignments: Assignment[]) {
    this.loadAssignments(assignments);
  }

  /**
   * Load and validate assignments
   * Detects circular dependencies
   */
  private loadAssignments(assignments: Assignment[]): void {
    this.assignments.clear();
    
    // Group by userId (juniors map)
    assignments.forEach(assignment => {
      if (!assignment.isActive) return;
      
      const existing = this.assignments.get(assignment.userId) || [];
      existing.push(assignment);
      this.assignments.set(assignment.userId, existing);
    });

    // Validate no circular dependencies
    this.validateNoCircularDependencies();
  }

  /**
   * CRITICAL: Detect circular reporting chains
   * A → B → C → A is forbidden
   */
  private validateNoCircularDependencies(): void {
    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    const hasCycle = (userId: string): boolean => {
      if (recursionStack.has(userId)) return true;
      if (visited.has(userId)) return false;

      visited.add(userId);
      recursionStack.add(userId);

      const seniors = this.assignments.get(userId) || [];
      for (const assignment of seniors) {
        if (hasCycle(assignment.seniorId)) {
          return true;
        }
      }

      recursionStack.delete(userId);
      return false;
    };

    for (const userId of this.assignments.keys()) {
      if (hasCycle(userId)) {
        throw new Error(`Circular dependency detected in reporting chain for user ${userId}`);
      }
    }
  }

  /**
   * RULE 1: Can user view a specific report?
   * 
   * ALLOW IF:
   * - report.userId === currentUserId (own report)
   * - currentUserId is assigned as senior of report.userId
   * 
   * DENY OTHERWISE
   */
  canViewReport(
    currentUserId: string,
    reportOwnerId: string,
    reportId: string,
    reportType: 'dsr' | 'wsr'
  ): { allowed: boolean; reason: string } {
    // Own report - always allowed
    if (currentUserId === reportOwnerId) {
      this.logAccess(currentUserId, 'report_view', reportType, reportId, true, 'Own report');
      return { allowed: true, reason: 'Own report' };
    }

    // Check if currentUser is a senior of reportOwner
    const reportOwnerAssignments = this.assignments.get(reportOwnerId) || [];
    const isAssignedSenior = reportOwnerAssignments.some(
      assignment => assignment.seniorId === currentUserId
    );

    if (isAssignedSenior) {
      this.logAccess(currentUserId, 'report_view', reportType, reportId, true, 'Assigned senior');
      return { allowed: true, reason: 'Assigned senior' };
    }

    // Access denied
    this.logAccess(currentUserId, 'report_view', reportType, reportId, false, 'No assignment relationship');
    return { allowed: false, reason: 'No assignment relationship' };
  }

  /**
   * RULE 2: Can user edit a report?
   * 
   * ALLOW IF:
   * - report.userId === currentUserId
   * - report is still in editable window
   * 
   * DENY OTHERWISE
   */
  canEditReport(
    currentUserId: string,
    report: DSR | WSR,
    reportType: 'dsr' | 'wsr'
  ): { allowed: boolean; reason: string } {
    // Only owner can edit
    if (currentUserId !== report.userId) {
      return { allowed: false, reason: 'Not report owner' };
    }

    // Check if still editable
    if (!report.isEditable) {
      return { allowed: false, reason: 'Edit window closed' };
    }

    // Check time-based editability
    if (reportType === 'dsr') {
      const reportDate = new Date(report.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      reportDate.setHours(0, 0, 0, 0);

      if (reportDate.getTime() !== today.getTime()) {
        return { allowed: false, reason: 'DSR can only be edited on same day' };
      }
    }

    if (reportType === 'wsr') {
      const wsr = report as WSR;
      const weekEnd = new Date(wsr.weekEndDate);
      const now = new Date();

      if (now > weekEnd) {
        return { allowed: false, reason: 'WSR can only be edited within its week' };
      }
    }

    return { allowed: true, reason: 'Owner within edit window' };
  }

  /**
   * RULE 3: Can user approve/reject a report?
   * 
   * ALLOW IF:
   * - currentUserId !== report.userId (no self-approval)
   * - currentUserId is assigned senior with canApprove = true
   * 
   * DENY OTHERWISE
   */
  canReviewReport(
    currentUserId: string,
    reportOwnerId: string
  ): { allowed: boolean; reason: string } {
    // Cannot review own report
    if (currentUserId === reportOwnerId) {
      return { allowed: false, reason: 'Cannot review own report' };
    }

    // Check if assigned senior with approval rights
    const assignments = this.assignments.get(reportOwnerId) || [];
    const canApprove = assignments.some(
      assignment => assignment.seniorId === currentUserId && assignment.canApprove
    );

    if (!canApprove) {
      return { allowed: false, reason: 'Not authorized to approve' };
    }

    return { allowed: true, reason: 'Authorized reviewer' };
  }

  /**
   * Get all users whose reports the current user can view
   */
  getVisibleReportOwners(currentUserId: string): string[] {
    const visibleUsers = new Set<string>();
    
    // Always see own reports
    visibleUsers.add(currentUserId);

    // Find all users assigned under current user
    for (const [userId, assignments] of this.assignments.entries()) {
      const isJunior = assignments.some(
        assignment => assignment.seniorId === currentUserId
      );
      if (isJunior) {
        visibleUsers.add(userId);
      }
    }

    return Array.from(visibleUsers);
  }

  /**
   * Get primary reviewer for a user
   */
  getPrimaryReviewer(userId: string): string | null {
    const assignments = this.assignments.get(userId) || [];
    const primary = assignments.find(a => a.isPrimaryReviewer);
    return primary?.seniorId || null;
  }

  /**
   * Get all reviewers (primary + secondary) for a user
   */
  getAllReviewers(userId: string): Assignment[] {
    return this.assignments.get(userId) || [];
  }

  /**
   * Get escalation chain for a user
   * Returns seniors in order: direct → their seniors → etc.
   */
  getEscalationChain(userId: string, maxDepth: number = 5): string[] {
    const chain: string[] = [];
    const visited = new Set<string>();
    let currentLevel = [userId];
    let depth = 0;

    while (currentLevel.length > 0 && depth < maxDepth) {
      const nextLevel: string[] = [];

      for (const uid of currentLevel) {
        if (visited.has(uid)) continue;
        visited.add(uid);

        const assignments = this.assignments.get(uid) || [];
        for (const assignment of assignments) {
          if (!visited.has(assignment.seniorId)) {
            chain.push(assignment.seniorId);
            nextLevel.push(assignment.seniorId);
          }
        }
      }

      currentLevel = nextLevel;
      depth++;
    }

    return chain;
  }

  /**
   * Immutable audit logging
   */
  private logAccess(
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
