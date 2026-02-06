/**
 * OVERRIDE MANAGER (KILL SWITCHES)
 * =================================
 * Create and manage platform overrides
 * 
 * Supported Overrides:
 * - FREEZE_SCORING
 * - PAUSE_AUTOMATIONS
 * - DISABLE_NOTIFICATIONS
 * - FORCE_ALLOW
 * - FORCE_DENY
 * 
 * Rules:
 * - Time-bound (max 7 days)
 * - Reason + ticket ID required
 * - Auto-expiry enforced
 * - Visible global banner when active
 * - Cannot affect historical data
 */

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertTriangle, 
  Plus,
  Clock,
  Trash2,
  AlertCircle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { API_CONFIG } from '@/lib/api';

interface Override {
  id: string;
  override_type: string;
  tenant_id: string | null;
  tenant_name?: string;
  reason: string;
  ticket_id: string;
  created_by: string;
  expires_at: string;
  created_at: string;
}

const OVERRIDE_TYPES = [
  { value: 'FREEZE_SCORING', label: 'Freeze Scoring', description: 'Stop all score calculations' },
  { value: 'PAUSE_AUTOMATIONS', label: 'Pause Automations', description: 'Disable automated workflows' },
  { value: 'DISABLE_NOTIFICATIONS', label: 'Disable Notifications', description: 'Suppress all notifications' },
  { value: 'FORCE_ALLOW', label: 'Force Allow', description: 'Override to allow operations' },
  { value: 'FORCE_DENY', label: 'Force Deny', description: 'Override to deny operations' },
];

