/**
 * AUDIT LOG VIEWER
 * ================
 * View immutable audit trail
 * 
 * Features:
 * - Filter by tenant / actor / action
 * - Before / after diffs
 * - Immutable records
 * - Export metadata only
 * 
 * Audit logs:
 * - Append-only
 * - Retention-based expiry
 * - Cannot be edited or deleted
 */

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  FileText, 
  Search, 
  Download,
  Eye,
  Filter,
  Calendar
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { API_CONFIG } from '@/lib/api';

interface AuditLog {
  id: string;
  timestamp: string;
  actor_id: string;
  actor_email: string;
  actor_type: 'platform' | 'tenant';
  action: string;
  resource_type: string;
  resource_id: string | null;
  tenant_id: string | null;
  tenant_name?: string;
  status: 'success' | 'failure';
  metadata: any;
  ip_address: string;
}

const ACTION_TYPES = [
  'POLICY_ACTIVATE',
  'POLICY_DEACTIVATE',
  'OVERRIDE_CREATE',
  'OVERRIDE_DELETE',
  'FEATURE_FLAG_TOGGLE',
  'TENANT_SUSPEND',
  'TENANT_RESUME',
  'TENANT_READONLY',
  'DECISION_ALLOW',
  'DECISION_DENY',
];

export default function AuditLogViewer() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [detailDialog, setDetailDialog] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const token = localStorage.getItem('platformToken');
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/control-plane/superadmin/audit-logs`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch audit logs');
      }

      const data = await response.json();
      setLogs(data.data);
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
      toast({
        title: 'Error',
        description: 'Failed to load audit logs',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const token = localStorage.getItem('platformToken');
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/control-plane/superadmin/audit-logs/export`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to export audit logs');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${new Date().toISOString()}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: 'Success',
        description: 'Audit logs exported successfully',
      });
    } catch (error) {
      console.error('Failed to export audit logs:', error);
      toast({
        title: 'Error',
        description: 'Failed to export audit logs',
        variant: 'destructive',
      });
    }
  };

  const viewDetails = (log: AuditLog) => {
    setSelectedLog(log);
    setDetailDialog(true);
  };

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.actor_email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.tenant_name && log.tenant_name.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesAction = actionFilter === 'all' || log.action === actionFilter;
    const matchesStatus = statusFilter === 'all' || log.status === statusFilter;
    return matchesSearch && matchesAction && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    if (status === 'success') {
      return (
        <Badge variant="outline" className="bg-green-100 text-green-700 border-green-200">
          Success
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="bg-red-100 text-red-700 border-red-200">
        Failure
      </Badge>
    );
  };

  const getActorTypeBadge = (actorType: string) => {
    if (actorType === 'platform') {
      return (
        <Badge variant="outline" className="bg-purple-100 text-purple-700 border-purple-200">
          Platform
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="bg-blue-100 text-blue-700 border-blue-200">
        Tenant
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Audit Log Viewer</h1>
          <p className="text-gray-600 mt-1">Immutable audit trail of all platform actions</p>
        </div>
        <Button onClick={handleExport} variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Export Logs
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Logs</p>
                <p className="text-3xl font-bold text-gray-900">{logs.length}</p>
              </div>
              <FileText className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Today</p>
                <p className="text-3xl font-bold text-gray-900">
                  {logs.filter((l) => {
                    const today = new Date().toDateString();
                    return new Date(l.timestamp).toDateString() === today;
                  }).length}
                </p>
              </div>
              <Calendar className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Success Rate</p>
                <p className="text-3xl font-bold text-green-600">
                  {logs.length > 0
                    ? Math.round((logs.filter((l) => l.status === 'success').length / logs.length) * 100)
                    : 0}
                  %
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Failures</p>
                <p className="text-3xl font-bold text-red-600">
                  {logs.filter((l) => l.status === 'failure').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search by actor, action, or tenant..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Action" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              {ACTION_TYPES.map((action) => (
                <SelectItem key={action} value={action}>
                  {action}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="success">Success</SelectItem>
              <SelectItem value="failure">Failure</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Audit Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Audit Trail ({filteredLogs.length})
          </CardTitle>
          <CardDescription>Immutable record of all platform actions</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Resource</TableHead>
                <TableHead>Tenant</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-sm text-gray-600">
                    {new Date(log.timestamp).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="text-sm font-medium">{log.actor_email}</p>
                      <p className="text-xs text-gray-500">{log.ip_address}</p>
                    </div>
                  </TableCell>
                  <TableCell>{getActorTypeBadge(log.actor_type)}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{log.action}</Badge>
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="text-sm">{log.resource_type}</p>
                      {log.resource_id && (
                        <p className="text-xs text-gray-500 truncate max-w-[100px]">{log.resource_id}</p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {log.tenant_name ? (
                      <span className="text-sm">{log.tenant_name}</span>
                    ) : (
                      <Badge variant="outline" className="bg-purple-100 text-purple-700 border-purple-200">
                        Global
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>{getStatusBadge(log.status)}</TableCell>
                  <TableCell>
                    <Button size="sm" variant="ghost" onClick={() => viewDetails(log)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={detailDialog} onOpenChange={setDetailDialog}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Audit Log Details</DialogTitle>
            <DialogDescription>Complete audit record with metadata</DialogDescription>
          </DialogHeader>
          {selectedLog && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-gray-500">Timestamp</Label>
                  <p className="text-sm font-medium">{new Date(selectedLog.timestamp).toLocaleString()}</p>
                </div>
                <div>
                  <Label className="text-xs text-gray-500">Status</Label>
                  <div className="mt-1">{getStatusBadge(selectedLog.status)}</div>
                </div>
                <div>
                  <Label className="text-xs text-gray-500">Actor</Label>
                  <p className="text-sm font-medium">{selectedLog.actor_email}</p>
                </div>
                <div>
                  <Label className="text-xs text-gray-500">Actor Type</Label>
                  <div className="mt-1">{getActorTypeBadge(selectedLog.actor_type)}</div>
                </div>
                <div>
                  <Label className="text-xs text-gray-500">Action</Label>
                  <p className="text-sm font-medium">{selectedLog.action}</p>
                </div>
                <div>
                  <Label className="text-xs text-gray-500">Resource</Label>
                  <p className="text-sm font-medium">{selectedLog.resource_type}</p>
                </div>
                <div>
                  <Label className="text-xs text-gray-500">IP Address</Label>
                  <p className="text-sm font-medium">{selectedLog.ip_address}</p>
                </div>
                <div>
                  <Label className="text-xs text-gray-500">Tenant</Label>
                  <p className="text-sm font-medium">{selectedLog.tenant_name || 'Global'}</p>
                </div>
              </div>

              <div>
                <Label className="text-xs text-gray-500">Metadata</Label>
                <div className="mt-2 bg-gray-50 p-4 rounded-lg border border-gray-200">
                  <pre className="text-xs overflow-x-auto">
                    {JSON.stringify(selectedLog.metadata, null, 2)}
                  </pre>
                </div>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-xs text-blue-800">
                  <strong>Note:</strong> This audit record is immutable and cannot be edited or deleted.
                  All records are retained according to platform retention policies.
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
