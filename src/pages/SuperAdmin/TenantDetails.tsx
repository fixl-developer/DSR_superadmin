/**
 * TENANT DETAILS
 * ==============
 * Aggregated-only tenant view (no tenant content).
 */

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { API_CONFIG, TokenManager, apiClient, handleApiError } from '@/lib/api';
import { ArrowLeft, Download, Edit, Pause, Play, Shield, RefreshCw, KeyRound, UserCog } from 'lucide-react';

type TenantStatus = 'active' | 'trial' | 'suspended' | 'readonly';

interface TenantDetailsResponse {
  tenant: {
    id: string;
    name: string;
    slug: string;
    status: TenantStatus;
    plan: string;
    region: string;
    sso_enabled: boolean;
    seat_limit: number;
    created_at: string;
    updated_at: string;
    last_activity: string;
  };
  license: {
    seats_total: number;
    seats_used: number;
    entitlements: string[];
    valid_from: string | null;
    valid_to: string | null;
  };
  flags: { enabled: string[] };
  active_overrides: any[];
  recent_incidents: any[];
}

type TenantAdminUser = {
  id: string;
  name: string;
  email: string;
  department: string;
  departmentId?: string | null;
  isActive: boolean;
  lastLoginAt?: string | null;
  location?: string;
  phoneNumber?: string;
  createdAt?: string | null;
};