export default function OverrideManager() {
  const [overrides, setOverrides] = useState<Override[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialog, setCreateDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; override: Override | null }>({
    open: false,
    override: null,
  });
  const [formData, setFormData] = useState({
    override_type: '',
    tenant_id: '',
    reason: '',
    ticket_id: '',
    duration_hours: '24',
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchOverrides();
  }, []);

  const fetchOverrides = async () => {
    try {
      const token = localStorage.getItem('platformToken');
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/control-plane/superadmin/overrides`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch overrides');
      }

      const data = await response.json();
      setOverrides(data.data);
    } catch (error) {
      console.error('Failed to fetch overrides:', error);
      toast({
        title: 'Error',
        description: 'Failed to load overrides',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!formData.override_type || !formData.reason.trim() || !formData.ticket_id.trim()) {
      toast({
        title: 'Error',
        description: 'All fields are required',
        variant: 'destructive',
      });
      return;
    }

    const durationHours = parseInt(formData.duration_hours);
    if (durationHours < 1 || durationHours > 168) {
      toast({
        title: 'Error',
        description: 'Duration must be between 1 and 168 hours (7 days)',
        variant: 'destructive',
      });
      return;
    }

    try {
      const token = localStorage.getItem('platformToken');
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/control-plane/superadmin/overrides`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          override_type: formData.override_type,
          tenant_id: formData.tenant_id || null,
          reason: formData.reason,
          ticket_id: formData.ticket_id,
          duration_hours: durationHours,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create override');
      }

      const body = await response.json().catch(() => ({}));
      const msg = body?.message || (response.status === 202 ? 'Approval requested' : 'Override created successfully');

      toast({
        title: 'Success',
        description: msg,
      });

      setCreateDialog(false);
      setFormData({
        override_type: '',
        tenant_id: '',
        reason: '',
        ticket_id: '',
        duration_hours: '24',
      });
      fetchOverrides();
    } catch (error) {
      console.error('Failed to create override:', error);
      toast({
        title: 'Error',
        description: 'Failed to create override',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteDialog.override) return;

    try {
      const token = localStorage.getItem('platformToken');
      const response = await fetch(
        `${API_CONFIG.BASE_URL}/api/control-plane/superadmin/overrides/${deleteDialog.override.id}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to delete override');
      }

      toast({
        title: 'Success',
        description: 'Override removed successfully',
      });

      setDeleteDialog({ open: false, override: null });
      fetchOverrides();
    } catch (error) {
      console.error('Failed to delete override:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete override',
        variant: 'destructive',
      });
    }
  };

  const getTimeRemaining = (expiresAt: string) => {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diff = expires.getTime() - now.getTime();
    
    if (diff <= 0) return 'Expired';
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h`;
    }
    return `${hours}h ${minutes}m`;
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
          <h1 className="text-3xl font-bold text-gray-900">Override Manager</h1>
          <p className="text-gray-600 mt-1">Manage platform kill switches and overrides</p>
        </div>
        <Button onClick={() => setCreateDialog(true)} className="bg-red-600 hover:bg-red-700">
          <Plus className="h-4 w-4 mr-2" />
          Create Override
        </Button>
      </div>

      {/* Active Overrides Alert */}
      {overrides.length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <div>
                <p className="font-semibold text-red-900">
                  {overrides.length} Active Override{overrides.length !== 1 ? 's' : ''}
                </p>
                <p className="text-sm text-red-700">
                  Platform operations are currently being overridden
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Overrides Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Active Overrides ({overrides.length})
          </CardTitle>
          <CardDescription>Time-bound platform overrides</CardDescription>
        </CardHeader>
        <CardContent>
          {overrides.length === 0 ? (
            <div className="text-center py-12">
              <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No active overrides</p>
              <p className="text-sm text-gray-500 mt-1">Create an override to control platform behavior</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Override Type</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Ticket ID</TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead>Time Remaining</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overrides.map((override) => (
                  <TableRow key={override.id}>
                    <TableCell>
                      <Badge variant="outline" className="bg-red-100 text-red-700 border-red-200">
                        {override.override_type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {override.tenant_id ? (
                        <span className="text-sm">{override.tenant_name || override.tenant_id}</span>
                      ) : (
                        <Badge variant="outline" className="bg-purple-100 text-purple-700 border-purple-200">
                          Global
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="max-w-xs truncate">{override.reason}</TableCell>
                    <TableCell>
                      <code className="text-xs bg-gray-100 px-2 py-1 rounded">{override.ticket_id}</code>
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">{override.created_by}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <Clock className="h-4 w-4 text-gray-400" />
                        <span>{getTimeRemaining(override.expires_at)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 hover:text-red-700"
                        onClick={() => setDeleteDialog({ open: true, override })}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Override Dialog */}
      <Dialog open={createDialog} onOpenChange={setCreateDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Platform Override</DialogTitle>
            <DialogDescription>
              Create a time-bound override to control platform behavior. All overrides are logged immutably.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="override_type">Override Type</Label>
              <Select
                value={formData.override_type}
                onValueChange={(value) => setFormData({ ...formData, override_type: value })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select override type" />
                </SelectTrigger>
                <SelectContent>
                  {OVERRIDE_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      <div>
                        <p className="font-medium">{type.label}</p>
                        <p className="text-xs text-gray-500">{type.description}</p>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="tenant_id">Tenant ID (Optional - leave empty for global)</Label>
              <Input
                id="tenant_id"
                placeholder="Leave empty for global override"
                value={formData.tenant_id}
                onChange={(e) => setFormData({ ...formData, tenant_id: e.target.value })}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="ticket_id">Ticket ID (Required)</Label>
              <Input
                id="ticket_id"
                placeholder="e.g., INC-12345"
                value={formData.ticket_id}
                onChange={(e) => setFormData({ ...formData, ticket_id: e.target.value })}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="duration_hours">Duration (Hours, max 168)</Label>
              <Input
                id="duration_hours"
                type="number"
                min="1"
                max="168"
                value={formData.duration_hours}
                onChange={(e) => setFormData({ ...formData, duration_hours: e.target.value })}
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">Maximum 7 days (168 hours)</p>
            </div>

            <div>
              <Label htmlFor="reason">Reason (Required)</Label>
              <Textarea
                id="reason"
                placeholder="Explain why this override is needed..."
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                rows={4}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={!formData.override_type || !formData.reason.trim() || !formData.ticket_id.trim()}
              className="bg-red-600 hover:bg-red-700"
            >
              Create Override
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Override</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove this override? This action will be logged.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <p className="text-sm">
              <strong>Type:</strong> {deleteDialog.override?.override_type}
            </p>
            <p className="text-sm">
              <strong>Reason:</strong> {deleteDialog.override?.reason}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog({ open: false, override: null })}>
              Cancel
            </Button>
            <Button onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
              Remove Override
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
