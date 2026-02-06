/**
 * SUPER ADMIN LOGIN
 * =================
 * Platform user authentication
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { API_CONFIG, TokenManager } from '@/lib/api';

export default function SuperAdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAutoFill = () => {
    setEmail('platform.admin@system.local');
    setPassword('PlatformAdmin@123');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.message || 'Login failed');
      }

      // Check if user is a platform user
      if (!data.data.user.is_platform_user) {
        throw new Error('Access denied. Platform credentials required.');
      }

      // Store platform token and user
      const accessToken = data.data.accessToken || data.data.token;
      const refreshToken = data.data.refreshToken;

      if (!accessToken) throw new Error('Login failed: missing access token');
      TokenManager.setAccessToken(accessToken);
      if (refreshToken) TokenManager.setRefreshToken(refreshToken);

      // Legacy compatibility for pages still reading platformToken directly
      localStorage.setItem('platformToken', accessToken);
      localStorage.setItem('platformUser', JSON.stringify({
        id: data.data.user.id,
        email: data.data.user.email,
        name: data.data.user.name,
        platform_role: data.data.user.role,
      }));

      // Navigate to dashboard
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-red-600 p-3 rounded-full">
              <Shield className="h-8 w-8 text-white" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold">Super Admin Console</CardTitle>
          <CardDescription>
            Platform-level access only. Enter your credentials to continue.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Quick Login Credentials */}
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-red-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-red-900 mb-2">Platform Credentials</p>
                  <div className="space-y-1 text-sm text-red-800">
                    <p><strong>Email:</strong> platform.admin@system.local</p>
                    <p><strong>Password:</strong> PlatformAdmin@123</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAutoFill}
                    className="mt-3 w-full bg-white hover:bg-red-50 border-red-300 text-red-700"
                  >
                    Click to Auto-Fill Credentials
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="platform.admin@system.local"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <Button
              type="submit"
              className="w-full bg-red-600 hover:bg-red-700"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>

            <div className="text-center text-sm text-gray-600 mt-4">
              <p>Platform credentials required</p>
              <p className="text-xs text-gray-500 mt-1">
                This is not the tenant login. Use platform admin credentials.
              </p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
