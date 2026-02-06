/**
 * SUBMISSION COMPLIANCE TRACKER
 * 
 * Enforces mandatory reporting requirements:
 * - 1 DSR per working day for every active user
 * - 1 WSR per week for every active user
 * - No exceptions by role
 */

import type { User, DSR, WSR, SubmissionCompliance, ComplianceMetrics } from '@/types';

export class SubmissionComplianceService {
  /**
   * Check if a user has submitted DSR for a specific date
   */
  hasDSRForDate(userId: string, date: Date, reports: DSR[]): boolean {
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    return reports.some(report => {
      const reportDate = new Date(report.date);
      reportDate.setHours(0, 0, 0, 0);
      return report.userId === userId && 
             reportDate.getTime() === targetDate.getTime() &&
             report.reportStatus !== 'draft';
    });
  }

  /**
   * Check if a user has submitted WSR for a specific week
   */
  hasWSRForWeek(userId: string, weekStart: Date, reports: WSR[]): boolean {
    const targetWeekStart = new Date(weekStart);
    targetWeekStart.setHours(0, 0, 0, 0);

    return reports.some(report => {
      const reportWeekStart = new Date(report.weekStartDate);
      reportWeekStart.setHours(0, 0, 0, 0);
      return report.userId === userId && 
             reportWeekStart.getTime() === targetWeekStart.getTime() &&
             report.reportStatus !== 'draft';
    });
  }

  /**
   * Get missing DSRs for a user in a date range
   */
  getMissingDSRs(
    userId: string,
    startDate: Date,
    endDate: Date,
    reports: DSR[],
    excludeWeekends: boolean = true
  ): Date[] {
    const missing: Date[] = [];
    const current = new Date(startDate);
    current.setHours(0, 0, 0, 0);

    const end = new Date(endDate);
    end.setHours(0, 0, 0, 0);

    while (current <= end) {
      // Skip weekends if configured
      const dayOfWeek = current.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

      if (!excludeWeekends || !isWeekend) {
        if (!this.hasDSRForDate(userId, current, reports)) {
          missing.push(new Date(current));
        }
      }

      current.setDate(current.getDate() + 1);
    }

    return missing;
  }

  /**
   * Get missing WSRs for a user in a date range
   */
  getMissingWSRs(
    userId: string,
    startDate: Date,
    endDate: Date,
    reports: WSR[]
  ): Date[] {
    const missing: Date[] = [];
    const current = this.getWeekStart(new Date(startDate));
    const end = this.getWeekStart(new Date(endDate));

    while (current <= end) {
      if (!this.hasWSRForWeek(userId, current, reports)) {
        missing.push(new Date(current));
      }

      current.setDate(current.getDate() + 7);
    }

    return missing;
  }

  /**
   * Calculate compliance for a single user
   */
  getUserCompliance(
    user: User,
    startDate: Date,
    endDate: Date,
    dsrReports: DSR[],
    wsrReports: WSR[]
  ): {
    dsrCompliance: number;
    wsrCompliance: number;
    missingDSRs: number;
    missingWSRs: number;
    overallCompliance: number;
  } {
    if (!user.isActive) {
      return {
        dsrCompliance: 100,
        wsrCompliance: 100,
        missingDSRs: 0,
        missingWSRs: 0,
        overallCompliance: 100,
      };
    }

    const missingDSRs = this.getMissingDSRs(user.id, startDate, endDate, dsrReports);
    const missingWSRs = this.getMissingWSRs(user.id, startDate, endDate, wsrReports);

    const expectedDSRs = this.getWorkingDays(startDate, endDate);
    const expectedWSRs = this.getWeekCount(startDate, endDate);

    const dsrCompliance = expectedDSRs > 0 
      ? ((expectedDSRs - missingDSRs.length) / expectedDSRs) * 100 
      : 100;

    const wsrCompliance = expectedWSRs > 0 
      ? ((expectedWSRs - missingWSRs.length) / expectedWSRs) * 100 
      : 100;

    const overallCompliance = (dsrCompliance + wsrCompliance) / 2;

    return {
      dsrCompliance,
      wsrCompliance,
      missingDSRs: missingDSRs.length,
      missingWSRs: missingWSRs.length,
      overallCompliance,
    };
  }

