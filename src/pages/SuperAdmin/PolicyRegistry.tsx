/**
 * POLICY REGISTRY
 * ===============
 * View and manage platform policies
 * 
 * Features:
 * - List policies
 * - View versions (diff)
 * - Activate version
 * - Deactivate version
 * 
 * 🚫 NO inline editing
 * 🚫 NO simulations (V1)
 */

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
  Shield, 
  CheckCircle, 
  Circle,
  Eye,
  Play,
  Pause,
  FileText
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { API_CONFIG } from '@/lib/api';

interface Policy {
  id: string;
  name: string;
  version: string;
  is_active: boolean;
  description: string;
  rules_count: number;
  created_at: string;
  activated_at?: string;
}

interface PolicyVersion {
  version: string;
  is_active: boolean;
  created_at: string;
  rules: any;
}

export default function PolicyRegistry() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null);
  const [policyVersions, setPolicyVersions] = useState<PolicyVersion[]>([]);
  const [viewDialog, setViewDialog] = useState(false);
  const [actionDialog, setActionDialog] = useState<{
    open: boolean;
    action: 'activate' | 'deactivate' | 'rollback' | null;
    version: string;
    reason: string;
  }>({ open: false, action: null, version: '', reason: '' });
  const { toast } = useToast();

  useEffect(() => {
    fetchPolicies();
  }, []);

  const fetchPolicies = async () => {
    try {
      const token = localStorage.getItem('platformToken');
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/control-plane/superadmin/policies`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch policies');
      }

      const data = await response.json();
      setPolicies(data.data);
    } catch (error) {
      console.error('Failed to fetch policies:', error);
      toast({
        title: 'Error',
        description: 'Failed to load policies',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchPolicyVersions = async (policyId: string) => {
    try {
      const token = localStorage.getItem('platformToken');
      const response = await fetch(
        `${API_CONFIG.BASE_URL}/api/control-plane/superadmin/policies/${policyId}/versions`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch policy versions');
      }

      const data = await response.json();
      setPolicyVersions(data.data);
      setViewDialog(true);
    } catch (error) {
      console.error('Failed to fetch policy versions:', error);
      toast({
        title: 'Error',
        description: 'Failed to load policy versions',
        variant: 'destructive',
      });
    }
  };

  const handleAction = async () => {
    if (!selectedPolicy || !actionDialog.action || !actionDialog.reason.trim()) {
      toast({
        title: 'Error',
        description: 'Reason is required for all actions',
        variant: 'destructive',
      });
      return;
    }

    try {
      const token = localStorage.getItem('platformToken');
      const isRollback = actionDialog.action === 'rollback';
      const response = await fetch(
        `${API_CONFIG.BASE_URL}/api/control-plane/superadmin/policies/${selectedPolicy.id}/${actionDialog.action}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(
            isRollback
              ? { reason: actionDialog.reason }
              : { version: actionDialog.version, reason: actionDialog.reason }
          ),
        }
      );

      if (!response.ok) {
        throw new Error('Action failed');
      }

      const body = await response.json().catch(() => ({}));
      const msg =
        body?.message ||
        (response.status === 202
          ? 'Approval requested'
          : actionDialog.action === 'rollback'
            ? 'Policy rolled back successfully'
            : `Policy ${actionDialog.action}d successfully`);

      toast({
        title: 'Success',
        description: msg,
      });

      setActionDialog({ open: false, action: null, version: '', reason: '' });
      setSelectedPolicy(null);
      setViewDialog(false);
      fetchPolicies();
    } catch (error) {
      console.error('Action failed:', error);
      toast({
        title: 'Error',
        description: 'Failed to perform action',
        variant: 'destructive',
      });
    }
  };

  const openActionDialog = (
    policy: Policy,
    action: 'activate' | 'deactivate' | 'rollback',
    version: string
  ) => {
    setSelectedPolicy(policy);
    setActionDialog({ open: true, action, version, reason: '' });
  };

  const computeRollbackTarget = (versions: PolicyVersion[]) => {
    const active = versions.find((v) => v.is_active);
    const activeNum = active ? Number(active.version) : NaN;
    if (!Number.isFinite(activeNum)) return null;

    const to = versions
      .map((v) => Number(v.version))
      .filter((n) => Number.isFinite(n) && n < activeNum)
      .sort((a, b) => b - a)[0];

    if (!Number.isFinite(to)) return null;
    return { from: String(activeNum), to: String(to) };
  };

  const rollbackTarget = viewDialog ? computeRollbackTarget(policyVersions) : null;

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
        <h1 className="text-3xl font-bold text-gray-900">Policy Registry</h1>
        <p className="text-gray-600 mt-1">Manage platform governance policies</p>
      </div>

      {/* Policies Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Platform Policies ({policies.length})
          </CardTitle>
          <CardDescription>Versioned governance rules</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Policy Name</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Rules</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Activated</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {policies.map((policy) => (
                <TableRow key={policy.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium text-gray-900">{policy.name}</p>
                      <p className="text-sm text-gray-500">{policy.description}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{policy.version}</Badge>
                  </TableCell>
                  <TableCell>
                    {policy.is_active ? (
                      <Badge variant="outline" className="bg-green-100 text-green-700 border-green-200">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-200">
                        <Circle className="h-3 w-3 mr-1" />
                        Inactive
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>{policy.rules_count} rules</TableCell>
                  <TableCell className="text-sm text-gray-600">
                    {new Date(policy.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-sm text-gray-600">
                    {policy.activated_at ? new Date(policy.activated_at).toLocaleDateString() : '-'}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedPolicy(policy);
                          fetchPolicyVersions(policy.id);
                        }}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      {!policy.is_active && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-green-600 hover:text-green-700"
                          onClick={() => openActionDialog(policy, 'activate', policy.version)}
                        >
                          <Play className="h-4 w-4 mr-1" />
                          Activate
                        </Button>
                      )}
                      {policy.is_active && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 hover:text-red-700"
                          onClick={() => openActionDialog(policy, 'deactivate', policy.version)}
                        >
                          <Pause className="h-4 w-4 mr-1" />
                          Deactivate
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

      {/* View Policy Versions Dialog */}
      <Dialog open={viewDialog} onOpenChange={setViewDialog}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Policy Versions: {selectedPolicy?.name}</DialogTitle>
            <DialogDescription>View all versions of this policy</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {policyVersions.map((version) => (
              <Card key={version.version} className={version.is_active ? 'border-green-200' : ''}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">Version {version.version}</CardTitle>
                      <CardDescription>
                        Created: {new Date(version.created_at).toLocaleString()}
                      </CardDescription>
                    </div>
                    {version.is_active && (
                      <Badge className="bg-green-100 text-green-700 border-green-200">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Active
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <pre className="text-xs overflow-x-auto">
                      {JSON.stringify(version.rules, null, 2)}
                    </pre>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <DialogFooter>
            {rollbackTarget && selectedPolicy && (
              <Button
                variant="outline"
                className="text-amber-700 hover:text-amber-800 border-amber-200 bg-amber-50 hover:bg-amber-100"
                onClick={() =>
                  openActionDialog(
                    selectedPolicy,
                    'rollback',
                    `${rollbackTarget.to} (from ${rollbackTarget.from})`
                  )
                }
              >
                <FileText className="h-4 w-4 mr-1" />
                Rollback to v{rollbackTarget.to}
              </Button>
            )}
            <Button variant="outline" onClick={() => setViewDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Action Dialog */}
      <Dialog open={actionDialog.open} onOpenChange={(open) => setActionDialog({ ...actionDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog.action === 'activate' && 'Activate Policy'}
              {actionDialog.action === 'deactivate' && 'Deactivate Policy'}
              {actionDialog.action === 'rollback' && 'Rollback Policy'}
            </DialogTitle>
            <DialogDescription>
              This action will be logged immutably. Provide a reason for audit purposes.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Policy</Label>
              <p className="text-sm font-medium mt-1">{selectedPolicy?.name}</p>
            </div>
            <div>
              <Label>Version</Label>
              <p className="text-sm font-medium mt-1">{actionDialog.version}</p>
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
              onClick={() => setActionDialog({ open: false, action: null, version: '', reason: '' })}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAction}
              disabled={!actionDialog.reason.trim()}
              className={
                actionDialog.action === 'deactivate'
                  ? 'bg-red-600 hover:bg-red-700'
                  : actionDialog.action === 'rollback'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-green-600 hover:bg-green-700'
              }
            >
              Confirm Action
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
