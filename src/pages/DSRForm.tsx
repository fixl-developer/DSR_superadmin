import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AutosaveIndicator } from '@/components/common/AutosaveIndicator';
import { useAutosave } from '@/hooks/useAutosave';
import { Loader2, Plus, Trash2, AlertTriangle, Clock, ArrowRight, AlertCircle, Lock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api';
import { cn } from '@/lib/utils';

interface Task {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in-progress' | 'completed' | 'blocked' | '';
  timeSpent?: string;
  project?: string;
  ticketId?: string;
}

interface Blocker {
  id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | '';
}

interface DSRFormData {
  project: string; // Keep for backward compatibility or global default
  tasks: Task[];
  blockers: Blocker[];
  tomorrowFocus: string;
}

const initialFormData: DSRFormData = {
  project: '',
  tasks: [
    { id: '1', title: '', description: '', status: '', timeSpent: '', project: '', ticketId: '' }
  ],
  blockers: [],
  tomorrowFocus: '',
};

export default function DSRForm() {
  const [formData, setFormData] = useState<DSRFormData>(initialFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [existingDSRId, setExistingDSRId] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const { user } = useAuth();
  const { resolvedTheme } = useTheme();
  const navigate = useNavigate();
  const { toast } = useToast();

  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  // RULE: Admin/HR cannot access this page
  // RULE: Admin/HR can now access this page
  // useEffect(() => {
  //   if (user?.role === 'admin' || user?.role === 'hr') {
  //     toast({
  //       title: 'Access Denied',
  //       description: 'Admin/HR users cannot create or submit DSR reports',
  //       variant: 'destructive',
  //     });
  //     navigate('/dashboard');
  //   }
  // }, [user, navigate, toast]);

  // Fetch today's DSR on mount
  useEffect(() => {
    const fetchTodayDSR = async () => {

      setIsLoading(true);
      try {
        const response = await apiClient.get<{ success: boolean; data?: any }>('/dsr/today');

        if (response.success && response.data) {
          // DSR exists, populate form
          const dsr = response.data;
          setExistingDSRId(dsr.id);
          setIsEditMode(true);

          // Parse tasks from JSON
          let tasks: Task[] = [];
          const normalizeTaskStatus = (status: any) => {
            if (status === 'in_progress') return 'in-progress';
            return status || '';
          };

          if (Array.isArray(dsr.tasks)) {
            tasks = dsr.tasks.map((t: any, index: number) => ({
              id: (index + 1).toString(),
              title: t.title || '',
              description: t.description || '',
              status: normalizeTaskStatus(t.status),
              timeSpent: t.timeSpent?.toString() || '',
              project: t.project || '',
              ticketId: t.ticketId || '',
            }));
          } else {
            try {
              const parsedTasks = JSON.parse(dsr.tasksCompleted || '[]');
              tasks = parsedTasks.map((t: any, index: number) => ({
                id: (index + 1).toString(),
                title: t.title || '',
                description: t.description || '',
                status: normalizeTaskStatus(t.status),
                timeSpent: t.timeSpent?.toString() || '',
                project: t.project || '',
                ticketId: t.ticketId || '',
              }));
            } catch (e) {
              // Fallback to single task from old format
              tasks = [{
                id: '1',
                title: dsr.taskTitle || '',
                description: dsr.taskDescription || '',
                status: normalizeTaskStatus(dsr.status),
                timeSpent: '',
                ticketId: '',
              }];
            }
          }

          // Parse blockers from JSON
          let blockers: Blocker[] = [];
          if (Array.isArray(dsr.blockers)) {
            blockers = dsr.blockers.map((b: any, index: number) => ({
              id: (index + 1).toString(),
              title: b.title || '',
              description: b.description || '',
              severity: b.severity || '',
            }));
          } else {
            const blockersJson = dsr.blockersJson || dsr.blockers;
            if (blockersJson) {
              try {
                const parsedBlockers = JSON.parse(blockersJson);
                blockers = parsedBlockers.map((b: any, index: number) => ({
                  id: (index + 1).toString(),
                  title: b.title || '',
                  description: b.description || '',
                  severity: b.severity || '',
                }));
              } catch (e) {
                // Ignore parse errors
              }
            }
          }

          setFormData({
            project: '', // Not stored in DB
            tasks: tasks.length > 0 ? tasks : initialFormData.tasks,
            blockers,
            tomorrowFocus: dsr.notes || '',
          });

          toast({
            title: 'DSR Loaded',
            description: 'Editing today\'s DSR',
          });
        } else {
          // No DSR exists, show empty form
          setIsEditMode(false);
        }
      } catch (error: any) {
        toast({
          title: 'Error',
          description: error.message || 'Failed to load today\'s DSR',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchTodayDSR();
  }, [user, toast]);

  // Autosave
  const handleSave = useCallback(async () => {
    await new Promise((resolve) => setTimeout(resolve, 500));
  }, []);

  const { status: autosaveStatus, lastSaved } = useAutosave({
    data: formData,
    onSave: handleSave,
    key: 'dsr-draft',
  });

  // VALIDATION: Check if any task is blocked
  const hasBlockedTask = formData.tasks.some(task => task.status === 'blocked');

  // VALIDATION: Real-time validation
  const validateForm = (): { valid: boolean; errors: string[] } => {
    const errors: string[] = [];

    // RULE 1: Minimum 1 task, maximum 6 tasks
    if (formData.tasks.length === 0) {
      errors.push('At least 1 task is required');
    }
    if (formData.tasks.length > 6) {
      errors.push('Maximum 6 tasks allowed');
    }

    // RULE 2: Each task must have title, description, and status
    formData.tasks.forEach((task, index) => {
      if (!task.title || task.title.trim().length === 0) {
        errors.push(`Task ${index + 1}: Title is required`);
      }
      if (!task.project || task.project.trim().length === 0) {
        errors.push(`Task ${index + 1}: Project is required`);
      }
      if (!task.description || task.description.trim().length === 0) {
        errors.push(`Task ${index + 1}: Description is required`);
      }
      if (!task.status) {
        errors.push(`Task ${index + 1}: Status is required`);
      }
    });

    // RULE 3: If any task is blocked, at least one blocker required
    if (hasBlockedTask) {
      if (formData.blockers.length === 0) {
        errors.push('At least one blocker is required when task status is Blocked');
      } else {
        formData.blockers.forEach((blocker, index) => {
          if (!blocker.title || blocker.title.trim().length === 0) {
            errors.push(`Blocker ${index + 1}: Title is required`);
          }
          if (!blocker.description || blocker.description.trim().length === 0) {
            errors.push(`Blocker ${index + 1}: Description is required`);
          }
          if (!blocker.severity) {
            errors.push(`Blocker ${index + 1}: Severity is required`);
          }
        });
      }
    }

    // RULE 4: Tomorrow's focus is mandatory
    if (!formData.tomorrowFocus || formData.tomorrowFocus.trim().length === 0) {
      errors.push("Tomorrow's focus is required");
    } else if (formData.tomorrowFocus.trim().length < 10) {
      errors.push("Tomorrow's focus must be at least 10 characters");
    } else {
      // RULE 5: Reject N/A style inputs
      const naPatterns = ['n/a', 'na', 'none', 'nil', '-', 'tbd', 'tba'];
      const normalized = formData.tomorrowFocus.trim().toLowerCase();
      if (naPatterns.includes(normalized)) {
        errors.push("Tomorrow's focus cannot be N/A or similar placeholder text");
      }
    }

    return { valid: errors.length === 0, errors };
  };

  // Update validation errors on form change - REMOVED to prevent nagging
  // useEffect(() => {
  //   const { errors } = validateForm();
  //   setValidationErrors(errors);
  // }, [formData]);

  const addTask = () => {
    if (formData.tasks.length >= 6) {
      toast({
        title: 'Maximum Reached',
        description: 'Maximum 6 tasks allowed',
        variant: 'destructive',
      });
      return;
    }

    const newTask: Task = {
      id: Date.now().toString(),
      title: '',
      description: '',
      status: '',
      timeSpent: '',
      project: '',
      ticketId: '',
    };
    setFormData(prev => ({
      ...prev,
      tasks: [...prev.tasks, newTask],
    }));
  };

  const removeTask = (id: string) => {
    if (formData.tasks.length === 1) {
      toast({
        title: 'Cannot Remove',
        description: 'At least one task is required',
        variant: 'destructive',
      });
      return;
    }
    setFormData(prev => ({
      ...prev,
      tasks: prev.tasks.filter(task => task.id !== id),
    }));
  };

  const updateTask = (id: string, field: keyof Task, value: string) => {
    setFormData(prev => ({
      ...prev,
      tasks: prev.tasks.map(task =>
        task.id === id ? { ...task, [field]: value } : task
      ),
    }));
  };

  const addBlocker = () => {
    const newBlocker: Blocker = {
      id: Date.now().toString(),
      title: '',
      description: '',
      severity: '',
    };
    setFormData(prev => ({
      ...prev,
      blockers: [...prev.blockers, newBlocker],
    }));
  };

  const removeBlocker = (id: string) => {
    setFormData(prev => ({
      ...prev,
      blockers: prev.blockers.filter(blocker => blocker.id !== id),
    }));
  };

  const updateBlocker = (id: string, field: keyof Blocker, value: string) => {
    setFormData(prev => ({
      ...prev,
      blockers: prev.blockers.map(blocker =>
        blocker.id === id ? { ...blocker, [field]: value } : blocker
      ),
    }));
  };

  const calculateTotalHours = () => {
    return formData.tasks.reduce((total, task) => {
      const hours = parseFloat(task.timeSpent || '0') || 0;
      return total + hours;
    }, 0).toFixed(1);
  };

  const handleSaveDraft = async () => {
    toast({
      title: 'Draft Saved',
      description: 'Your report has been saved locally.',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Final validation
    const validation = validateForm();
    if (!validation.valid) {
      setValidationErrors(validation.errors);
      toast({
        title: 'Validation Failed',
        description: 'Please fix the errors listed at the top of the form',
        variant: 'destructive',
      });
      // Scroll to top to see errors
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);

    try {
      // Format payload for API
      const payload = {
        tasks: formData.tasks.map(task => ({
          title: task.title,
          description: task.description,
          status: task.status,
          timeSpent: task.timeSpent ? parseFloat(task.timeSpent) : undefined,
          ticketId: task.ticketId || undefined,
        })),
        blockers: hasBlockedTask && formData.blockers.length > 0 ? formData.blockers.map(blocker => ({
          title: blocker.title,
          description: blocker.description,
          severity: blocker.severity,
        })) : undefined,
        tomorrowFocus: formData.tomorrowFocus,
      };

      let response;
      if (isEditMode && existingDSRId) {
        // Update existing DSR
        response = await apiClient.put<{ success: boolean }>(`/dsr/${existingDSRId}`, { payload });
      } else {
        // Create new DSR
        response = await apiClient.post<{ success: boolean }>('/dsr', { payload });
      }

      if (response.success) {
        toast({
          title: 'Success!',
          description: isEditMode ? 'Your DSR has been updated successfully' : 'Your DSR has been submitted successfully',
        });
        navigate('/dsr');
      }
    } catch (error: any) {
      toast({
        title: 'Submission Failed',
        description: error.message || 'Failed to submit DSR. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Check if submit button should be disabled
  const isSubmitDisabled = validationErrors.length > 0 || isSubmitting;

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Loading DSR...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "min-h-[calc(100vh-8rem)] -m-6 p-8 transition-colors duration-200",
      resolvedTheme === 'dark'
        ? "bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100"
        : "bg-gradient-to-br from-slate-50 via-white to-slate-100 text-slate-900"
    )}>
      <div className="container max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className={cn(
              "text-4xl font-bold bg-gradient-to-r bg-clip-text text-transparent",
              resolvedTheme === 'dark'
                ? "from-cyan-400 to-blue-500"
                : "from-cyan-600 to-blue-700"
            )}>
              {isEditMode ? 'Edit Today\'s DSR' : 'New Daily Status Report'}
            </h1>
            <p className={cn(
              "mt-2",
              resolvedTheme === 'dark' ? "text-slate-400" : "text-slate-600"
            )}>
              {isEditMode ? 'Update your progress and blockers' : 'Log your progress, identify blockers, and plan for tomorrow.'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <AutosaveIndicator status={autosaveStatus} lastSaved={lastSaved} />
            <Button
              variant="ghost"
              className={cn(
                resolvedTheme === 'dark'
                  ? "text-cyan-400 hover:text-cyan-300 hover:bg-cyan-400/10"
                  : "text-cyan-600 hover:text-cyan-700 hover:bg-cyan-100"
              )}
              onClick={() => navigate('/dsr')}
            >
              <Clock className="h-4 w-4 mr-2" />
              View History
            </Button>
          </div>
        </div>

        {/* Validation Errors Alert */}
        {validationErrors.length > 0 && (
          <div className={cn(
            "rounded-lg border p-4",
            resolvedTheme === 'dark'
              ? "border-red-500/50 bg-red-500/10"
              : "border-red-300 bg-red-50"
          )}>
            <div className="flex items-start gap-3">
              <AlertCircle className={cn(
                "h-5 w-5 mt-0.5",
                resolvedTheme === 'dark' ? "text-red-400" : "text-red-600"
              )} />
              <div className="flex-1">
                <h3 className={cn(
                  "font-semibold mb-2",
                  resolvedTheme === 'dark' ? "text-red-400" : "text-red-700"
                )}>
                  Please fix the following errors:
                </h3>
                <ul className={cn(
                  "list-disc list-inside space-y-1 text-sm",
                  resolvedTheme === 'dark' ? "text-red-300" : "text-red-600"
                )}>
                  {validationErrors.slice(0, 5).map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                  {validationErrors.length > 5 && (
                    <li>... and {validationErrors.length - 5} more</li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Info Bar */}
          <div className={cn(
            "grid grid-cols-2 gap-4 p-4 rounded-lg border",
            resolvedTheme === 'dark'
              ? "bg-slate-900/50 border-slate-800"
              : "bg-white border-slate-200 shadow-sm"
          )}>
            <div>
              <span className={cn(
                "text-xs uppercase tracking-wider",
                resolvedTheme === 'dark' ? "text-slate-500" : "text-slate-500"
              )}>Date</span>
              <p className={cn(
                "font-medium mt-1",
                resolvedTheme === 'dark' ? "text-slate-200" : "text-slate-900"
              )}>{today}</p>
            </div>
            {/* Project input removed as per request (moved to task level) */}
            <div className="text-right">
              <span className={cn(
                "text-xs uppercase tracking-wider",
                resolvedTheme === 'dark' ? "text-slate-500" : "text-slate-500"
              )}>Role</span>
              <p className={cn(
                "font-medium mt-1 capitalize",
                resolvedTheme === 'dark' ? "text-slate-200" : "text-slate-900"
              )}>{user?.role?.replace('_', ' ')}</p>
            </div>
          </div>

          {/* What I did today */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-cyan-500/20 flex items-center justify-center">
                  <span className={cn(
                    "text-sm",
                    resolvedTheme === 'dark' ? "text-cyan-400" : "text-cyan-600"
                  )}>✓</span>
                </div>
                <h2 className={cn(
                  "text-xl font-semibold",
                  resolvedTheme === 'dark' ? "text-slate-200" : "text-slate-900"
                )}>What I did today</h2>
                <span className={cn(
                  "text-xs",
                  resolvedTheme === 'dark' ? "text-slate-500" : "text-slate-500"
                )}>({formData.tasks.length}/6 tasks)</span>
              </div>
              <span className={cn(
                "text-sm font-medium",
                resolvedTheme === 'dark' ? "text-cyan-400" : "text-cyan-600"
              )}>{calculateTotalHours()} hrs total</span>
            </div>

            {/* Tasks Table */}
            <div className={cn(
              "rounded-lg border overflow-hidden",
              resolvedTheme === 'dark'
                ? "border-slate-800 bg-slate-900/30"
                : "border-slate-200 bg-white shadow-sm"
            )}>
              <div className={cn(
                "grid grid-cols-12 gap-4 p-3 border-b text-xs uppercase tracking-wider font-medium",
                resolvedTheme === 'dark'
                  ? "bg-slate-800/50 border-slate-700 text-slate-400"
                  : "bg-slate-100 border-slate-200 text-slate-600"
              )}>
                <div className="col-span-2">Title *</div>
                <div className="col-span-2">Project *</div>
                <div className="col-span-3">Description *</div>
                <div className="col-span-2">Status *</div>
                <div className="col-span-1">Hours</div>
                <div className="col-span-1">Ticket ID</div>
                <div className="col-span-1"></div>
              </div>

              {formData.tasks.map((task, index) => (
                <div
                  key={task.id}
                  className={cn(
                    "grid grid-cols-12 gap-4 p-3 items-start transition-colors",
                    resolvedTheme === 'dark'
                      ? "hover:bg-slate-800/30"
                      : "hover:bg-slate-50",
                    index !== formData.tasks.length - 1 && (
                      resolvedTheme === 'dark' ? "border-b border-slate-800" : "border-b border-slate-200"
                    )
                  )}
                >
                  <div className="col-span-2">
                    <Input
                      value={task.title}
                      onChange={(e) => updateTask(task.id, 'title', e.target.value)}
                      placeholder="Task title"
                      className={cn(
                        resolvedTheme === 'dark'
                          ? "bg-slate-800/50 border-slate-700 text-slate-200 placeholder:text-slate-600"
                          : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400",
                        !task.title && "border-red-500/50"
                      )}
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      value={task.project}
                      onChange={(e) => updateTask(task.id, 'project', e.target.value)}
                      placeholder="Project Name"
                      className={cn(
                        resolvedTheme === 'dark'
                          ? "bg-slate-800/50 border-slate-700 text-slate-200 placeholder:text-slate-600"
                          : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400",
                        !task.project && "border-red-500/50"
                      )}
                    />
                  </div>
                  <div className="col-span-3">
                    <Textarea
                      value={task.description}
                      onChange={(e) => updateTask(task.id, 'description', e.target.value)}
                      placeholder="Task description"
                      rows={2}
                      className={cn(
                        "resize-none",
                        resolvedTheme === 'dark'
                          ? "bg-slate-800/50 border-slate-700 text-slate-200 placeholder:text-slate-600"
                          : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400",
                        !task.description && "border-red-500/50"
                      )}
                    />
                  </div>
                  <div className="col-span-2">
                    <Select
                      value={task.status}
                      onValueChange={(value) => updateTask(task.id, 'status', value as any)}
                    >
                      <SelectTrigger className={cn(
                        resolvedTheme === 'dark'
                          ? "bg-slate-800/50 border-slate-700 text-slate-200"
                          : "bg-slate-50 border-slate-300 text-slate-900",
                        !task.status && "border-red-500/50"
                      )}>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent className={cn(
                        resolvedTheme === 'dark'
                          ? "bg-slate-800 border-slate-700"
                          : "bg-white border-slate-200"
                      )}>
                        <SelectItem value="pending" className="text-yellow-600 dark:text-yellow-400">Pending</SelectItem>
                        <SelectItem value="in-progress" className="text-blue-600 dark:text-blue-400">In Progress</SelectItem>
                        <SelectItem value="completed" className="text-green-600 dark:text-green-400">Completed</SelectItem>
                        <SelectItem value="blocked" className="text-red-600 dark:text-red-400">Blocked</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-1">
                    <Input
                      type="number"
                      step="0.5"
                      value={task.timeSpent}
                      onChange={(e) => updateTask(task.id, 'timeSpent', e.target.value)}
                      placeholder="2.5"
                      className={cn(
                        resolvedTheme === 'dark'
                          ? "bg-slate-800/50 border-slate-700 text-slate-200 placeholder:text-slate-600"
                          : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
                      )}
                    />
                  </div>
                  <div className="col-span-1">
                    <Input
                      value={task.ticketId}
                      onChange={(e) => updateTask(task.id, 'ticketId', e.target.value)}
                      placeholder="JIRA-1234"
                      className={cn(
                        resolvedTheme === 'dark'
                          ? "bg-slate-800/50 border-slate-700 text-slate-200 placeholder:text-slate-600"
                          : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
                      )}
                    />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeTask(task.id)}
                      className={cn(
                        resolvedTheme === 'dark'
                          ? "text-slate-500 hover:text-red-400 hover:bg-red-400/10"
                          : "text-slate-400 hover:text-red-600 hover:bg-red-50"
                      )}
                      disabled={formData.tasks.length === 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}

              <div className={cn(
                "p-3 border-t",
                resolvedTheme === 'dark' ? "border-slate-800" : "border-slate-200"
              )}>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={addTask}
                  disabled={formData.tasks.length >= 6}
                  className={cn(
                    "w-full",
                    resolvedTheme === 'dark'
                      ? "text-cyan-400 hover:text-cyan-300 hover:bg-cyan-400/10"
                      : "text-cyan-600 hover:text-cyan-700 hover:bg-cyan-50"
                  )}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Task {formData.tasks.length >= 6 && '(Maximum reached)'}
                </Button>
              </div>
            </div>
          </div>

          {/* Blockers & Challenges */}
          {hasBlockedTask && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-amber-500/20 flex items-center justify-center">
                    <AlertTriangle className={cn(
                      "h-4 w-4",
                      resolvedTheme === 'dark' ? "text-amber-400" : "text-amber-600"
                    )} />
                  </div>
                  <h2 className={cn(
                    "text-xl font-semibold",
                    resolvedTheme === 'dark' ? "text-slate-200" : "text-slate-900"
                  )}>Blockers & Challenges</h2>
                  <span className={cn(
                    "text-xs",
                    resolvedTheme === 'dark' ? "text-red-400" : "text-red-600"
                  )}>* Required (task is blocked)</span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={addBlocker}
                  className={cn(
                    resolvedTheme === 'dark'
                      ? "text-amber-400 hover:text-amber-300 hover:bg-amber-400/10"
                      : "text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                  )}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Blocker
                </Button>
              </div>

              {formData.blockers.length === 0 ? (
                <div className={cn(
                  "rounded-lg border p-4 text-center",
                  resolvedTheme === 'dark'
                    ? "border-red-500/50 bg-red-500/10"
                    : "border-red-300 bg-red-50"
                )}>
                  <p className={cn(
                    "text-sm",
                    resolvedTheme === 'dark' ? "text-red-400" : "text-red-600"
                  )}>
                    At least one blocker is required when task status is Blocked
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {formData.blockers.map((blocker, index) => (
                    <div key={blocker.id} className={cn(
                      "rounded-lg border p-4",
                      resolvedTheme === 'dark'
                        ? "border-slate-800 bg-slate-900/30"
                        : "border-slate-200 bg-white shadow-sm"
                    )}>
                      <div className="flex items-start justify-between mb-3">
                        <span className={cn(
                          "text-sm font-medium",
                          resolvedTheme === 'dark' ? "text-slate-400" : "text-slate-600"
                        )}>Blocker {index + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeBlocker(blocker.id)}
                          className={cn(
                            resolvedTheme === 'dark'
                              ? "text-slate-500 hover:text-red-400 hover:bg-red-400/10"
                              : "text-slate-400 hover:text-red-600 hover:bg-red-50"
                          )}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <label className={cn(
                            "text-xs mb-2 block",
                            resolvedTheme === 'dark' ? "text-slate-500" : "text-slate-600"
                          )}>Title *</label>
                          <Input
                            value={blocker.title}
                            onChange={(e) => updateBlocker(blocker.id, 'title', e.target.value)}
                            placeholder="Blocker title"
                            className={cn(
                              resolvedTheme === 'dark'
                                ? "bg-slate-800/50 border-slate-700 text-slate-200"
                                : "bg-slate-50 border-slate-300 text-slate-900",
                              !blocker.title && "border-red-500/50"
                            )}
                          />
                        </div>
                        <div>
                          <label className={cn(
                            "text-xs mb-2 block",
                            resolvedTheme === 'dark' ? "text-slate-500" : "text-slate-600"
                          )}>Description *</label>
                          <Textarea
                            value={blocker.description}
                            onChange={(e) => updateBlocker(blocker.id, 'description', e.target.value)}
                            placeholder="Describe the blocker"
                            rows={1}
                            className={cn(
                              "resize-none",
                              resolvedTheme === 'dark'
                                ? "bg-slate-800/50 border-slate-700 text-slate-200"
                                : "bg-slate-50 border-slate-300 text-slate-900",
                              !blocker.description && "border-red-500/50"
                            )}
                          />
                        </div>
                        <div>
                          <label className={cn(
                            "text-xs mb-2 block",
                            resolvedTheme === 'dark' ? "text-slate-500" : "text-slate-600"
                          )}>Severity *</label>
                          <Select
                            value={blocker.severity}
                            onValueChange={(value) => updateBlocker(blocker.id, 'severity', value)}
                          >
                            <SelectTrigger className={cn(
                              resolvedTheme === 'dark'
                                ? "bg-slate-800/50 border-slate-700 text-slate-200"
                                : "bg-slate-50 border-slate-300 text-slate-900",
                              !blocker.severity && "border-red-500/50"
                            )}>
                              <SelectValue placeholder="Select" />
                            </SelectTrigger>
                            <SelectContent className={cn(
                              resolvedTheme === 'dark'
                                ? "bg-slate-800 border-slate-700"
                                : "bg-white border-slate-200"
                            )}>
                              <SelectItem value="low" className="text-green-600 dark:text-green-400">Low</SelectItem>
                              <SelectItem value="medium" className="text-amber-600 dark:text-amber-400">Medium</SelectItem>
                              <SelectItem value="high" className="text-red-600 dark:text-red-400">High</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tomorrow's Focus */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                <ArrowRight className={cn(
                  "h-4 w-4",
                  resolvedTheme === 'dark' ? "text-purple-400" : "text-purple-600"
                )} />
              </div>
              <h2 className={cn(
                "text-xl font-semibold",
                resolvedTheme === 'dark' ? "text-slate-200" : "text-slate-900"
              )}>Tomorrow's Focus</h2>
              <span className={cn(
                "text-xs",
                resolvedTheme === 'dark' ? "text-red-400" : "text-red-600"
              )}>* Required (min 10 characters)</span>
            </div>

            <Textarea
              value={formData.tomorrowFocus}
              onChange={(e) => setFormData(prev => ({ ...prev, tomorrowFocus: e.target.value }))}
              placeholder="What will you work on tomorrow? Be specific and avoid N/A or placeholder text."
              rows={4}
              className={cn(
                "resize-none",
                resolvedTheme === 'dark'
                  ? "bg-slate-900/50 border-slate-800 text-slate-200 placeholder:text-slate-600"
                  : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400",
                (!formData.tomorrowFocus || formData.tomorrowFocus.length < 10) && "border-red-500/50"
              )}
            />
            <p className={cn(
              "text-xs",
              resolvedTheme === 'dark' ? "text-slate-500" : "text-slate-500"
            )}>
              {formData.tomorrowFocus.length}/10 characters minimum
            </p>
          </div>

          {/* Actions */}
          <div className={cn(
            "flex items-center justify-between pt-4 border-t",
            resolvedTheme === 'dark' ? "border-slate-800" : "border-slate-200"
          )}>
            <div className={cn(
              "flex items-center gap-2 text-sm",
              resolvedTheme === 'dark' ? "text-slate-500" : "text-slate-500"
            )}>
              <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
              Autosaved 2m ago
            </div>
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleSaveDraft}
                disabled={isSubmitting}
                className={cn(
                  resolvedTheme === 'dark'
                    ? "border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-slate-100"
                    : "border-slate-300 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                Save Draft
              </Button>
              <Button
                type="submit"
                disabled={isSubmitDisabled}
                className={cn(
                  "bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-medium px-8",
                  isSubmitDisabled && "opacity-50 cursor-not-allowed"
                )}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : isSubmitDisabled ? (
                  <>
                    <Lock className="mr-2 h-4 w-4" />
                    Fix Errors to Submit
                  </>
                ) : (
                  <>
                    {isEditMode ? 'Update Report' : 'Submit Report'}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
