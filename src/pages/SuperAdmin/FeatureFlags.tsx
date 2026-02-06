/**
 * FEATURE FLAGS
 * =============
 * Manage platform feature flags
 * 
 * Features:
 * - Global enable/disable
 * - Plan-based gating
 * - Emergency kill switches
 * 
 * Flags must:
 * - Affect runtime via Decision API
 * - Be auditable
 * - Have rollback capability
 */

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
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
  Flag, 
  CheckCircle,
  XCircle,
  AlertTriangle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { API_CONFIG } from '@/lib/api';

interface FeatureFlag {
  id: string;
  flag_key: string;
  flag_name: string;
  description: string;
  is_enabled: boolean;
  scope: 'global' | 'tenant' | 'plan';
  plan_restrictions?: string[];
  tenant_whitelist?: string[];
  tenant_blacklist?: string[];
  rollout_percentage: number;
  updated_at: string;
  updated_by: string;
}

export default function FeatureFlags() {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggleDialog, setToggleDialog] = useState<{
    open: boolean;
    flag: FeatureFlag | null;
    action: 'enable' | 'disable' | null;
    reason: string;
    scope?: 'global' | 'tenant' | 'plan';
    rollout_percentage?: number;
    plan_restrictions?: string;
    tenant_whitelist?: string;
    tenant_blacklist?: string;
  }>({ open: false, flag: null, action: null, reason: '' });
  const { toast } = useToast();

  useEffect(() => {
    fetchFlags();
  }, []);

  const fetchFlags = async () => {
    try {
      const token = localStorage.getItem('platformToken');
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/control-plane/superadmin/feature-flags`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch feature flags');
      }

      const data = await response.json();
      setFlags(data.data);
    } catch (error) {
      console.error('Failed to fetch feature flags:', error);
      toast({
        title: 'Error',
        description: 'Failed to load feature flags',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async () => {
    if (!toggleDialog.flag || !toggleDialog.action || !toggleDialog.reason.trim()) {
      toast({
        title: 'Error',
        description: 'Reason is required for all flag changes',
        variant: 'destructive',
      });
      return;
    }

    try {
      const token = localStorage.getItem('platformToken');
      const body: any = {
        is_enabled: toggleDialog.action === 'enable',
        reason: toggleDialog.reason,
      };

      if (toggleDialog.scope) body.scope = toggleDialog.scope;
      if (toggleDialog.rollout_percentage !== undefined) body.rollout_percentage = toggleDialog.rollout_percentage;
      if (toggleDialog.plan_restrictions !== undefined) {
        body.plan_restrictions = toggleDialog.plan_restrictions
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      if (toggleDialog.tenant_whitelist !== undefined) {
        body.tenant_whitelist = toggleDialog.tenant_whitelist
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      if (toggleDialog.tenant_blacklist !== undefined) {
        body.tenant_blacklist = toggleDialog.tenant_blacklist
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      const response = await fetch(
        `${API_CONFIG.BASE_URL}/api/control-plane/superadmin/feature-flags/${toggleDialog.flag.id}/toggle`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to toggle feature flag');
      }

      toast({
        title: 'Success',
        description: `Feature flag ${toggleDialog.action}d successfully`,
      });

      setToggleDialog({ open: false, flag: null, action: null, reason: '' });
      fetchFlags();
    } catch (error) {
      console.error('Failed to toggle feature flag:', error);
      toast({
        title: 'Error',
        description: 'Failed to toggle feature flag',
        variant: 'destructive',
      });
    }
  };

  const openToggleDialog = (flag: FeatureFlag, action: 'enable' | 'disable') => {
    setToggleDialog({
      open: true,
      flag,
      action,
      reason: '',
      scope: flag.scope,
      rollout_percentage: flag.rollout_percentage,
      plan_restrictions: (flag.plan_restrictions || []).join(', '),
      tenant_whitelist: (flag.tenant_whitelist || []).join(', '),
      tenant_blacklist: (flag.tenant_blacklist || []).join(', '),
    });
  };

  const getScopeBadge = (scope: string) => {
    const colors: Record<string, string> = {
      global: 'bg-purple-100 text-purple-700 border-purple-200',
      tenant: 'bg-blue-100 text-blue-700 border-blue-200',
      plan: 'bg-green-100 text-green-700 border-green-200',
    };

    return (
      <Badge variant="outline" className={colors[scope] || colors.global}>
        {scope.toUpperCase()}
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
        <h1 className="text-3xl font-bold text-gray-900">Feature Flags</h1>
        <p className="text-gray-600 mt-1">Manage platform feature toggles</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Flags</p>
                <p className="text-3xl font-bold text-gray-900">{flags.length}</p>
              </div>
              <Flag className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Enabled</p>
                <p className="text-3xl font-bold text-green-600">
                  {flags.filter((f) => f.is_enabled).length}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Disabled</p>
                <p className="text-3xl font-bold text-red-600">
                  {flags.filter((f) => !f.is_enabled).length}
                </p>
              </div>
              <XCircle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Feature Flags Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Flag className="h-5 w-5" />
            Platform Feature Flags ({flags.length})
          </CardTitle>
          <CardDescription>Control feature availability across the platform</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Feature</TableHead>
                <TableHead>Key</TableHead>
                <TableHead>Scope</TableHead>
                <TableHead>Rollout</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Updated</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {flags.map((flag) => (
                <TableRow key={flag.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium text-gray-900">{flag.flag_name}</p>
                      <p className="text-sm text-gray-500">{flag.description}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <code className="text-xs bg-gray-100 px-2 py-1 rounded">{flag.flag_key}</code>
                  </TableCell>
                  <TableCell>{getScopeBadge(flag.scope)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${flag.rollout_percentage}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-600">{flag.rollout_percentage}%</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {flag.is_enabled ? (
                      <Badge variant="outline" className="bg-green-100 text-green-700 border-green-200">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Enabled
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-red-100 text-red-700 border-red-200">
                        <XCircle className="h-3 w-3 mr-1" />
                        Disabled
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-gray-600">
                    <div>
                      <p>{new Date(flag.updated_at).toLocaleDateString()}</p>
                      <p className="text-xs text-gray-500">by {flag.updated_by}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {flag.is_enabled ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 hover:text-red-700"
                          onClick={() => openToggleDialog(flag, 'disable')}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Disable
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-green-600 hover:text-green-700"
                          onClick={() => openToggleDialog(flag, 'enable')}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Enable
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Toggle Dialog */}
      <Dialog open={toggleDialog.open} onOpenChange={(open) => setToggleDialog({ ...toggleDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {toggleDialog.action === 'enable' ? 'Enable' : 'Disable'} Feature Flag
            </DialogTitle>
            <DialogDescription>
              This action will be logged immutably. Provide a reason for audit purposes.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <p className="font-medium text-yellow-900">Warning</p>
                  <p className="text-sm text-yellow-700 mt-1">
                    {toggleDialog.action === 'enable'
                      ? 'Enabling this flag will make the feature available according to rollout settings.'
                      : 'Disabling this flag will immediately hide the feature from all users.'}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <Label>Feature</Label>
              <p className="text-sm font-medium mt-1">{toggleDialog.flag?.flag_name}</p>
              <p className="text-xs text-gray-500">{toggleDialog.flag?.flag_key}</p>
            </div>

            <div>
              <Label htmlFor="reason">Reason (Required)</Label>
              <Textarea
                id="reason"
                placeholder="Enter reason for this change..."
                value={toggleDialog.reason}
                onChange={(e) => setToggleDialog({ ...toggleDialog, reason: e.target.value })}
                rows={4}
                className="mt-1"
              />
            </div>

            <div className="space-y-2">
              <Label>Scope</Label>
              <div className="flex gap-2">
                {(['global','tenant','plan'] as const).map((s) => (
                  <Button
                    key={s}
                    type="button"
                    variant={toggleDialog.scope === s ? 'default' : 'outline'}
                    onClick={() => setToggleDialog({ ...toggleDialog, scope: s })}
                    className={toggleDialog.scope === s ? 'bg-red-600 hover:bg-red-700' : ''}
                  >
                    {s.toUpperCase()}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Rollout %</Label>
              <input
                type="range"
                min={0}
                max={100}
                value={toggleDialog.rollout_percentage ?? 0}
                onChange={(e) => setToggleDialog({ ...toggleDialog, rollout_percentage: Number(e.target.value) })}
                className="w-full"
              />
              <div className="text-xs text-gray-600">{toggleDialog.rollout_percentage ?? 0}%</div>
            </div>

            <div className="space-y-2">
              <Label>Plan restrictions (comma separated)</Label>
              <Textarea
                placeholder="e.g., enterprise, professional"
                value={toggleDialog.plan_restrictions ?? ''}
                onChange={(e) => setToggleDialog({ ...toggleDialog, plan_restrictions: e.target.value })}
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label>Tenant whitelist (comma separated tenantIds)</Label>
              <Textarea
                placeholder="e.g., default-tenant-001"
                value={toggleDialog.tenant_whitelist ?? ''}
                onChange={(e) => setToggleDialog({ ...toggleDialog, tenant_whitelist: e.target.value })}
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label>Tenant blacklist (comma separated tenantIds)</Label>
              <Textarea
                placeholder="e.g., tenant-to-exclude"
                value={toggleDialog.tenant_blacklist ?? ''}
                onChange={(e) => setToggleDialog({ ...toggleDialog, tenant_blacklist: e.target.value })}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setToggleDialog({ open: false, flag: null, action: null, reason: '' })}
            >
              Cancel
            </Button>
            <Button
              onClick={handleToggle}
              disabled={!toggleDialog.reason.trim()}
              className={toggleDialog.action === 'enable' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}
            >
              Confirm {toggleDialog.action === 'enable' ? 'Enable' : 'Disable'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
