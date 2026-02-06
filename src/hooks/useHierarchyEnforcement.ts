/**
 * React Hook for Hierarchy Enforcement
 * 
 * Provides easy access to hierarchy enforcement rules in components
 */

import { useMemo } from 'react';
import { HierarchyEnforcementService } from '@/lib/hierarchy-enforcement';
import { SubmissionComplianceService } from '@/lib/submission-compliance';
import { AdminAccessControlService } from '@/lib/admin-access-control';
import type { Assignment, User, DSR, WSR } from '@/types';

interface UseHierarchyEnforcementProps {
  assignments: Assignment[];
  currentUserId: string;
  currentUserRole: string;
}

export function useHierarchyEnforcement({
  assignments,
  currentUserId,
  currentUserRole,
}: UseHierarchyEnforcementProps) {
  const hierarchyService = useMemo(
    () => new HierarchyEnforcementService(assignments),
    [assignments]
  );

  const complianceService = useMemo(
    () => new SubmissionComplianceService(),
    []
  );

  const adminService = useMemo(
    () => new AdminAccessControlService(),
    []
  );

  /**
   * Check if current user can view a report
   */
  const canViewReport = (reportOwnerId: string, reportId: string, reportType: 'dsr' | 'wsr') => {
    return hierarchyService.canViewReport(currentUserId, reportOwnerId, reportId, reportType);
  };

  /**
   * Check if current user can edit a report
   */
  const canEditReport = (report: DSR | WSR, reportType: 'dsr' | 'wsr') => {
    return hierarchyService.canEditReport(currentUserId, report, reportType);
  };

  /**
   * Check if current user can review/approve a report
   */
  const canReviewReport = (reportOwnerId: string) => {
    return hierarchyService.canReviewReport(currentUserId, reportOwnerId);
  };

  /**
   * Get list of users whose reports current user can see
   */
  const getVisibleReportOwners = () => {
    return hierarchyService.getVisibleReportOwners(currentUserId);
  };

  /**
   * Get primary reviewer for current user
   */
  const getMyPrimaryReviewer = () => {
    return hierarchyService.getPrimaryReviewer(currentUserId);
  };

  /**
   * Get all reviewers for current user
   */
  const getMyReviewers = () => {
    return hierarchyService.getAllReviewers(currentUserId);
  };

  /**
   * Get escalation chain for current user
   */
  const getMyEscalationChain = () => {
    return hierarchyService.getEscalationChain(currentUserId);
  };

  /**
   * Check if user has submitted DSR for a date
   */
  const hasDSRForDate = (userId: string, date: Date, reports: DSR[]) => {
    return complianceService.hasDSRForDate(userId, date, reports);
  };

  /**
   * Check if user has submitted WSR for a week
   */
  const hasWSRForWeek = (userId: string, weekStart: Date, reports: WSR[]) => {
    return complianceService.hasWSRForWeek(userId, weekStart, reports);
  };

  /**
   * Get missing reports for a user
   */
  const getMissingReports = (
    userId: string,
    startDate: Date,
    endDate: Date,
    dsrReports: DSR[],
    wsrReports: WSR[]
  ) => {
    return {
      missingDSRs: complianceService.getMissingDSRs(userId, startDate, endDate, dsrReports),
      missingWSRs: complianceService.getMissingWSRs(userId, startDate, endDate, wsrReports),
    };
  };

  /**
   * Get compliance metrics
   */
  const getComplianceMetrics = (
    users: User[],
    startDate: Date,
    endDate: Date,
    dsrReports: DSR[],
    wsrReports: WSR[]
  ) => {
    return complianceService.generateComplianceReport(users, startDate, endDate, dsrReports, wsrReports);
  };

  /**
   * Check if current user is admin/HR
   */
  const isAdminOrHR = () => {
    return currentUserRole === 'admin' || currentUserRole === 'hr';
  };

  /**
   * Check if current user is org owner
   */
  const isOrgOwner = () => {
    return currentUserRole === 'org_owner';
  };

  /**
   * Get org owner view (aggregated data only)
   */
  const getOrgOwnerView = (reports: (DSR | WSR)[], reportType: 'dsr' | 'wsr') => {
    if (!isOrgOwner()) {
      throw new Error('Only org owner can access this view');
    }
    return adminService.getOrgOwnerView(reports, reportType);
  };

  /**
   * Get HR view (compliance metrics only)
   */
  const getHRView = (users: User[], reports: (DSR | WSR)[], reportType: 'dsr' | 'wsr') => {
    if (currentUserRole !== 'hr' && currentUserRole !== 'admin') {
      throw new Error('Only HR/Admin can access this view');
    }
    return adminService.getHRView(users, reports, reportType);
  };

  /**
   * Start audit mode (admin only)
   */
  const startAuditMode = (userName: string, reason: string) => {
    if (!isAdminOrHR()) {
      throw new Error('Only admin/HR can start audit mode');
    }
    return adminService.startAuditMode(currentUserId, userName, reason);
  };

  /**
   * End audit mode
   */
  const endAuditMode = (sessionId: string) => {
    return adminService.endAuditMode(sessionId);
  };

  /**
   * Check if can access report in audit mode
   */
  const canAccessInAuditMode = (sessionId: string, reportId: string, reportType: 'dsr' | 'wsr') => {
    return adminService.canAccessInAuditMode(sessionId, reportId, reportType);
  };

  /**
   * Get audit logs
   */
  const getAuditLogs = (filters?: {
    userId?: string;
    action?: string;
    startDate?: Date;
    endDate?: Date;
  }) => {
    return hierarchyService.getAuditLogs(filters as any);
  };

  return {
    // Visibility & Access Control
    canViewReport,
    canEditReport,
    canReviewReport,
    getVisibleReportOwners,
    
    // User's Hierarchy
    getMyPrimaryReviewer,
    getMyReviewers,
    getMyEscalationChain,
    
    // Compliance Tracking
    hasDSRForDate,
    hasWSRForWeek,
    getMissingReports,
    getComplianceMetrics,
    
    // Admin/HR Access
    isAdminOrHR,
    isOrgOwner,
    getOrgOwnerView,
    getHRView,
    startAuditMode,
    endAuditMode,
    canAccessInAuditMode,
    
    // Audit
    getAuditLogs,
  };
}