export default function TenantDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<TenantDetailsResponse | null>(null);
  const [adminsLoading, setAdminsLoading] = useState(false);
  const [tenantAdmins, setTenantAdmins] = useState<TenantAdminUser[]>([]);

  const [editAdminOpen, setEditAdminOpen] = useState(false);
  const [editAdminSaving, setEditAdminSaving] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState<TenantAdminUser | null>(null);
  const [editAdminForm, setEditAdminForm] = useState({
    name: '',
    email: '',
    department: 'General',
    isActive: true,
    location: '',
    phoneNumber: '',
    reason: '',
  });

  const [resetPwOpen, setResetPwOpen] = useState(false);
  const [resetPwSaving, setResetPwSaving] = useState(false);
  const [resetPwForm, setResetPwForm] = useState({ new_password: '', reason: '' });

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    plan: '',
    region: '',
    seat_limit: '',
    sso_enabled: false,
    reason: '',
  });

  const [actionDialog, setActionDialog] = useState<{ open: boolean; action: 'suspend' | 'readonly' | 'resume' | null; reason: '' }>({
    open: false,
    action: null,
    reason: '',
  });

  const fetchDetails = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const body = await apiClient.get<{ success: boolean; data?: TenantDetailsResponse; error?: string }>(
        `/control-plane/superadmin/tenants/${encodeURIComponent(id)}`
      );
      setData(body?.data || null);
    } catch (err: any) {
      console.error(err);
      toast({
        title: 'Error',
        description: handleApiError(err, false) || err?.message || 'Failed to load tenant',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchTenantAdmins = async () => {
    if (!id) return;
    setAdminsLoading(true);
    try {
      const body = await apiClient.get<{ success: boolean; data?: TenantAdminUser[]; error?: string }>(
        `/control-plane/superadmin/tenants/${encodeURIComponent(id)}/admin-users`
      );
      setTenantAdmins(Array.isArray(body?.data) ? body.data : []);
    } catch (err: any) {
      console.error(err);
      toast({
        title: 'Error',
        description: handleApiError(err, false) || err?.message || 'Failed to load tenant admins',
        variant: 'destructive',
      });
      setTenantAdmins([]);
    } finally {
      setAdminsLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
    fetchTenantAdmins();
  }, [id]);

  const openEdit = () => {
    if (!data) return;
    setEditForm({
      name: data.tenant.name,
      plan: data.tenant.plan,
      region: data.tenant.region,
      seat_limit: String(data.tenant.seat_limit || 0),
      sso_enabled: !!data.tenant.sso_enabled,
      reason: '',
    });
    setEditOpen(true);
  };

  const openEditAdmin = (admin: TenantAdminUser) => {
    setSelectedAdmin(admin);
    setEditAdminForm({
      name: admin.name || '',
      email: admin.email || '',
      department: admin.department || 'General',
      isActive: !!admin.isActive,
      location: admin.location || '',
      phoneNumber: admin.phoneNumber || '',
      reason: '',
    });
    setEditAdminOpen(true);
  };

  const saveAdmin = async () => {
    if (!id || !selectedAdmin) return;
    if (!editAdminForm.reason.trim()) {
      toast({ title: 'Reason required', description: 'Provide a reason for audit purposes.', variant: 'destructive' });
      return;
    }
    setEditAdminSaving(true);
    try {
      const body = await apiClient.patch<{ success: boolean; message?: string; error?: string }>(
        `/control-plane/superadmin/tenants/${encodeURIComponent(id)}/admin-users/${encodeURIComponent(selectedAdmin.id)}`,
        {
          name: editAdminForm.name,
          email: editAdminForm.email,
          department: editAdminForm.department,
          isActive: editAdminForm.isActive,
          location: editAdminForm.location,
          phoneNumber: editAdminForm.phoneNumber,
          reason: editAdminForm.reason,
        }
      );
      toast({ title: 'Saved', description: body?.message || 'Tenant admin updated' });
      setEditAdminOpen(false);
      setSelectedAdmin(null);
      fetchTenantAdmins();
    } catch (err: any) {
      console.error(err);
      toast({
        title: 'Error',
        description: handleApiError(err, false) || err?.message || 'Failed to update tenant admin',
        variant: 'destructive',
      });
    } finally {
      setEditAdminSaving(false);
    }
  };

  const openResetPassword = (admin: TenantAdminUser) => {
    setSelectedAdmin(admin);
    setResetPwForm({ new_password: '', reason: '' });
    setResetPwOpen(true);
  };

  const resetPassword = async () => {
    if (!id || !selectedAdmin) return;
    if (!resetPwForm.reason.trim()) {
      toast({ title: 'Reason required', description: 'Provide a reason for audit purposes.', variant: 'destructive' });
      return;
    }
    if (!resetPwForm.new_password || resetPwForm.new_password.length < 8) {
      toast({ title: 'Invalid password', description: 'Password must be at least 8 characters.', variant: 'destructive' });
      return;
    }
    setResetPwSaving(true);
    try {
      const body = await apiClient.post<{ success: boolean; message?: string; error?: string }>(
        `/control-plane/superadmin/tenants/${encodeURIComponent(id)}/admin-users/${encodeURIComponent(selectedAdmin.id)}/reset-password`,
        { new_password: resetPwForm.new_password, reason: resetPwForm.reason }
      );
      toast({ title: 'Success', description: body?.message || 'Password updated' });
      setResetPwOpen(false);
      setSelectedAdmin(null);
    } catch (err: any) {
      console.error(err);
      toast({
        title: 'Error',
        description: handleApiError(err, false) || err?.message || 'Failed to reset password',
        variant: 'destructive',
      });
    } finally {
      setResetPwSaving(false);
    }
  };

  const saveEdit = async () => {
    if (!id) return;
    if (!editForm.reason.trim()) {
      toast({ title: 'Reason required', description: 'Provide a reason for audit purposes.', variant: 'destructive' });
      return;
    }
    const seatLimit = Number(editForm.seat_limit);
    if (!Number.isFinite(seatLimit) || seatLimit < 0) {
      toast({ title: 'Invalid seat limit', description: 'seat_limit must be a non-negative number.', variant: 'destructive' });
      return;
    }

    try {
      const body = await apiClient.patch<{ success: boolean; message?: string; error?: string }>(
        `/control-plane/superadmin/tenants/${encodeURIComponent(id)}`,
        {
          name: editForm.name,
          plan: editForm.plan,
          region: editForm.region,
          seat_limit: seatLimit,
          sso_enabled: editForm.sso_enabled,
          reason: editForm.reason,
        }
      );
      toast({ title: 'Saved', description: body?.message || 'Tenant updated' });
      setEditOpen(false);
      fetchDetails();
    } catch (err: any) {
      console.error(err);
      toast({
        title: 'Error',
        description: handleApiError(err, false) || err?.message || 'Failed to update tenant',
        variant: 'destructive',
      });
    }
  };

  const openStatusAction = (action: 'suspend' | 'readonly' | 'resume') => {
    setActionDialog({ open: true, action, reason: '' });
  };

  const runStatusAction = async () => {
    if (!id || !actionDialog.action || !actionDialog.reason.trim()) return;
    try {
      const body = await apiClient.post<{ success: boolean; message?: string; error?: string }>(
        `/control-plane/superadmin/tenants/${encodeURIComponent(id)}/${actionDialog.action}`,
        { reason: actionDialog.reason }
      );
      toast({ title: 'Success', description: body?.message || 'Action completed' });
      setActionDialog({ open: false, action: null, reason: '' });
      fetchDetails();
    } catch (err: any) {
      console.error(err);
      toast({
        title: 'Error',
        description: handleApiError(err, false) || err?.message || 'Failed to perform action',
        variant: 'destructive',
      });
    }
  };

  const downloadExport = async () => {
    if (!id) return;
    try {
      const res = await fetch(
        `${API_CONFIG.BASE_URL}/api/control-plane/superadmin/tenants/${encodeURIComponent(id)}/export`,
        {
          headers: {
            Authorization: `Bearer ${
              TokenManager.getAccessToken() || localStorage.getItem('platformToken') || ''
            }`,
          },
        }
      );
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tenant-config-${id}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error(err);
      toast({
        title: 'Error',
        description: handleApiError(err, false) || err?.message || 'Export failed',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-64 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6">
        <Button variant="outline" onClick={() => navigate('/tenants')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
      </div>
    );
  }

  const seatsTotal = data.license?.seats_total || 0;
  const seatsUsed = data.license?.seats_used || 0;
  const over = seatsTotal > 0 ? seatsUsed > seatsTotal : false;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <Link to="/tenants" className="text-gray-600 hover:text-gray-900">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">{data.tenant.name}</h1>
            <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
              <Shield className="h-3 w-3 mr-1" />
              {data.tenant.status.toUpperCase()}
            </Badge>
          </div>
          <div className="mt-1 text-sm text-gray-600 space-y-1">
            <div>
              <span className="text-gray-500">Tenant ID:</span>{' '}
              <span className="font-mono">{data.tenant.id}</span>
            </div>
            <div>
              <span className="text-gray-500">Slug:</span>{' '}
              <span className="font-mono">{data.tenant.slug}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchDetails}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" onClick={downloadExport}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button onClick={openEdit}>
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Plan</CardTitle>
            <CardDescription>License tier</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-semibold">{data.tenant.plan}</div>
            <div className="text-sm text-gray-600">Region: {data.tenant.region}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Seats</CardTitle>
            <CardDescription>Active seat-counted users</CardDescription>
          </CardHeader>
          <CardContent>
            <div className={`text-lg font-semibold ${over ? 'text-red-600' : ''}`}>
              {seatsUsed}/{seatsTotal || '∞'}
            </div>
            <div className="text-sm text-gray-600">Seat limit: {data.tenant.seat_limit || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>SSO</CardTitle>
            <CardDescription>Tenant auth posture</CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant="outline" className={data.tenant.sso_enabled ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-50 text-gray-700 border-gray-200'}>
              {data.tenant.sso_enabled ? 'Enabled' : 'Disabled'}
            </Badge>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Controls</CardTitle>
          <CardDescription>Tenant status controls (audit logged)</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {data.tenant.status === 'active' && (
            <>
              <Button variant="outline" onClick={() => openStatusAction('readonly')}>
                <Pause className="h-4 w-4 mr-2" />
                Set read-only
              </Button>
              <Button variant="outline" className="text-red-600 hover:text-red-700" onClick={() => openStatusAction('suspend')}>
                <Pause className="h-4 w-4 mr-2" />
                Suspend
              </Button>
            </>
          )}
          {(data.tenant.status === 'readonly' || data.tenant.status === 'suspended') && (
            <Button variant="outline" className="text-green-600 hover:text-green-700" onClick={() => openStatusAction('resume')}>
              <Play className="h-4 w-4 mr-2" />
              Resume
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCog className="h-5 w-5" />
            Tenant admins
          </CardTitle>
          <CardDescription>Manage tenant admin profiles (audit logged). Password resets require elevated platform permissions.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">{adminsLoading ? 'Loading…' : `${tenantAdmins.length} admin(s)`}</div>
            <Button variant="outline" size="sm" onClick={fetchTenantAdmins} disabled={adminsLoading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${adminsLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {tenantAdmins.length === 0 && !adminsLoading ? (
            <div className="text-sm text-gray-600">No tenant admin users found.</div>
          ) : (
            <div className="space-y-2">
              {tenantAdmins.map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-lg border bg-white p-3">
                  <div>
                    <div className="font-medium text-gray-900">{a.name}</div>
                    <div className="text-sm text-gray-600">{a.email}</div>
                    <div className="text-xs text-gray-500">
                      Dept: {a.department || 'General'} · Status: {a.isActive ? 'Active' : 'Disabled'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEditAdmin(a)}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => openResetPassword(a)}>
                      <KeyRound className="h-4 w-4 mr-2" />
                      Reset password
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Enabled feature flags</CardTitle>
          <CardDescription>Effective flags for this tenant</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {(data.flags?.enabled || []).length ? (
            data.flags.enabled.map((f) => (
              <Badge key={f} variant="outline">{f}</Badge>
            ))
          ) : (
            <div className="text-sm text-gray-600">No flags enabled</div>
          )}
        </CardContent>
      </Card>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit tenant</DialogTitle>
            <DialogDescription>Updates are audit logged. Provide a reason.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Plan</Label>
                <Input value={editForm.plan} onChange={(e) => setEditForm({ ...editForm, plan: e.target.value })} placeholder="free/pro/enterprise" />
              </div>
              <div className="space-y-2">
                <Label>Region</Label>
                <Input value={editForm.region} onChange={(e) => setEditForm({ ...editForm, region: e.target.value })} placeholder="us/eu" />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Seat limit</Label>
                <Input value={editForm.seat_limit} onChange={(e) => setEditForm({ ...editForm, seat_limit: e.target.value })} inputMode="numeric" />
              </div>
              <div className="space-y-2">
                <Label>SSO enabled</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editForm.sso_enabled}
                    onChange={(e) => setEditForm({ ...editForm, sso_enabled: e.target.checked })}
                  />
                  <span className="text-sm text-gray-700">{editForm.sso_enabled ? 'Enabled' : 'Disabled'}</span>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Reason (required)</Label>
              <Textarea value={editForm.reason} onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={saveEdit} disabled={!editForm.reason.trim()}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editAdminOpen} onOpenChange={setEditAdminOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit tenant admin</DialogTitle>
            <DialogDescription>Updates are audit logged. Provide a reason.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={editAdminForm.name} onChange={(e) => setEditAdminForm({ ...editAdminForm, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={editAdminForm.email} onChange={(e) => setEditAdminForm({ ...editAdminForm, email: e.target.value })} />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Department</Label>
                <Input value={editAdminForm.department} onChange={(e) => setEditAdminForm({ ...editAdminForm, department: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editAdminForm.isActive}
                    onChange={(e) => setEditAdminForm({ ...editAdminForm, isActive: e.target.checked })}
                  />
                  <span className="text-sm text-gray-700">{editAdminForm.isActive ? 'Active' : 'Disabled'}</span>
                </div>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Location</Label>
                <Input value={editAdminForm.location} onChange={(e) => setEditAdminForm({ ...editAdminForm, location: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input value={editAdminForm.phoneNumber} onChange={(e) => setEditAdminForm({ ...editAdminForm, phoneNumber: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Reason (required)</Label>
              <Textarea value={editAdminForm.reason} onChange={(e) => setEditAdminForm({ ...editAdminForm, reason: e.target.value })} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditAdminOpen(false)}>Cancel</Button>
            <Button onClick={saveAdmin} disabled={editAdminSaving || !editAdminForm.reason.trim()}>
              {editAdminSaving ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={resetPwOpen} onOpenChange={setResetPwOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset admin password</DialogTitle>
            <DialogDescription>This action is audit logged. Provide a reason.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-sm text-gray-700">
              Target: <span className="font-medium">{selectedAdmin?.email}</span>
            </div>
            <div className="space-y-2">
              <Label>New password</Label>
              <Input
                type="password"
                value={resetPwForm.new_password}
                onChange={(e) => setResetPwForm({ ...resetPwForm, new_password: e.target.value })}
                placeholder="At least 8 characters"
              />
            </div>
            <div className="space-y-2">
              <Label>Reason (required)</Label>
              <Textarea value={resetPwForm.reason} onChange={(e) => setResetPwForm({ ...resetPwForm, reason: e.target.value })} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetPwOpen(false)}>Cancel</Button>
            <Button onClick={resetPassword} disabled={resetPwSaving || !resetPwForm.reason.trim() || resetPwForm.new_password.length < 8}>
              {resetPwSaving ? 'Updating…' : 'Update password'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={actionDialog.open} onOpenChange={(open) => setActionDialog({ ...actionDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm action</DialogTitle>
            <DialogDescription>This action will be logged immutably. Provide a reason.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="text-sm">
              Action: <span className="font-medium">{actionDialog.action}</span>
            </div>
            <div className="space-y-2">
              <Label>Reason</Label>
              <Textarea value={actionDialog.reason} onChange={(e) => setActionDialog({ ...actionDialog, reason: e.target.value })} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog({ open: false, action: null, reason: '' })}>Cancel</Button>
            <Button onClick={runStatusAction} disabled={!actionDialog.reason.trim()} className="bg-red-600 hover:bg-red-700">
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
