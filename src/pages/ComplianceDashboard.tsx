/**
 * Compliance Dashboard
 * 
 * Shows submission compliance metrics without exposing report content
 * Accessible to HR/Admin roles
 */

import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { AlertCircle, CheckCircle, Clock, Loader2, TrendingUp, Users } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

export default function ComplianceDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  const isAdminOrHr = user?.role === 'admin' || user?.role === 'hr';
  if (!isAdminOrHr) return <Navigate to="/dashboard" replace />;

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const response = await apiClient.get('/admin/compliance');
        if (response.success && response.data) {
          setData(response.data);
        } else {
          setData(null);
        }
      } catch (err) {
        console.error('Failed to load compliance:', err);
        setData(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const complianceData = data?.metrics;
  const nonCompliantUsers = data?.nonCompliantUsers || [];

  const getComplianceColor = (rate: number) => {
    if (rate >= 90) return 'text-green-500';
    if (rate >= 75) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getComplianceBadge = (rate: number) => {
    if (rate >= 90) return <Badge className="bg-green-500">Excellent</Badge>;
    if (rate >= 75) return <Badge className="bg-yellow-500">Good</Badge>;
    return <Badge variant="destructive">Needs Attention</Badge>;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Submission Compliance"
        description="Track report submission compliance across the organization"
      />

      {loading && (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )}

      {!loading && !complianceData && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Failed to load compliance data
            </CardTitle>
            <CardDescription>Check your API connection and permissions.</CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Overview Cards */}
      {!loading && complianceData && (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{complianceData.totalUsers}</div>
            <p className="text-xs text-muted-foreground">Active employees</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Compliance Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getComplianceColor(complianceData.complianceRate)}`}>
              {complianceData.complianceRate.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">
              {complianceData.compliantUsers} of {complianceData.totalUsers} compliant
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Non-Compliant</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {complianceData.nonCompliantUsers}
            </div>
            <p className="text-xs text-muted-foreground">Users with missing reports</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Submission Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{complianceData.avgSubmissionTime.toFixed(1)}h</div>
            <p className="text-xs text-muted-foreground">Average time to submit</p>
          </CardContent>
        </Card>
      </div>
      )}

      {/* Department Breakdown */}
      {!loading && complianceData && (
      <Card>
        <CardHeader>
          <CardTitle>Department Compliance</CardTitle>
          <CardDescription>Submission compliance by department</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {complianceData.departmentBreakdown.map(dept => (
              <div key={dept.department} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-medium">{dept.department}</span>
                    {getComplianceBadge(dept.complianceRate)}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {dept.compliantUsers}/{dept.totalUsers} users
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Progress value={dept.complianceRate} className="flex-1" />
                  <span className={`text-sm font-medium ${getComplianceColor(dept.complianceRate)}`}>
                    {dept.complianceRate.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      )}

      {/* Non-Compliant Users */}
      {!loading && complianceData && (
      <Card>
        <CardHeader>
          <CardTitle>Non-Compliant Users</CardTitle>
          <CardDescription>
            Users with missing submissions (content not visible)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {nonCompliantUsers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle className="h-12 w-12 mx-auto mb-3 text-green-500 opacity-50" />
                <p>All users are compliant!</p>
              </div>
            ) : (
              nonCompliantUsers.map(user => (
                <div
                  key={user.userId}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div>
                    <div className="font-medium">{user.userName}</div>
                    <div className="text-sm text-muted-foreground">{user.department}</div>
                  </div>
                  <div className="flex items-center gap-4">
                    {user.missingDSRs > 0 && (
                      <Badge variant="destructive">
                        {user.missingDSRs} DSR{user.missingDSRs > 1 ? 's' : ''} missing
                      </Badge>
                    )}
                    {user.missingWSRs > 0 && (
                      <Badge variant="destructive">
                        {user.missingWSRs} WSR{user.missingWSRs > 1 ? 's' : ''} missing
                      </Badge>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
      )}

      {/* Important Notice */}
      <Card className="border-yellow-500/50 bg-yellow-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-yellow-500" />
            Privacy Notice
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            This dashboard shows compliance metrics only. Report content is not accessible through this view.
          </p>
          <p className="font-medium">
            To access report content, you must:
          </p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>Enter Audit Mode (requires explicit reason and is fully logged)</li>
            <li>Access through escalation context (when reports are escalated to you)</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
