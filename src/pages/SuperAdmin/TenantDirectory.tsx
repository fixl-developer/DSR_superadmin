/**
 * TENANT DIRECTORY
 * ================
 * Read-only tenant list with health indicators
 * 
 * Features:
 * - View tenant status
 * - Region & data residency
 * - License tier & usage
 * - SSO status
 * - Incident history
 * 
 * Actions (all require reason + audit):
 * - Suspend tenant
 * - Set read-only mode
 * - Resume tenant
 * - Export tenant configuration only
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Building2, 
  Search, 
  Globe, 
  Shield, 
  AlertCircle,
  CheckCircle,
  Pause,
  Play,
  Download
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiClient, handleApiError } from '@/lib/api';
import { Link } from 'react-router-dom';

interface Tenant {
  id: string;
  name: string;
  status: 'active' | 'trial' | 'suspended' | 'readonly';
  region: string;
  license_tier: string;
  user_count: number;
  seats_total?: number;
  seats_used?: number;
  over_seat_limit?: boolean;
  sso_enabled: boolean;
  created_at: string;
  last_activity: string;
}

export default function TenantDirectory() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [actionDialog, setActionDialog] = useState<{
    open: boolean;
    action: 'suspend' | 'readonly' | 'resume' | null;
    reason: string;
  }>({ open: false, action: null, reason: '' });
  const { toast } = useToast();

  useEffect(() => {
    fetchTenants();
  }, []);

  const fetchTenants = async () => {
    try {
      const data = await apiClient.get<{ success: boolean; data?: Tenant[]; error?: string }>(
        '/control-plane/superadmin/tenants'
      );
      setTenants(Array.isArray(data?.data) ? data.data : []);
    } catch (error) {
      console.error('Failed to fetch tenants:', error);
      toast({
        title: 'Error',
        description: handleApiError(error, false) || 'Failed to load tenants',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async () => {
    if (!selectedTenant || !actionDialog.action || !actionDialog.reason.trim()) {
      toast({
        title: 'Error',
        description: 'Reason is required for all actions',
        variant: 'destructive',
      });
      return;
    }

    try {
      await apiClient.post(
        `/control-plane/superadmin/tenants/${encodeURIComponent(selectedTenant.id)}/${actionDialog.action}`,
        { reason: actionDialog.reason }
      );

      toast({
        title: 'Success',
        description: `Tenant ${actionDialog.action} action completed`,
      });

      setActionDialog({ open: false, action: null, reason: '' });
      setSelectedTenant(null);
      fetchTenants();
    } catch (error) {
      console.error('Action failed:', error);
      toast({
        title: 'Error',
        description: handleApiError(error, false) || 'Failed to perform action',
        variant: 'destructive',
      });
    }
  };

  const openActionDialog = (tenant: Tenant, action: 'suspend' | 'readonly' | 'resume') => {
    setSelectedTenant(tenant);
    setActionDialog({ open: true, action, reason: '' });
  };

  const filteredTenants = tenants.filter((tenant) =>
    tenant.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { color: string; icon: any }> = {
      active: { color: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle },
      trial: { color: 'bg-blue-100 text-blue-700 border-blue-200', icon: AlertCircle },
      suspended: { color: 'bg-red-100 text-red-700 border-red-200', icon: AlertCircle },
      readonly: { color: 'bg-yellow-100 text-yellow-700 border-yellow-200', icon: Pause },
    };

    const variant = variants[status] || variants.active;
    const Icon = variant.icon;

    return (
      <Badge variant="outline" className={`${variant.color} flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {status.toUpperCase()}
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
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Tenant Directory</h1>
        <p className="text-gray-600 mt-1">View and manage tenant accounts</p>
      </div>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search tenants..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Link to="/tenants/new">
          <Button>Create Tenant</Button>
        </Link>
      </div>

      {/* Tenants Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            All Tenants ({filteredTenants.length})
          </CardTitle>
          <CardDescription>Platform tenant registry</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tenant</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>License</TableHead>
                <TableHead>Region</TableHead>
                <TableHead>Users</TableHead>
                <TableHead>SSO</TableHead>
                <TableHead>Last Activity</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTenants.map((tenant) => (
                <TableRow key={tenant.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium text-gray-900">{tenant.name}</p>
                      <p className="text-sm text-gray-500">{tenant.id}</p>
                    </div>
                  </TableCell>
                  <TableCell>{getStatusBadge(tenant.status)}</TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Badge variant="outline">{tenant.license_tier}</Badge>
                      {typeof tenant.seats_total === 'number' && tenant.seats_total > 0 && (
                        <span className={`text-xs ${tenant.over_seat_limit ? 'text-red-600' : 'text-gray-600'}`}>
                          Seats: {tenant.seats_used || 0}/{tenant.seats_total}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Globe className="h-4 w-4 text-gray-400" />
                      <span className="text-sm">{tenant.region}</span>
                    </div>
                  </TableCell>
                  <TableCell>{tenant.user_count}</TableCell>
                  <TableCell>
                    {tenant.sso_enabled ? (
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                        <Shield className="h-3 w-3 mr-1" />
                        Enabled
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">
                        Disabled
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-gray-600">
                    {new Date(tenant.last_activity).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Link to={`/tenants/${tenant.id}`}>
                        <Button size="sm" variant="outline">Details</Button>
                      </Link>
                      {tenant.status === 'active' && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openActionDialog(tenant, 'readonly')}
                          >
                            <Pause className="h-4 w-4 mr-1" />
                            Read-Only
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => openActionDialog(tenant, 'suspend')}
                          >
                            <AlertCircle className="h-4 w-4 mr-1" />
                            Suspend
                          </Button>
                        </>
                      )}
                      {(tenant.status === 'suspended' || tenant.status === 'readonly') && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-green-600 hover:text-green-700"
                          onClick={() => openActionDialog(tenant, 'resume')}
                        >
                          <Play className="h-4 w-4 mr-1" />
                          Resume
                        </Button>
                      )}
                      <Button size="sm" variant="ghost">
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Action Dialog */}
      <Dialog open={actionDialog.open} onOpenChange={(open) => setActionDialog({ ...actionDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog.action === 'suspend' && 'Suspend Tenant'}
              {actionDialog.action === 'readonly' && 'Set Read-Only Mode'}
              {actionDialog.action === 'resume' && 'Resume Tenant'}
            </DialogTitle>
            <DialogDescription>
              This action will be logged immutably. Provide a reason for audit purposes.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Tenant</Label>
              <p className="text-sm font-medium mt-1">{selectedTenant?.name}</p>
            </div>
            <div>
              <Label htmlFor="reason">Reason (Required)</Label>
              <Textarea
                id="reason"
                placeholder="Enter reason for this action..."
                value={actionDialog.reason}
                onChange={(e) => setActionDialog({ ...actionDialog, reason: e.target.value })}
                rows={4}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setActionDialog({ open: false, action: null, reason: '' })}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAction}
              disabled={!actionDialog.reason.trim()}
              className="bg-red-600 hover:bg-red-700"
            >
              Confirm Action
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
