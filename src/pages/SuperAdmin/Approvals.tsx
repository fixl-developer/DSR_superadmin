/**
 * APPROVALS
 * =========
 * Two-person rule queue for sensitive platform actions.
 */

import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CheckCircle, Clock, Search } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { API_CONFIG } from '@/lib/api';

interface Approval {
  id: string;
  request_type: string;
  status: string;
  tenant_id?: string | null;
  resource_type?: string;
  resource_id?: string | null;
  reason: string;
  ticket_id?: string;
  approvals_required: number;
  approvals: Array<{ approver_id: string; approver_email: string; approved_at: string; comment?: string }>;
  requested_by_id: string;
  requested_by_email: string;
  expires_at: string;
  created_at: string;
}

export default function Approvals() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Approval[]>([]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Approval | null>(null);
  const [approveDialog, setApproveDialog] = useState<{ open: boolean; comment: string }>({ open: false, comment: '' });

  const fetchApprovals = async () => {
    try {
      const token = localStorage.getItem('platformToken');
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/control-plane/superadmin/approvals?status=pending&limit=200`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to fetch approvals');
      setRows(data.data || []);
    } catch (err) {
      console.error('Failed to fetch approvals:', err);
      toast({ title: 'Error', description: 'Failed to load approvals', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      return (
        r.request_type.toLowerCase().includes(q) ||
        (r.tenant_id || '').toLowerCase().includes(q) ||
        (r.requested_by_email || '').toLowerCase().includes(q) ||
        (r.reason || '').toLowerCase().includes(q)
      );
    });
  }, [rows, query]);

  const openApprove = (row: Approval) => {
    setSelected(row);
    setApproveDialog({ open: true, comment: '' });
  };

  const approve = async () => {
    if (!selected) return;
    try {
      const token = localStorage.getItem('platformToken');
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/control-plane/superadmin/approvals/${selected.id}/approve`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ comment: approveDialog.comment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Approve failed');

      toast({
        title: 'Success',
        description: data?.message || 'Approval recorded',
      });

      setApproveDialog({ open: false, comment: '' });
      setSelected(null);
      fetchApprovals();
    } catch (err) {
      console.error('Approve failed:', err);
      toast({ title: 'Error', description: 'Failed to approve request', variant: 'destructive' });
    }
  };

  const statusBadge = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s === 'pending') return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200"><Clock className="h-3 w-3 mr-1" />PENDING</Badge>;
    if (s === 'approved') return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200"><CheckCircle className="h-3 w-3 mr-1" />APPROVED</Badge>;
    return <Badge variant="outline">{String(status).toUpperCase()}</Badge>;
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
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Approvals</h1>
        <p className="text-gray-600 mt-1">Two-person rule queue for sensitive platform actions</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search approvals..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button variant="outline" onClick={fetchApprovals}>Refresh</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pending approvals ({filtered.length})</CardTitle>
          <CardDescription>Approvals expire automatically</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tenant</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Approvals</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead>Requested By</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.request_type}</TableCell>
                  <TableCell>{statusBadge(r.status)}</TableCell>
                  <TableCell className="text-sm text-gray-600">{r.tenant_id || '-'}</TableCell>
                  <TableCell className="text-sm text-gray-700 max-w-md truncate" title={r.reason}>{r.reason}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{(r.approvals?.length || 0)}/{r.approvals_required}</Badge>
                  </TableCell>
                  <TableCell className="text-sm text-gray-600">{new Date(r.expires_at).toLocaleString()}</TableCell>
                  <TableCell className="text-sm text-gray-600">{r.requested_by_email}</TableCell>
                  <TableCell>
                    <Button size="sm" onClick={() => openApprove(r)}>Approve</Button>
                  </TableCell>
                </TableRow>
              ))}
              {!filtered.length && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-sm text-gray-500 py-8">
                    No pending approvals
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={approveDialog.open} onOpenChange={(open) => setApproveDialog({ ...approveDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve request</DialogTitle>
            <DialogDescription>This approval will be logged immutably.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Request</Label>
              <p className="text-sm font-medium mt-1">{selected?.request_type}</p>
              <p className="text-xs text-gray-500">{selected?.id}</p>
            </div>
            <div>
              <Label>Reason</Label>
              <p className="text-sm text-gray-700 mt-1">{selected?.reason}</p>
            </div>
            <div>
              <Label htmlFor="comment">Comment (Optional)</Label>
              <Textarea
                id="comment"
                placeholder="Add an approval comment..."
                value={approveDialog.comment}
                onChange={(e) => setApproveDialog({ ...approveDialog, comment: e.target.value })}
                rows={3}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveDialog({ open: false, comment: '' })}>
              Cancel
            </Button>
            <Button onClick={approve}>Approve</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

