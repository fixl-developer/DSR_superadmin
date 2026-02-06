/**
 * LICENSES
 * ========
 * Manage tenant license limits and entitlements (platform).
 */

import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { API_CONFIG } from '@/lib/api';
import { Pencil, RefreshCw, Search } from 'lucide-react';

interface LicenseRow {
  tenant_id: string;
  tenant_name: string;
  plan: string;
  seats_total: number;
  seats_used: number;
  entitlements: string[];
  valid_from: string | null;
  valid_to: string | null;
  updated_at: string;
}

export default function Licenses() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<LicenseRow[]>([]);
  const [query, setQuery] = useState('');

  const [edit, setEdit] = useState<{
    open: boolean;
    row: LicenseRow | null;
    seats_total: string;
    entitlements: string;
    valid_to: string;
    reason: string;
  }>({ open: false, row: null, seats_total: '0', entitlements: '', valid_to: '', reason: '' });

  const fetchLicenses = async () => {
    try {
      const token = localStorage.getItem('platformToken');
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/control-plane/superadmin/licenses`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error || 'Failed to fetch licenses');
      setRows(Array.isArray(body?.data) ? body.data : []);
    } catch (err: any) {
      console.error(err);
      toast({ title: 'Error', description: err?.message || 'Failed to load licenses', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLicenses();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      return (
        String(r.tenant_name || '').toLowerCase().includes(q) ||
        String(r.tenant_id || '').toLowerCase().includes(q) ||
        String(r.plan || '').toLowerCase().includes(q) ||
        (Array.isArray(r.entitlements) ? r.entitlements.join(',').toLowerCase().includes(q) : false)
      );
    });
  }, [rows, query]);

  const openEdit = (row: LicenseRow) => {
    setEdit({
      open: true,
      row,
      seats_total: String(row.seats_total ?? 0),
      entitlements: Array.isArray(row.entitlements) ? row.entitlements.join(', ') : '',
      valid_to: row.valid_to ? new Date(row.valid_to).toISOString().slice(0, 10) : '',
      reason: '',
    });
  };

  const save = async () => {
    if (!edit.row) return;
    const seatsTotal = Number(edit.seats_total);
    if (!Number.isFinite(seatsTotal) || seatsTotal < 0) {
      toast({ title: 'Invalid seats', description: 'seats_total must be a non-negative number', variant: 'destructive' });
      return;
    }
    if (!edit.reason.trim()) {
      toast({ title: 'Reason required', description: 'Provide a reason for audit purposes.', variant: 'destructive' });
      return;
    }

    const entitlements = edit.entitlements
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const token = localStorage.getItem('platformToken');
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/control-plane/superadmin/licenses/${encodeURIComponent(edit.row.tenant_id)}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seats_total: seatsTotal,
          entitlements,
          valid_to: edit.valid_to ? new Date(edit.valid_to).toISOString() : null,
          reason: edit.reason.trim(),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error || 'Update failed');

      toast({ title: 'Saved', description: body?.message || 'License updated' });
      setEdit({ open: false, row: null, seats_total: '0', entitlements: '', valid_to: '', reason: '' });
      fetchLicenses();
    } catch (err: any) {
      console.error(err);
      toast({ title: 'Error', description: err?.message || 'Failed to update license', variant: 'destructive' });
    }
  };

  const seatBadge = (r: LicenseRow) => {
    const total = Number(r.seats_total || 0);
    const used = Number(r.seats_used || 0);
    const over = total > 0 ? used > total : false;
    return (
      <Badge variant="outline" className={over ? 'bg-red-50 text-red-700 border-red-200' : ''}>
        {used}/{total || '∞'}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4" />
          <div className="h-64 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Licenses</h1>
          <p className="text-gray-600 mt-1">Manage seat limits and entitlements</p>
        </div>
        <Button variant="outline" onClick={fetchLicenses}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search..." value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tenant licenses ({filtered.length})</CardTitle>
          <CardDescription>Seat usage is updated by the background seat counter</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tenant</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Seats</TableHead>
                <TableHead>Valid To</TableHead>
                <TableHead>Entitlements</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r) => (
                <TableRow key={r.tenant_id}>
                  <TableCell>
                    <div>
                      <p className="font-medium text-gray-900">{r.tenant_name}</p>
                      <p className="text-sm text-gray-500">{r.tenant_id}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{r.plan || '-'}</Badge>
                  </TableCell>
                  <TableCell>{seatBadge(r)}</TableCell>
                  <TableCell className="text-sm text-gray-600">
                    {r.valid_to ? new Date(r.valid_to).toLocaleDateString() : '-'}
                  </TableCell>
                  <TableCell className="text-sm text-gray-700">
                    {Array.isArray(r.entitlements) && r.entitlements.length ? r.entitlements.join(', ') : '-'}
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => openEdit(r)}>
                      <Pencil className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!filtered.length && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-sm text-gray-500 py-8">
                    No licenses found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={edit.open} onOpenChange={(open) => setEdit({ ...edit, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit license</DialogTitle>
            <DialogDescription>Updates are audit logged. Reason required.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Tenant</Label>
              <p className="text-sm font-medium mt-1">{edit.row?.tenant_name}</p>
              <p className="text-xs text-gray-500">{edit.row?.tenant_id}</p>
            </div>
            <div className="space-y-2">
              <Label>Seats total</Label>
              <Input value={edit.seats_total} onChange={(e) => setEdit({ ...edit, seats_total: e.target.value })} inputMode="numeric" />
              <div className="text-xs text-gray-500">0 means unlimited (seat enforcement disabled)</div>
            </div>
            <div className="space-y-2">
              <Label>Valid To (optional)</Label>
              <Input type="date" value={edit.valid_to} onChange={(e) => setEdit({ ...edit, valid_to: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Entitlements (comma-separated)</Label>
              <Input value={edit.entitlements} onChange={(e) => setEdit({ ...edit, entitlements: e.target.value })} placeholder="ADVANCED_REPORTS, EXPORTS" />
            </div>
            <div className="space-y-2">
              <Label>Reason (required)</Label>
              <Textarea value={edit.reason} onChange={(e) => setEdit({ ...edit, reason: e.target.value })} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEdit({ open: false, row: null, seats_total: '0', entitlements: '', valid_to: '', reason: '' })}>
              Cancel
            </Button>
            <Button onClick={save} disabled={!edit.reason.trim()}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

