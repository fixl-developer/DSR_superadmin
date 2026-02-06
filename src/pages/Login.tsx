import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Loader2, Eye, EyeOff, Wifi, WifiOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { checkApiHealth, API_CONFIG } from '@/lib/api';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [apiConnected, setApiConnected] = useState<boolean | null>(null);
  const { login } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Check API connection on mount
  useEffect(() => {
    const checkConnection = async () => {
      const connected = await checkApiHealth();
      setApiConnected(connected);
    };
    checkConnection();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await login(email, password);
      toast({
        title: 'Welcome back!',
        description: 'You have successfully logged in.',
      });
      navigate('/dashboard');
    } catch (error) {
      toast({
        title: 'Login failed',
        description: 'Please check your credentials and try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="absolute inset-0 bg-gradient-to-br from-accent/5 via-transparent to-primary/5" />

      <div className="w-full max-w-md relative animate-slide-up">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary">
              <FileText className="h-6 w-6 text-primary-foreground" />
            </div>
            <span className="text-2xl font-bold">ReportHub</span>
          </div>
        </div>

        <Card className="border-border/50 shadow-xl">
          <CardHeader className="space-y-1 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <CardTitle className="text-2xl font-bold">Welcome back</CardTitle>
              {apiConnected !== null && (
                <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${apiConnected
                    ? 'bg-green-500/10 text-green-600 dark:text-green-400'
                    : 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400'
                  }`}>
                  {apiConnected ? (
                    <>
                      <Wifi className="h-3 w-3" />
                      <span>API Connected</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-3 w-3" />
                      <span>API Offline</span>
                    </>
                  )}
                </div>
              )}
            </div>
            <CardDescription>
              Enter your credentials to access your account
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="john.doe@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
              </div>
              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" className="rounded border-border" />
                  <span className="text-muted-foreground">Remember me</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-accent hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  'Sign in'
                )}
              </Button>
              <p className="text-sm text-center text-muted-foreground">
                Don't have an account?{' '}
                <Link to="/signup" className="text-accent hover:underline font-medium">
                  Sign up
                </Link>
              </p>
            </CardFooter>
          </form>
        </Card>

        {/* Test Users - All 10 Users */}
        <div className="mt-6 rounded-lg border border-border bg-card/50 p-4">
          <p className="text-sm font-semibold text-foreground mb-3">Test Users (Click to auto-fill):</p>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {/* ADMIN */}
            <button
              type="button"
              onClick={() => {
                setEmail('sarah.admin@company.com');
                setPassword('Test@123');
                toast({
                  title: 'Credentials filled',
                  description: 'Sarah Mitchell (Admin) - IT Operations',
                });
              }}
              className="w-full text-left px-3 py-2 rounded-md bg-red-500/5 hover:bg-red-500/10 border border-red-500/20 hover:border-red-500/40 transition-all group"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs">
                  <span className="font-semibold text-red-600 dark:text-red-400">👑 ADMIN</span>
                  <span className="text-muted-foreground ml-2">Sarah Mitchell</span>
                </div>
                <span className="text-xs text-muted-foreground group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                  IT Operations →
                </span>
              </div>
            </button>

            {/* HR */}
            <button
              type="button"
              onClick={() => {
                setEmail('helen.hr@company.com');
                setPassword('Test@123');
                toast({
                  title: 'Credentials filled',
                  description: 'Helen HR (HR) - HR',
                });
              }}
              className="w-full text-left px-3 py-2 rounded-md bg-orange-500/5 hover:bg-orange-500/10 border border-orange-500/20 hover:border-orange-500/40 transition-all group"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs">
                  <span className="font-semibold text-orange-700 dark:text-orange-300">🧑‍💼 HR</span>
                  <span className="text-muted-foreground ml-2">Helen HR</span>
                </div>
                <span className="text-xs text-muted-foreground group-hover:text-orange-700 dark:group-hover:text-orange-300 transition-colors">
                  HR →
                </span>
              </div>
            </button>

            {/* MANAGERS */}
            <button
              type="button"
              onClick={() => {
                setEmail('michael.chen@company.com');
                setPassword('Test@123');
                toast({
                  title: 'Credentials filled',
                  description: 'Michael Chen (Manager) - Engineering',
                });
              }}
              className="w-full text-left px-3 py-2 rounded-md bg-blue-500/5 hover:bg-blue-500/10 border border-blue-500/20 hover:border-blue-500/40 transition-all group"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs">
                  <span className="font-semibold text-blue-600 dark:text-blue-400">👔 MANAGER</span>
                  <span className="text-muted-foreground ml-2">Michael Chen</span>
                </div>
                <span className="text-xs text-muted-foreground group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  Engineering →
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setEmail('priya.sharma@company.com');
                setPassword('Test@123');
                toast({
                  title: 'Credentials filled',
                  description: 'Priya Sharma (Manager) - Product',
                });
              }}
              className="w-full text-left px-3 py-2 rounded-md bg-blue-500/5 hover:bg-blue-500/10 border border-blue-500/20 hover:border-blue-500/40 transition-all group"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs">
                  <span className="font-semibold text-blue-600 dark:text-blue-400">👔 MANAGER</span>
                  <span className="text-muted-foreground ml-2">Priya Sharma</span>
                </div>
                <span className="text-xs text-muted-foreground group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  Product →
                </span>
              </div>
            </button>

            {/* TEAM LEADS */}
            <button
              type="button"
              onClick={() => {
                setEmail('james.wilson@company.com');
                setPassword('Test@123');
                toast({
                  title: 'Credentials filled',
                  description: 'James Wilson (Lead) - Engineering',
                });
              }}
              className="w-full text-left px-3 py-2 rounded-md bg-green-500/5 hover:bg-green-500/10 border border-green-500/20 hover:border-green-500/40 transition-all group"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs">
                  <span className="font-semibold text-green-600 dark:text-green-400">⭐ LEAD</span>
                  <span className="text-muted-foreground ml-2">James Wilson</span>
                </div>
                <span className="text-xs text-muted-foreground group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors">
                  Engineering →
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setEmail('emily.rodriguez@company.com');
                setPassword('Test@123');
                toast({
                  title: 'Credentials filled',
                  description: 'Emily Rodriguez (Lead) - Product',
                });
              }}
              className="w-full text-left px-3 py-2 rounded-md bg-green-500/5 hover:bg-green-500/10 border border-green-500/20 hover:border-green-500/40 transition-all group"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs">
                  <span className="font-semibold text-green-600 dark:text-green-400">⭐ LEAD</span>
                  <span className="text-muted-foreground ml-2">Emily Rodriguez</span>
                </div>
                <span className="text-xs text-muted-foreground group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors">
                  Product →
                </span>
              </div>
            </button>

            {/* EMPLOYEES */}
            <button
              type="button"
              onClick={() => {
                setEmail('david.kim@company.com');
                setPassword('Test@123');
                toast({
                  title: 'Credentials filled',
                  description: 'David Kim (Employee) - Engineering',
                });
              }}
              className="w-full text-left px-3 py-2 rounded-md bg-slate-500/5 hover:bg-slate-500/10 border border-slate-500/20 hover:border-slate-500/40 transition-all group"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">👥 EMPLOYEE</span>
                  <span className="text-muted-foreground ml-2">David Kim</span>
                </div>
                <span className="text-xs text-muted-foreground group-hover:text-slate-600 dark:group-hover:text-slate-400 transition-colors">
                  Engineering →
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setEmail('lisa.anderson@company.com');
                setPassword('Test@123');
                toast({
                  title: 'Credentials filled',
                  description: 'Lisa Anderson (Employee) - Engineering',
                });
              }}
              className="w-full text-left px-3 py-2 rounded-md bg-slate-500/5 hover:bg-slate-500/10 border border-slate-500/20 hover:border-slate-500/40 transition-all group"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">👥 EMPLOYEE</span>
                  <span className="text-muted-foreground ml-2">Lisa Anderson</span>
                </div>
                <span className="text-xs text-muted-foreground group-hover:text-slate-600 dark:group-hover:text-slate-400 transition-colors">
                  Engineering →
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setEmail('alex.patel@company.com');
                setPassword('Test@123');
                toast({
                  title: 'Credentials filled',
                  description: 'Alex Patel (Employee) - Product',
                });
              }}
              className="w-full text-left px-3 py-2 rounded-md bg-slate-500/5 hover:bg-slate-500/10 border border-slate-500/20 hover:border-slate-500/40 transition-all group"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">👥 EMPLOYEE</span>
                  <span className="text-muted-foreground ml-2">Alex Patel</span>
                </div>
                <span className="text-xs text-muted-foreground group-hover:text-slate-600 dark:group-hover:text-slate-400 transition-colors">
                  Product →
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setEmail('maria.garcia@company.com');
                setPassword('Test@123');
                toast({
                  title: 'Credentials filled',
                  description: 'Maria Garcia (Employee) - Design',
                });
              }}
              className="w-full text-left px-3 py-2 rounded-md bg-slate-500/5 hover:bg-slate-500/10 border border-slate-500/20 hover:border-slate-500/40 transition-all group"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">👥 EMPLOYEE</span>
                  <span className="text-muted-foreground ml-2">Maria Garcia</span>
                </div>
                <span className="text-xs text-muted-foreground group-hover:text-slate-600 dark:group-hover:text-slate-400 transition-colors">
                  Design →
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setEmail('ryan.thompson@company.com');
                setPassword('Test@123');
                toast({
                  title: 'Credentials filled',
                  description: 'Ryan Thompson (Employee) - Marketing',
                });
              }}
              className="w-full text-left px-3 py-2 rounded-md bg-slate-500/5 hover:bg-slate-500/10 border border-slate-500/20 hover:border-slate-500/40 transition-all group"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">👥 EMPLOYEE</span>
                  <span className="text-muted-foreground ml-2">Ryan Thompson</span>
                </div>
                <span className="text-xs text-muted-foreground group-hover:text-slate-600 dark:group-hover:text-slate-400 transition-colors">
                  Marketing →
                </span>
              </div>
            </button>
          </div>
          <div className="mt-3 pt-3 border-t border-border">
            <p className="text-xs text-muted-foreground mb-1">
              <strong>All Passwords:</strong> Test@123
            </p>
            <p className="text-xs text-muted-foreground mb-1">
              <strong>API URL:</strong> {API_CONFIG.BASE_URL}
            </p>
            <p className="text-xs text-muted-foreground">
              <strong>Status:</strong> {apiConnected ? '✅ Connected' : '❌ Not Connected'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
