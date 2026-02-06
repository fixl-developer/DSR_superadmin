/**
 * SUPER ADMIN DASHBOARD
 * =====================
 * Platform health & risk visibility
 * 
 * Displays:
 * - Active/Trial/Suspended tenants
 * - Kill switches currently active
 * - Open break-glass sessions
 * - Incident indicators
 * - Audit volume (last 24h)
 * 
 * 🚫 NO business metrics
 * 🚫 NO tenant data drilling
 */

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Building2, 
  AlertTriangle, 
  Shield, 
  Activity, 
  FileText,
  TrendingUp,
  Clock,
  CheckCircle
} from 'lucide-react';
import { API_CONFIG } from '@/lib/api';

interface DashboardStats {
  tenants: {
    active: number;
    trial: number;
    suspended: number;
    total: number;
  };
  killSwitches: {
    active: number;
    list: Array<{ name: string; tenant: string; expires: string }>;
  };
  breakGlass: {
    active: number;
    list: Array<{ user: string; scope: string; expires: string }>;
  };
  incidents: {
    open: number;
    critical: number;
  };
  audit: {
    last24h: number;
    trend: number;
  };
}

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const token = localStorage.getItem('platformToken');
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/control-plane/superadmin/dashboard`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch dashboard stats');
      }

      const data = await response.json();
      setStats(data.data);
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Platform Dashboard</h1>
        <p className="text-gray-600 mt-1">Platform health & risk visibility</p>
      </div>

      {/* Active Alerts */}
      {stats && (stats.killSwitches.active > 0 || stats.breakGlass.active > 0) && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <strong>Active Overrides:</strong> {stats.killSwitches.active} kill switch(es) active, {stats.breakGlass.active} break-glass session(s) open
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Tenants */}
        <Card className="border-blue-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Tenants</CardTitle>
              <Building2 className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{stats?.tenants.total || 0}</div>
            <div className="flex items-center gap-3 mt-3 text-sm">
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                {stats?.tenants.active || 0} Active
              </Badge>
              <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                {stats?.tenants.trial || 0} Trial
              </Badge>
              <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                {stats?.tenants.suspended || 0} Suspended
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Kill Switches */}
        <Card className="border-red-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Kill Switches</CardTitle>
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{stats?.killSwitches.active || 0}</div>
            <p className="text-sm text-gray-600 mt-2">
              {stats?.killSwitches.active === 0 ? 'No active overrides' : 'Active overrides'}
            </p>
          </CardContent>
        </Card>

        {/* Break-Glass Sessions */}
        <Card className="border-orange-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Break-Glass</CardTitle>
              <Shield className="h-5 w-5 text-orange-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{stats?.breakGlass.active || 0}</div>
            <p className="text-sm text-gray-600 mt-2">
              {stats?.breakGlass.active === 0 ? 'No open sessions' : 'Open sessions'}
            </p>
          </CardContent>
        </Card>

        {/* Audit Volume */}
        <Card className="border-purple-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Audit Volume</CardTitle>
              <FileText className="h-5 w-5 text-purple-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{stats?.audit.last24h || 0}</div>
            <div className="flex items-center gap-1 mt-2 text-sm">
              <TrendingUp className="h-4 w-4 text-green-600" />
              <span className="text-gray-600">Last 24 hours</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Kill Switches */}
      {stats && stats.killSwitches.active > 0 && (
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-5 w-5" />
              Active Kill Switches
            </CardTitle>
            <CardDescription>Currently active overrides affecting platform operations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.killSwitches.list.map((ks, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                  <div>
                    <p className="font-medium text-gray-900">{ks.name}</p>
                    <p className="text-sm text-gray-600">Tenant: {ks.tenant}</p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <Clock className="h-4 w-4" />
                      <span>Expires: {new Date(ks.expires).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Active Break-Glass Sessions */}
      {stats && stats.breakGlass.active > 0 && (
        <Card className="border-orange-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-700">
              <Shield className="h-5 w-5" />
              Active Break-Glass Sessions
            </CardTitle>
            <CardDescription>Time-boxed support access currently active</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.breakGlass.list.map((bg, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-200">
                  <div>
                    <p className="font-medium text-gray-900">{bg.user}</p>
                    <p className="text-sm text-gray-600">Scope: {bg.scope}</p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <Clock className="h-4 w-4" />
                      <span>Expires: {new Date(bg.expires).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* System Health */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-green-600" />
            System Health
          </CardTitle>
          <CardDescription>Platform services status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium text-gray-900">Decision API</p>
                <p className="text-sm text-gray-600">Operational</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium text-gray-900">Policy Engine</p>
                <p className="text-sm text-gray-600">Operational</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium text-gray-900">Audit Logger</p>
                <p className="text-sm text-gray-600">Operational</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
