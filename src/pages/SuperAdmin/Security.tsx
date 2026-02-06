/**
 * SECURITY
 * ========
 * Platform user management (revoke sessions / disable / roles).
 */

import { useEffect, useMemo, useState } from 'react';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { API_CONFIG } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { RefreshCw, Shield, Ban, KeyRound, UserCog, Search } from 'lucide-react';

interface PlatformUserRow {
  id: string;
  email: string;
  name: string;
  roles: string[];
  status: string;
  mfa_verified: boolean;
  last_login: string | null;
  created_at: string;
}

export default function Security() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<PlatformUserRow[]>([]);
  const [query, setQuery] = useState('');

  const [revoke, setRevoke] = useState<{ open: boolean; user: PlatformUserRow | null; reason: string }>({
    open: false,
    user: null,
    reason: '',
  });

  const [disable, setDisable] = useState<{ open: boolean; user: PlatformUserRow | null; reason: string }>({
    open: false,
    user: null,
    reason: '',
  });

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('platformToken');
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/control-plane/superadmin/platform-users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error || 'Failed to load platform users');
      setRows(Array.isArray(body?.data) ? body.data : []);
    } catch (err: any) {
      console.error(err);
      toast({ title: 'Error', description: err?.message || 'Failed to load users', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((u) => {
      return (
        u.email.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        (Array.isArray(u.roles) ? u.roles.join(',').toLowerCase().includes(q) : false)
      );
    });
  }, [rows, query]);

  const revokeSessions = async () => {
    if (!revoke.user || !revoke.reason.trim()) return;
    try {
      const token = localStorage.getItem('platformToken');
      const res = await fetch(
        `${API_CONFIG.BASE_URL}/api/control-plane/superadmin/platform-users/${encodeURIComponent(revoke.user.id)}/revoke-sessions`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: revoke.reason.trim() }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error || 'Failed to revoke sessions');
      toast({ title: 'Sessions revoked', description: body?.message || 'Done' });
      setRevoke({ open: false, user: null, reason: '' });
    } catch (err: any) {
      console.error(err);
      toast({ title: 'Error', description: err?.message || 'Failed to revoke sessions', variant: 'destructive' });
    }
  };

  const disableUser = async () => {
    if (!disable.user || !disable.reason.trim()) return;
    try {
      const token = localStorage.getItem('platformToken');
      const res = await fetch(
        `${API_CONFIG.BASE_URL}/api/control-plane/superadmin/platform-users/${encodeURIComponent(disable.user.id)}`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'disabled', mfa_verified: disable.user.mfa_verified, roles: disable.user.roles }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error || 'Failed to disable user');

      // Also revoke sessions so active tokens are invalid immediately.
      await fetch(
        `${API_CONFIG.BASE_URL}/api/control-plane/superadmin/platform-users/${encodeURIComponent(disable.user.id)}/revoke-sessions`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: `Disable user: ${disable.reason.trim()}` }),
        }
      ).catch(() => {});

      toast({ title: 'User disabled', description: 'User disabled and sessions revoked.' });
      setDisable({ open: false, user: null, reason: '' });
      fetchUsers();
    } catch (err: any) {
      console.error(err);
      toast({ title: 'Error', description: err?.message || 'Failed to disable user', variant: 'destructive' });
    }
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
          <h1 className="text-3xl font-bold text-gray-900">Security</h1>
          <p className="text-gray-600 mt-1">Platform access management (aggregated-only)</p>
        </div>
        <Button variant="outline" onClick={fetchUsers}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search users..." value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Platform users ({filtered.length})
          </CardTitle>
          <CardDescription>Use revoke sessions to invalidate active tokens immediately.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>MFA</TableHead>
                <TableHead>Last Login</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium text-gray-900 flex items-center gap-2">
                        <UserCog className="h-4 w-4 text-gray-500" />
                        {u.name}
                      </div>
                      <div className="text-sm text-gray-600">{u.email}</div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-gray-700">
                    {(u.roles || []).length ? u.roles.join(', ') : '-'}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={u.status === 'active' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-50 text-gray-700 border-gray-200'}>
                      {String(u.status || '').toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={u.mfa_verified ? 'bg-green-50 text-green-700 border-green-200' : 'bg-yellow-50 text-yellow-700 border-yellow-200'}>
                      {u.mfa_verified ? 'Verified' : 'Not verified'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-gray-600">
                    {u.last_login ? new Date(u.last_login).toLocaleString() : '-'}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => setRevoke({ open: true, user: u, reason: '' })}>
                        <KeyRound className="h-4 w-4 mr-1" />
                        Revoke
                      </Button>
                      {u.status === 'active' && (
                        <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700" onClick={() => setDisable({ open: true, user: u, reason: '' })}>
                          <Ban className="h-4 w-4 mr-1" />
                          Disable
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!filtered.length && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-sm text-gray-500 py-8">
                    No platform users found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={revoke.open} onOpenChange={(open) => setRevoke({ ...revoke, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke sessions</DialogTitle>
            <DialogDescription>This will invalidate existing access/refresh tokens for the user.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>User</Label>
              <p className="text-sm font-medium mt-1">{revoke.user?.email}</p>
            </div>
            <div>
              <Label>Reason (required)</Label>
              <Textarea value={revoke.reason} onChange={(e) => setRevoke({ ...revoke, reason: e.target.value })} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevoke({ open: false, user: null, reason: '' })}>Cancel</Button>
            <Button onClick={revokeSessions} disabled={!revoke.reason.trim()}>Revoke</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={disable.open} onOpenChange={(open) => setDisable({ ...disable, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disable platform user</DialogTitle>
            <DialogDescription>User will be disabled and sessions revoked.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>User</Label>
              <p className="text-sm font-medium mt-1">{disable.user?.email}</p>
            </div>
            <div>
              <Label>Reason (required)</Label>
              <Textarea value={disable.reason} onChange={(e) => setDisable({ ...disable, reason: e.target.value })} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDisable({ open: false, user: null, reason: '' })}>Cancel</Button>
            <Button className="bg-red-600 hover:bg-red-700" onClick={disableUser} disabled={!disable.reason.trim()}>Disable</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

