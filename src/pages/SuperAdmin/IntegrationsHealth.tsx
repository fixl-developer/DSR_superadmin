/**
 * INTEGRATIONS HEALTH
 * ===================
 * Aggregated platform integration status:
 * - DB connectivity
 * - Cloudinary configuration
 * - Worker heartbeats
 */

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { API_CONFIG } from '@/lib/api';
import { RefreshCw, Database, Cloud, Activity } from 'lucide-react';

type DbHealth = { ok: boolean; state: number };
type Worker = { worker_key: string; last_run_at: string | null; last_ok: boolean; last_error: string; updated_at: string; last_meta: any };

export default function IntegrationsHealth() {
  const [loading, setLoading] = useState(true);
  const [db, setDb] = useState<DbHealth | null>(null);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(false);
  const [workers, setWorkers] = useState<Worker[]>([]);

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('platformToken');
      const res = await fetch(`${API_CONFIG.BASE_URL}/api/control-plane/superadmin/integrations/health`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error || 'Failed to load health');
      setDb(body?.data?.database || null);
      setCloudinaryConfigured(!!body?.data?.cloudinary?.configured);
      setWorkers(Array.isArray(body?.data?.workers) ? body.data.workers : []);
    } catch (err) {
      console.error('Failed to load integrations health:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const dbStateLabel = (state: number) => {
    // 0=disconnected,1=connected,2=connecting,3=disconnecting
    if (state === 1) return 'CONNECTED';
    if (state === 2) return 'CONNECTING';
    if (state === 3) return 'DISCONNECTING';
    return 'DISCONNECTED';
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
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Integrations Health</h1>
          <p className="text-gray-600 mt-1">Platform connectivity and worker status</p>
        </div>
        <Button variant="outline" onClick={fetchHealth}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-blue-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Database</CardTitle>
              <Database className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={db?.ok ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}>
                {db?.ok ? 'OK' : 'DOWN'}
              </Badge>
              <span className="text-sm text-gray-600">{db ? dbStateLabel(db.state) : 'UNKNOWN'}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-sky-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Cloudinary</CardTitle>
              <Cloud className="h-5 w-5 text-sky-600" />
            </div>
          </CardHeader>
          <CardContent>
            <Badge variant="outline" className={cloudinaryConfigured ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-50 text-gray-700 border-gray-200'}>
              {cloudinaryConfigured ? 'Configured' : 'Not configured'}
            </Badge>
          </CardContent>
        </Card>

        <Card className="border-purple-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-gray-600">Workers</CardTitle>
              <Activity className="h-5 w-5 text-purple-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{workers.length}</div>
            <p className="text-sm text-gray-600 mt-2">Heartbeats tracked</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Worker heartbeats</CardTitle>
          <CardDescription>Last run + status (updated every minute)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {workers.map((w) => (
              <div key={w.worker_key} className="flex items-center justify-between rounded-lg border p-3 bg-white">
                <div>
                  <div className="font-medium text-gray-900">{w.worker_key}</div>
                  <div className="text-sm text-gray-600">
                    Last run: {w.last_run_at ? new Date(w.last_run_at).toLocaleString() : 'never'}
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant="outline" className={w.last_ok ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}>
                    {w.last_ok ? 'OK' : 'ERROR'}
                  </Badge>
                  {!w.last_ok && w.last_error && (
                    <div className="text-xs text-red-600 mt-1 max-w-sm truncate" title={w.last_error}>
                      {w.last_error}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {!workers.length && <div className="text-sm text-gray-600">No heartbeats yet.</div>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

