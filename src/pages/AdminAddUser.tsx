/**
 * ADMIN ADD USER PAGE - MODERN SAAS DESIGN
 * -----------------------------------------
 * Premium enterprise interface inspired by Linear, Vercel, Stripe
 * 
 * FEATURES:
 * - Two-column card layout (desktop) / stacked (mobile)
 * - Floating labels with smooth animations
 * - Password strength indicator
 * - Real-time validation
 * - Modern switch for status toggle
 * - Searchable role dropdown
 * - Sticky action bar
 * - Micro-interactions and smooth transitions
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';

import {
  Loader2,
  UserPlus,
  ArrowLeft,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Briefcase,
  Building2,
  Shield,
  CheckCircle2,
  XCircle,
  AlertCircle,
  MapPin,
  Phone
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api';
import { cn } from '@/lib/utils';

interface ValidationErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  role?: string;
  department?: string;
}



interface PasswordStrength {
  score: number;
  label: string;
  color: string;
  requirements: {
    length: boolean;
    uppercase: boolean;
    lowercase: boolean;
    number: boolean;
    special: boolean;
  };
}

export default function AdminAddUser() {
  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [isActive, setIsActive] = useState(true);
  const [primaryManagerId, setPrimaryManagerId] = useState<string>('');
  const [location, setLocation] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');


  const [departments, setDepartments] = useState<Array<{ id: string; name: string; isActive: boolean }>>([]);
  const [allUsers, setAllUsers] = useState<Array<{ id: string; name: string; role: string; departmentId?: string | null }>>([]);

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Redirect if not admin/hr
  useEffect(() => {
    if (user?.role !== 'admin' && user?.role !== 'hr') {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  // Real-time validation
  useEffect(() => {
    if (Object.keys(touched).length > 0) {
      validateForm();
    }
  }, [name, email, password, confirmPassword, role, departmentId]);

  useEffect(() => {
    const load = async () => {
      try {
        const [depRes, usersRes] = await Promise.all([
          apiClient.get<{ success: boolean; data: any[] }>('/departments'),
          apiClient.get<{ success: boolean; data: any[] }>('/users'),
        ]);

        setDepartments(Array.isArray(depRes?.data) ? depRes.data : []);
        const users = Array.isArray(usersRes?.data) ? usersRes.data : [];
        setAllUsers(
          users.map((u: any) => ({
            id: String(u.id),
            name: String(u.name || ''),
            role: String(u.role || ''),
            departmentId: u.departmentId ?? null,
          }))
        );
      } catch (err) {
        // ignore; page still usable with manual values
        setDepartments([]);
        setAllUsers([]);
      }
    };

    if (user) load();
  }, [user]);

  useEffect(() => {
    // Reset manager if department changes
    setPrimaryManagerId('');
  }, [departmentId]);

  const availableManagers = allUsers.filter((u) => {
    const roleLower = String(u.role || '').toLowerCase();

    // Admins are always available managers (global visibility)
    if (roleLower === 'admin') return true;

    // Managers/Team Leads if they belong to the selected department
    // OR if no department is selected yet (though ideally dept should be selected first)
    const isManagerRole = roleLower === 'manager' || roleLower === 'team_lead';

    // If a department IS selected, only show managers from that department
    // But Admins (checked above) are already returned, so this logic is just for non-admins
    const inSelectedDept = !departmentId || String(u.departmentId || '') === String(departmentId);

    return isManagerRole && inSelectedDept;
  });

  // Mark field as touched
  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  // Password strength calculator
  const getPasswordStrength = (): PasswordStrength => {
    const requirements = {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[^A-Za-z0-9]/.test(password),
    };

    const score = Object.values(requirements).filter(Boolean).length;

    if (score === 0) return { score: 0, label: '', color: '', requirements };
    if (score <= 2) return { score, label: 'Weak', color: 'bg-red-500', requirements };
    if (score === 3) return { score, label: 'Fair', color: 'bg-yellow-500', requirements };
    if (score === 4) return { score, label: 'Good', color: 'bg-blue-500', requirements };
    return { score, label: 'Strong', color: 'bg-emerald-500', requirements };
  };

  // Form validation
  const validateForm = (): boolean => {
    const errors: ValidationErrors = {};

    if (touched.name || name) {
      if (!name.trim()) {
        errors.name = 'Full name is required';
      } else if (name.trim().length < 3) {
        errors.name = 'Name must be at least 3 characters';
      }
    }

    if (touched.email || email) {
      if (!email.trim()) {
        errors.email = 'Email is required';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.email = 'Invalid email format';
      }
    }

    if (touched.password || password) {
      if (!password) {
        errors.password = 'Password is required';
      } else {
        const strength = getPasswordStrength();
        if (!strength.requirements.length) {
          errors.password = 'Password must be at least 8 characters';
        } else if (!strength.requirements.uppercase) {
          errors.password = 'Password must contain at least 1 uppercase letter';
        } else if (!strength.requirements.lowercase) {
          errors.password = 'Password must contain at least 1 lowercase letter';
        } else if (!strength.requirements.number) {
          errors.password = 'Password must contain at least 1 number';
        }
      }
    }

    if (touched.confirmPassword || confirmPassword) {
      if (!confirmPassword) {
        errors.confirmPassword = 'Please confirm password';
      } else if (password !== confirmPassword) {
        errors.confirmPassword = 'Passwords do not match';
      }
    }

    if (touched.role || role) {
      if (!role) {
        errors.role = 'Role is required';
      }
    }

    if (touched.department || departmentId) {
      if (!departmentId) {
        errors.department = 'Department is required';
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Mark all fields as touched
    setTouched({
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
      role: true,
      department: true,
    });

    if (!validateForm()) {
      toast({
        title: 'Validation Error',
        description: 'Please fix all errors before submitting',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await apiClient.post<{ success: boolean }>('/users', {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
        departmentId,
        primaryManagerId: primaryManagerId || undefined,
        isActive,
      });

      if (response.success) {
        toast({
          title: 'Success!',
          description: `User ${name} has been created successfully`,
        });

        setTimeout(() => {
          navigate('/admin/users');
        }, 1000);
      }
    } catch (error: any) {
      toast({
        title: 'Failed to Create User',
        description: error.message || 'An error occurred while creating the user',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const passwordStrength = getPasswordStrength();
  const isFormValid =
    name.trim() &&
    email.trim() &&
    password &&
    confirmPassword &&
    role &&
    departmentId &&
    Object.keys(validationErrors).length === 0;

  if (user?.role !== 'admin' && user?.role !== 'hr') {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="border-b bg-white dark:bg-slate-900 sticky top-0 z-10">
        <div className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate('/admin/users')}
                className="hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Add New User
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Create a new user account with role and permissions
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/admin/users')}
              className="hidden sm:flex"
            >
              View All Users
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Two Column Layout - Main content (2/3) + Sidebar (1/3) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* LEFT COLUMN - User Details & Security (2/3 width) */}
            <div className="lg:col-span-2 space-y-6">

              {/* User Details Card */}
              <Card className="border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
                <CardHeader className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-indigo-100 dark:bg-indigo-900/20 rounded-lg">
                      <User className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <CardTitle className="text-lg">User Details</CardTitle>
                  </div>
                  <CardDescription>
                    Basic information about the user
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">

                  {/* Full Name */}
                  <div className="space-y-2">
                    <Label
                      htmlFor="name"
                      className="text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                      Full Name <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        id="name"
                        placeholder="John Doe"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onBlur={() => handleBlur('name')}
                        className={cn(
                          "pl-10 h-11 border-slate-200 dark:border-slate-700",
                          "focus:ring-2 focus:ring-indigo-500 focus:border-transparent",
                          "transition-all duration-200",
                          validationErrors.name && touched.name && "border-red-500 focus:ring-red-500"
                        )}
                      />
                    </div>
                    {validationErrors.name && touched.name && (
                      <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
                        <XCircle className="h-3 w-3" />
                        {validationErrors.name}
                      </div>
                    )}
                  </div>

                  {/* Email */}
                  <div className="space-y-2">
                    <Label
                      htmlFor="email"
                      className="text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                      Email Address <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="john.doe@company.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onBlur={() => handleBlur('email')}
                        className={cn(
                          "pl-10 h-11 border-slate-200 dark:border-slate-700",
                          "focus:ring-2 focus:ring-indigo-500 focus:border-transparent",
                          "transition-all duration-200",
                          validationErrors.email && touched.email && "border-red-500 focus:ring-red-500"
                        )}
                      />
                    </div>
                    {validationErrors.email && touched.email ? (
                      <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
                        <XCircle className="h-3 w-3" />
                        {validationErrors.email}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Email must be unique across the system
                      </p>
                    )}
                  </div>

                  {/* Location & Phone */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Location</Label>
                      <Select value={location} onValueChange={setLocation}>
                        <SelectTrigger className="h-11">
                          <SelectValue placeholder="Select Type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Remote">Remote</SelectItem>
                          <SelectItem value="Office">Office</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Phone Number</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                          placeholder="+1 (555) 000-0000"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          className="pl-10 h-11"
                        />
                      </div>
                    </div>
                  </div>

                </CardContent>
              </Card>

              {/* Security Card */}
              <Card className="border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
                <CardHeader className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-emerald-100 dark:bg-emerald-900/20 rounded-lg">
                      <Lock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <CardTitle className="text-lg">Security</CardTitle>
                  </div>
                  <CardDescription>
                    Set a secure password for the user
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">

                  {/* Password */}
                  <div className="space-y-2">
                    <Label
                      htmlFor="password"
                      className="text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                      Password <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onBlur={() => handleBlur('password')}
                        className={cn(
                          "pl-10 pr-10 h-11 border-slate-200 dark:border-slate-700",
                          "focus:ring-2 focus:ring-indigo-500 focus:border-transparent",
                          "transition-all duration-200",
                          validationErrors.password && touched.password && "border-red-500 focus:ring-red-500"
                        )}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 p-0 hover:bg-slate-100 dark:hover:bg-slate-800"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4 text-slate-400" />
                        ) : (
                          <Eye className="h-4 w-4 text-slate-400" />
                        )}
                      </Button>
                    </div>

                    {/* Password Strength Indicator */}
                    {password && (
                      <div className="space-y-3 pt-1">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className={cn(
                                "h-full transition-all duration-300 ease-out",
                                passwordStrength.color
                              )}
                              style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                            />
                          </div>
                          {passwordStrength.label && (
                            <span className={cn(
                              "text-xs font-medium",
                              passwordStrength.score <= 2 && "text-red-600 dark:text-red-400",
                              passwordStrength.score === 3 && "text-yellow-600 dark:text-yellow-400",
                              passwordStrength.score === 4 && "text-blue-600 dark:text-blue-400",
                              passwordStrength.score === 5 && "text-emerald-600 dark:text-emerald-400"
                            )}>
                              {passwordStrength.label}
                            </span>
                          )}
                        </div>

                        {/* Password Requirements */}
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className={cn(
                            "flex items-center gap-1.5",
                            passwordStrength.requirements.length ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"
                          )}>
                            {passwordStrength.requirements.length ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <div className="h-3 w-3 rounded-full border border-current" />
                            )}
                            8+ characters
                          </div>
                          <div className={cn(
                            "flex items-center gap-1.5",
                            passwordStrength.requirements.uppercase ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"
                          )}>
                            {passwordStrength.requirements.uppercase ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <div className="h-3 w-3 rounded-full border border-current" />
                            )}
                            Uppercase
                          </div>
                          <div className={cn(
                            "flex items-center gap-1.5",
                            passwordStrength.requirements.lowercase ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"
                          )}>
                            {passwordStrength.requirements.lowercase ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <div className="h-3 w-3 rounded-full border border-current" />
                            )}
                            Lowercase
                          </div>
                          <div className={cn(
                            "flex items-center gap-1.5",
                            passwordStrength.requirements.number ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"
                          )}>
                            {passwordStrength.requirements.number ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <div className="h-3 w-3 rounded-full border border-current" />
                            )}
                            Number
                          </div>
                        </div>
                      </div>
                    )}

                    {validationErrors.password && touched.password && (
                      <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
                        <XCircle className="h-3 w-3" />
                        {validationErrors.password}
                      </div>
                    )}
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-2">
                    <Label
                      htmlFor="confirmPassword"
                      className="text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                      Confirm Password <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        onBlur={() => handleBlur('confirmPassword')}
                        className={cn(
                          "pl-10 pr-10 h-11 border-slate-200 dark:border-slate-700",
                          "focus:ring-2 focus:ring-indigo-500 focus:border-transparent",
                          "transition-all duration-200",
                          validationErrors.confirmPassword && touched.confirmPassword && "border-red-500 focus:ring-red-500",
                          !validationErrors.confirmPassword && confirmPassword && password === confirmPassword && "border-emerald-500"
                        )}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 p-0 hover:bg-slate-100 dark:hover:bg-slate-800"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4 text-slate-400" />
                        ) : (
                          <Eye className="h-4 w-4 text-slate-400" />
                        )}
                      </Button>
                    </div>
                    {validationErrors.confirmPassword && touched.confirmPassword ? (
                      <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
                        <XCircle className="h-3 w-3" />
                        {validationErrors.confirmPassword}
                      </div>
                    ) : confirmPassword && password === confirmPassword ? (
                      <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        Passwords match
                      </div>
                    ) : null}
                  </div>

                </CardContent>
              </Card>

            </div>

            {/* RIGHT COLUMN - Role, Department & Status (1/3 width - Sidebar) */}
            <div className="lg:col-span-1 space-y-6">

              {/* Role & Department Card */}
              <Card className="border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
                <CardHeader className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                      <Briefcase className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <CardTitle className="text-lg">Role & Department</CardTitle>
                  </div>
                  <CardDescription>
                    Assign role and department for the user
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">

                  {/* Role */}
                  <div className="space-y-2">
                    <Label
                      htmlFor="role"
                      className="text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                      Role <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <Shield className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 z-10 pointer-events-none" />
                      <Select value={role} onValueChange={(value) => {
                        setRole(value);
                        handleBlur('role');
                      }}>
                        <SelectTrigger
                          id="role"
                          className={cn(
                            "pl-10 h-11 border-slate-200 dark:border-slate-700",
                            "focus:ring-2 focus:ring-indigo-500 focus:border-transparent",
                            "transition-all duration-200",
                            validationErrors.role && touched.role && "border-red-500 focus:ring-red-500"
                          )}
                        >
                          <SelectValue placeholder="Select role..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="EMPLOYEE">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-slate-400" />
                              <span>Employee</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="LEAD">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-blue-400" />
                              <span>Team Lead</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="MANAGER">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-purple-400" />
                              <span>Manager</span>
                            </div>
                          </SelectItem>
                          {user?.role === 'admin' && (
                            <SelectItem value="HR">
                              <div className="flex items-center gap-2">
                                <div className="h-2 w-2 rounded-full bg-orange-400" />
                                <span>HR</span>
                              </div>
                            </SelectItem>
                          )}
                          <SelectItem value="ADMIN">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-red-400" />
                              <span>Admin</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {validationErrors.role && touched.role && (
                      <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
                        <XCircle className="h-3 w-3" />
                        {validationErrors.role}
                      </div>
                    )}
                  </div>

                  {/* Department */}
                  <div className="space-y-2">
                    <Label
                      htmlFor="department"
                      className="text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                      Department <span className="text-red-500">*</span>
                    </Label>
                    <Select value={departmentId} onValueChange={(v) => setDepartmentId(v)}>
                      <SelectTrigger
                        className={cn(
                          "h-11 border-slate-200 dark:border-slate-700",
                          "focus:ring-2 focus:ring-indigo-500 focus:border-transparent",
                          "transition-all duration-200",
                          validationErrors.department && touched.department && "border-red-500 focus:ring-red-500"
                        )}
                        onBlur={() => handleBlur('department')}
                      >
                        <SelectValue placeholder="Select department..." />
                      </SelectTrigger>
                      <SelectContent>
                        {departments
                          .filter((d) => d.isActive)
                          .map((d) => (
                            <SelectItem key={d.id} value={d.id}>
                              <div className="flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-slate-500" />
                                <span>{d.name}</span>
                              </div>
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    {validationErrors.department && touched.department && (
                      <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
                        <XCircle className="h-3 w-3" />
                        {validationErrors.department}
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="manager" className="flex items-center gap-1">
                        Reporting Manager <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={primaryManagerId}
                        onValueChange={setPrimaryManagerId}
                        disabled={isSubmitting || availableManagers.length === 0}
                      >
                        <SelectTrigger
                          id="manager"
                          className={cn("h-11 transition-all", touched.manager && !primaryManagerId ? "border-destructive focus:ring-destructive" : "focus:ring-primary")}
                        >
                          <SelectValue placeholder={
                            !departmentId && availableManagers.length === 0
                              ? "Select department first"
                              : "Select reporting manager"
                          } />
                        </SelectTrigger>
                        <SelectContent>
                          {availableManagers.map((m) => (
                            <SelectItem key={m.id} value={m.id}>
                              {m.name} ({m.role})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {touched.manager && !primaryManagerId && (
                        <p className="text-[11px] font-medium text-destructive mt-1 animate-in slide-in-from-left-1">
                          Reporting manager is required
                        </p>
                      )}
                    </div>

                    <div className="rounded-lg border bg-card p-4 shadow-sm transition-all hover:shadow-md">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label htmlFor="active-mode" className="text-base font-medium">
                            Active Account
                          </Label>
                          <p className="text-sm text-muted-foreground">
                            Allow this user to sign in immediately
                          </p>
                        </div>
                        <Switch
                          id="active-mode"
                          checked={isActive}
                          onCheckedChange={setIsActive}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>



              {/* Account Status Card */}
              <Card className="border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
                <CardHeader className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
                      <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    </div>
                    <CardTitle className="text-lg">Account Status</CardTitle>
                  </div>
                  <CardDescription>
                    Control user access to the system
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700">
                    <div className="space-y-0.5">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        Account Active
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {isActive
                          ? "User can log in and access the system"
                          : "User cannot log in to the system"}
                      </div>
                    </div>
                    <Switch
                      checked={isActive}
                      onCheckedChange={setIsActive}
                      className="data-[state=checked]:bg-emerald-600"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Form Status Info */}
              {isFormValid ? (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-emerald-900 dark:text-emerald-100">
                        Ready to create
                      </div>
                      <div className="text-xs text-emerald-700 dark:text-emerald-300 mt-1">
                        All required fields are filled and validated
                      </div>
                    </div>
                  </div>
                </div>
              ) : Object.keys(touched).length > 0 && Object.keys(validationErrors).length > 0 ? (
                <div className="p-4 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-red-900 dark:text-red-100">
                        Please fix errors
                      </div>
                      <div className="text-xs text-red-700 dark:text-red-300 mt-1">
                        {Object.keys(validationErrors).length} field(s) need attention
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

            </div>

          </div>

          {/* Sticky Action Bar */}
          <div className="sticky bottom-0 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-lg">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
              <div className="hidden sm:block text-sm text-slate-600 dark:text-slate-400">
                {isFormValid ? (
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Form is valid and ready to submit
                  </span>
                ) : (
                  <span>Fill in all required fields to continue</span>
                )}
              </div>
              <div className="flex gap-3 ml-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/admin/users')}
                  disabled={isSubmitting}
                  className="border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || !isFormValid}
                  className={cn(
                    "min-w-[140px] bg-indigo-600 hover:bg-indigo-700 text-white",
                    "shadow-sm hover:shadow-md transition-all duration-200",
                    "disabled:opacity-50 disabled:cursor-not-allowed"
                  )}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <UserPlus className="mr-2 h-4 w-4" />
                      Create User
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
}