  /**
   * Generate compliance report for all users
   */
  generateComplianceReport(
    users: User[],
    startDate: Date,
    endDate: Date,
    dsrReports: DSR[],
    wsrReports: WSR[]
  ): ComplianceMetrics {
    const activeUsers = users.filter(u => u.isActive);
    let compliantCount = 0;

    const departmentMap = new Map<string, { total: number; compliant: number }>();

    activeUsers.forEach(user => {
      const compliance = this.getUserCompliance(user, startDate, endDate, dsrReports, wsrReports);
      const isCompliant = compliance.overallCompliance >= 90; // 90% threshold

      if (isCompliant) compliantCount++;

      // Track by department
      const deptStats = departmentMap.get(user.department) || { total: 0, compliant: 0 };
      deptStats.total++;
      if (isCompliant) deptStats.compliant++;
      departmentMap.set(user.department, deptStats);
    });

    const departmentBreakdown = Array.from(departmentMap.entries()).map(([dept, stats]) => ({
      department: dept,
      totalUsers: stats.total,
      compliantUsers: stats.compliant,
      complianceRate: (stats.compliant / stats.total) * 100,
    }));

    return {
      totalUsers: activeUsers.length,
      compliantUsers: compliantCount,
      nonCompliantUsers: activeUsers.length - compliantCount,
      complianceRate: activeUsers.length > 0 ? (compliantCount / activeUsers.length) * 100 : 100,
      avgSubmissionTime: 0, // TODO: Calculate from submission timestamps
      departmentBreakdown,
    };
  }

  /**
   * Get list of users with missing submissions
   */
  getNonCompliantUsers(
    users: User[],
    date: Date,
    dsrReports: DSR[],
    wsrReports: WSR[]
  ): SubmissionCompliance[] {
    const nonCompliant: SubmissionCompliance[] = [];
    const weekStart = this.getWeekStart(date);

    users.filter(u => u.isActive).forEach(user => {
      const hasDSR = this.hasDSRForDate(user.id, date, dsrReports);
      const hasWSR = this.hasWSRForWeek(user.id, weekStart, wsrReports);

      if (!hasDSR) {
        nonCompliant.push({
          userId: user.id,
          userName: user.name,
          department: user.department,
          period: date,
          reportType: 'dsr',
          isSubmitted: false,
          isLate: this.isLate(date),
          daysOverdue: this.getDaysOverdue(date),
        });
      }

      if (!hasWSR && this.isWeekEnd(date)) {
        nonCompliant.push({
          userId: user.id,
          userName: user.name,
          department: user.department,
          period: weekStart,
          reportType: 'wsr',
          isSubmitted: false,
          isLate: this.isLate(date),
          daysOverdue: this.getDaysOverdue(date),
        });
      }
    });

    return nonCompliant;
  }

  /**
   * Helper: Get start of week (Monday)
   */
  private getWeekStart(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  /**
   * Helper: Count working days between dates
   */
  private getWorkingDays(startDate: Date, endDate: Date): number {
    let count = 0;
    const current = new Date(startDate);
    current.setHours(0, 0, 0, 0);

    const end = new Date(endDate);
    end.setHours(0, 0, 0, 0);

    while (current <= end) {
      const dayOfWeek = current.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        count++;
      }
      current.setDate(current.getDate() + 1);
    }

    return count;
  }

  /**
   * Helper: Count weeks between dates
   */
  private getWeekCount(startDate: Date, endDate: Date): number {
    const start = this.getWeekStart(startDate);
    const end = this.getWeekStart(endDate);
    const diffTime = end.getTime() - start.getTime();
    const diffWeeks = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 7));
    return diffWeeks + 1;
  }

  /**
   * Helper: Check if date is past deadline
   */
  private isLate(date: Date): boolean {
    const now = new Date();
    const target = new Date(date);
    target.setHours(23, 59, 59, 999);
    return now > target;
  }

  /**
   * Helper: Calculate days overdue
   */
  private getDaysOverdue(date: Date): number {
    if (!this.isLate(date)) return 0;
    const now = new Date();
    const target = new Date(date);
    const diffTime = now.getTime() - target.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  }

  /**
   * Helper: Check if date is end of week
   */
  private isWeekEnd(date: Date): boolean {
    return date.getDay() === 0; // Sunday
  }
}
