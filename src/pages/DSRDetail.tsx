import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Loader2,
  FileText,
  ArrowLeft,
  Calendar,
  User,
  Building2,
  CheckCircle,
  XCircle,
  Clock,
  Printer,
  Download,
  CheckCircle2,
  AlertCircle,
  FolderOpen
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api';
import { cn } from '@/lib/utils';

interface Task {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in-progress' | 'completed' | 'blocked';
  timeSpent?: number;
  project?: string;
  ticketId?: string;
}

interface DSR {
  id: string;
  date: string;
  tasks: Task[];
  blockers?: Array<{
    title: string;
    description: string;
    severity: string;
  }>;
  tomorrowFocus: string;
  reportStatus: string;
  submittedAt: string;
  createdAt: string;
  reviewedAt?: string;
  reviewNote?: string;
  user: {
    name: string;
    email: string;
    department: string;
    role: string;
  };
  reviewedBy?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };

}

export default function DSRDetail() {
  const [dsr, setDsr] = useState<DSR | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [reviewNote, setReviewNote] = useState('');
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const { resolvedTheme } = useTheme();

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (id) {
      fetchDSR();
    }
  }, [id]);

  const fetchDSR = async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.get<{ success: boolean; data: DSR }>(`/dsr/${id}`);

      if (response.success) {
        setDsr(response.data);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to fetch DSR details',
        variant: 'destructive',
      });
      navigate('/dsr');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!dsr) return;

    setIsProcessing(true);
    try {
      const response = await apiClient.put<{ success: boolean; data: DSR }>(`/dsr/${dsr.id}/approve`, {
        reviewNote: reviewNote.trim() || undefined,
      });

      if (response.success) {
        toast({
          title: 'DSR Approved',
          description: 'The DSR has been approved successfully',
        });
        fetchDSR(); // Refresh data
        setReviewNote('');
      }
    } catch (error: any) {
      toast({
        title: 'Approval Failed',
        description: error.message || 'Failed to approve DSR',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!dsr) return;

    if (!reviewNote.trim()) {
      toast({
        title: 'Review Note Required',
        description: 'Please provide a reason for rejection',
        variant: 'destructive',
      });
      return;
    }

    setIsProcessing(true);
    try {
      const response = await apiClient.put<{ success: boolean; data: DSR }>(`/dsr/${dsr.id}/reject`, {
        reviewNote: reviewNote.trim(),
      });

      if (response.success) {
        toast({
          title: 'DSR Rejected',
          description: 'The DSR has been rejected',
        });
        fetchDSR(); // Refresh data
        setReviewNote('');
      }
    } catch (error: any) {
      toast({
        title: 'Rejection Failed',
        description: error.message || 'Failed to reject DSR',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: any; className: string }> = {
      submitted: {
        variant: 'default',
        className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800'
      },
      approved: {
        variant: 'default',
        className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800'
      },
      rejected: {
        variant: 'default',
        className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800'
      },
      draft: {
        variant: 'default',
        className: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400 border-gray-200 dark:border-gray-800'
      },
    };

    const statusConfig = config[status] || config.submitted;

    return (
      <Badge variant={statusConfig.variant} className={cn("capitalize font-medium", statusConfig.className)}>
        {status}
      </Badge>
    );
  };

  const getTaskStatusBadge = (status: string) => {
    const config: Record<string, { label: string; className: string }> = {
      completed: { label: 'Completed', className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
      'in-progress': { label: 'In Progress', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
      pending: { label: 'Pending', className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
      blocked: { label: 'Blocked', className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
    };

    const statusConfig = config[status] || config.pending;

    return (
      <Badge variant="outline" className={cn("text-xs font-medium", statusConfig.className)}>
        {statusConfig.label}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const calculateTotalHours = () => {
    if (!dsr?.tasks) return 0;
    return dsr.tasks.reduce((total, task) => total + (task.timeSpent || 0), 0).toFixed(1);
  };

  const getQuarter = (date: string) => {
    const month = new Date(date).getMonth();
    return `Quarter ${Math.floor(month / 3) + 1}, Week ${Math.ceil(new Date(date).getDate() / 7)}`;
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    toast({
      title: 'Export Feature',
      description: 'Export functionality will be available soon',
    });
  };

  if (isLoading) {
    return (
      <div className="container py-8">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (!dsr) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">DSR Not Found</h3>
            <p className="text-muted-foreground mb-4">
              The requested DSR could not be found
            </p>
            <div className="flex gap-2">
              <Button onClick={() => navigate(-1)} variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Go Back
              </Button>
              <Button onClick={() => navigate('/dsr')}>
                View All DSRs
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={cn(
      "flex flex-col h-screen",
      resolvedTheme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    )}>
      {/* Sticky Header */}
      <div className={cn(
        "sticky top-0 z-50 border-b",
        resolvedTheme === 'dark'
          ? 'bg-slate-950/95 backdrop-blur border-slate-800'
          : 'bg-white/95 backdrop-blur border-slate-200'
      )}>
        <div className="container max-w-7xl py-4">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(-1)}
              className="h-8 px-2"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back
            </Button>
            <span>/</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/dsr')}
              className="h-8 px-2"
            >
              DSR Management
            </Button>
            <span>/</span>
            <span className="text-foreground font-medium">Review Report</span>
          </div>

          {/* Title and Actions */}
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold">Daily Status Report</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Reviewing submission for {formatDate(dsr?.date || new Date().toISOString())}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handlePrint}>
                <Printer className="h-4 w-4 mr-2" />
                Print
              </Button>
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-hidden">
        <div className="container max-w-7xl h-full">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full py-6">
            {/* Left Column - Scrollable */}
            <div className="lg:col-span-2 overflow-y-auto pr-2 space-y-6 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700 scrollbar-track-transparent">
              {/* Report Content Card */}
              <Card className={cn(
                resolvedTheme === 'dark'
                  ? 'bg-slate-900/50 border-slate-800'
                  : 'bg-white border-slate-200'
              )}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                        <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
                      </div>
                      <div>
                        <CardTitle>Report Content</CardTitle>
                        <CardDescription>TASKS & ACCOMPLISHMENTS</CardDescription>
                      </div>
                    </div>
                    <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800">
                      On Track
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Project Overview */}
                  <div>
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                      PROJECT OVERVIEW
                    </h3>
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                      <FolderOpen className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="font-medium">Internal Infrastructure Migration</p>
                        <p className="text-sm text-muted-foreground">Code: INFRA-2026</p>
                      </div>
                    </div>
                  </div>

                  {/* Work Log */}
                  <div>
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                      WORK LOG
                    </h3>
                    <div className="space-y-3">
                      {dsr?.tasks && dsr.tasks.length > 0 ? (
                        dsr.tasks.map((task, index) => (
                          <div
                            key={task.id}
                            className={cn(
                              "p-4 rounded-lg border",
                              resolvedTheme === 'dark'
                                ? 'bg-slate-800/50 border-slate-700'
                                : 'bg-slate-50 border-slate-200'
                            )}
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-start gap-3 flex-1">
                                <div className={cn(
                                  "flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold",
                                  resolvedTheme === 'dark'
                                    ? 'bg-slate-700 text-slate-300'
                                    : 'bg-slate-200 text-slate-700'
                                )}>
                                  {index + 1}
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <h4 className="font-semibold">{task.title}</h4>
                                    {getTaskStatusBadge(task.status)}
                                    {task.ticketId && (
                                      <Badge variant="outline" className="text-xs">
                                        Ticket: {task.ticketId}
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="text-sm text-muted-foreground">{task.description}</p>
                                  {task.timeSpent && (
                                    <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                                      <Clock className="h-3 w-3" />
                                      {task.timeSpent} Hours
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground">No tasks recorded</p>
                      )}
                    </div>

                    {/* Total Time */}
                    {dsr?.tasks && dsr.tasks.length > 0 && (
                      <div className="mt-4 pt-4 border-t flex items-center justify-between">
                        <span className="text-sm font-medium text-muted-foreground">Total Logged Time</span>
                        <span className="text-2xl font-bold">{calculateTotalHours()} <span className="text-sm text-muted-foreground">hrs</span></span>
                      </div>
                    )}
                  </div>

                  {/* Tomorrow's Focus */}
                  {dsr?.tomorrowFocus && (
                    <div>
                      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                        TOMORROW'S FOCUS
                      </h3>
                      <div className={cn(
                        "p-4 rounded-lg border",
                        resolvedTheme === 'dark'
                          ? 'bg-slate-800/50 border-slate-700'
                          : 'bg-slate-50 border-slate-200'
                      )}>
                        <p className="text-sm whitespace-pre-wrap">{dsr.tomorrowFocus}</p>
                      </div>
                    </div>
                  )}

                  {/* Blockers */}
                  {dsr?.blockers && dsr.blockers.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                        BLOCKERS & CHALLENGES
                      </h3>
                      <div className="space-y-2">
                        {dsr.blockers.map((blocker, index) => (
                          <div
                            key={index}
                            className="p-4 rounded-lg border border-red-200 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10"
                          >
                            <div className="flex items-start justify-between mb-1">
                              <h4 className="font-semibold text-red-900 dark:text-red-400">{blocker.title}</h4>
                              <Badge variant="outline" className="text-xs bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                                {blocker.severity}
                              </Badge>
                            </div>
                            <p className="text-sm text-red-800 dark:text-red-300">{blocker.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Admin Actions Card */}
              {isAdmin && dsr?.reportStatus === 'submitted' && (
                <Card className={cn(
                  "border-2",
                  resolvedTheme === 'dark'
                    ? 'bg-slate-900/50 border-blue-800'
                    : 'bg-white border-blue-200'
                )}>
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                        <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <CardTitle>Admin Actions</CardTitle>
                        <CardDescription>Review and provide feedback for this DSR</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="reviewNote" className="text-sm font-medium">
                        Review Note <span className="text-muted-foreground">(Required only for requesting changes)</span>
                      </Label>
                      <Textarea
                        id="reviewNote"
                        value={reviewNote}
                        onChange={(e) => setReviewNote(e.target.value)}
                        placeholder="Add your review comments here..."
                        rows={4}
                        disabled={isProcessing}
                        className={cn(
                          resolvedTheme === 'dark'
                            ? 'bg-slate-800/50 border-slate-700'
                            : 'bg-slate-50 border-slate-300'
                        )}
                      />
                    </div>

                    <div className="flex gap-3">
                      <Button
                        onClick={handleApprove}
                        disabled={isProcessing}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                      >
                        {isProcessing ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Processing...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Approve DSR
                          </>
                        )}
                      </Button>
                      <Button
                        onClick={handleReject}
                        disabled={isProcessing}
                        variant="outline"
                        className="flex-1 border-slate-300 dark:border-slate-700"
                      >
                        {isProcessing ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Processing...
                          </>
                        ) : (
                          <>
                            <AlertCircle className="mr-2 h-4 w-4" />
                            Request Changes
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Column - Scrollable */}
            <div className="overflow-y-auto pl-2 space-y-6 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700 scrollbar-track-transparent">
              {/* DSR Meta Details */}
              <Card className={cn(
                resolvedTheme === 'dark'
                  ? 'bg-slate-900/50 border-slate-800'
                  : 'bg-white border-slate-200'
              )}>
                <CardHeader>
                  <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                    DSR META DETAILS
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Employee */}
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                      <User className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">EMPLOYEE</p>
                      <p className="font-semibold truncate">{dsr?.user.name}</p>
                      <p className="text-sm text-muted-foreground truncate">{dsr?.user.email}</p>
                    </div>
                  </div>

                  <Separator />

                  {/* Department */}
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                      <Building2 className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">DEPARTMENT</p>
                      <p className="font-semibold">{dsr?.user.department}</p>
                      <p className="text-sm text-muted-foreground capitalize">Admin Team</p>
                    </div>
                  </div>

                  <Separator />

                  {/* Reporting Period */}
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                      <Calendar className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">REPORTING PERIOD</p>
                      <p className="font-semibold">{dsr?.date && formatDate(dsr.date)}</p>
                      <p className="text-sm text-muted-foreground">{dsr?.date && getQuarter(dsr.date)}</p>
                    </div>
                  </div>
                </CardContent>
                <div className={cn(
                  "grid grid-cols-12 gap-4 p-4 border-b text-sm font-medium",
                  resolvedTheme === 'dark'
                    ? "bg-slate-900/50 border-slate-800 text-slate-500"
                    : "bg-slate-50 border-slate-200 text-slate-500"
                )}>
                  <div className="col-span-3">Title</div>
                  <div className="col-span-2">Project</div>
                  <div className="col-span-3">Description</div>
                  <div className="col-span-2">Status</div>
                  <div className="col-span-1">Hours</div>
                  <div className="col-span-1">Ticket</div>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {dsr.tasks.map((task) => (
                    <div key={task.id} className="grid grid-cols-12 gap-4 p-4 text-sm">
                      <div className="col-span-3 font-medium">{task.title}</div>
                      <div className="col-span-2">
                        {task.project ? <Badge variant="outline">{task.project}</Badge> : <span className="text-muted-foreground">-</span>}
                      </div>
                      <div className="col-span-3 text-muted-foreground whitespace-pre-wrap">{task.description}</div>
                      <div className="col-span-2">
                        {getTaskStatusBadge(task.status)}
                      </div>
                      <div className="col-span-1">{task.timeSpent || '-'}</div>
                      <div className="col-span-1 font-mono text-xs">{task.ticketId || '-'}</div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Submission Timeline */}
              <Card className={cn(
                resolvedTheme === 'dark'
                  ? 'bg-slate-900/50 border-slate-800'
                  : 'bg-white border-slate-200'
              )}>
                <CardHeader>
                  <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                    SUBMISSION TIMELINE
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Created */}
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                        <div className="h-2 w-2 rounded-full bg-muted-foreground" />
                      </div>
                      <div className="w-px h-8 bg-border" />
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="font-medium">Created</p>
                      <p className="text-sm text-muted-foreground">Draft version started</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {dsr?.createdAt && formatTime(dsr.createdAt)}
                      </p>
                    </div>
                  </div>

                  {/* Submitted */}
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <div className="h-8 w-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                        <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                      </div>
                      {dsr?.reportStatus !== 'submitted' && <div className="w-px h-8 bg-border" />}
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="font-medium">Submitted</p>
                      <p className="text-sm text-muted-foreground">Sent for manager review</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {dsr?.submittedAt && formatTime(dsr.submittedAt)}
                      </p>
                    </div>
                  </div>

                  {/* Review Status */}
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <div className={cn(
                        "h-8 w-8 rounded-full flex items-center justify-center",
                        dsr?.reportStatus === 'approved'
                          ? 'bg-green-100 dark:bg-green-900/30'
                          : dsr?.reportStatus === 'rejected'
                            ? 'bg-red-100 dark:bg-red-900/30'
                            : 'bg-yellow-100 dark:bg-yellow-900/30'
                      )}>
                        {dsr?.reportStatus === 'approved' ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                        ) : dsr?.reportStatus === 'rejected' ? (
                          <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                        ) : (
                          <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                        )}
                      </div>
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="font-medium">
                        {dsr?.reportStatus === 'approved'
                          ? 'Approved'
                          : dsr?.reportStatus === 'rejected'
                            ? 'Rejected'
                            : 'Review Pending'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {dsr?.reportStatus === 'submitted' ? 'Waiting for approval' : 'Review completed'}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {dsr?.reportStatus === 'submitted' ? 'Current' : dsr?.reviewedAt && formatTime(dsr.reviewedAt)}
                      </p>
                    </div>
                  </div>

                  <Separator />

                  {/* Status Badge */}
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm font-medium text-muted-foreground">Status</span>
                    {dsr?.reportStatus && getStatusBadge(dsr.reportStatus)}
                  </div>
                </CardContent>
              </Card>

              {/* Review Note (if exists) */}
              {dsr?.reviewNote && (
                <Card className={cn(
                  resolvedTheme === 'dark'
                    ? 'bg-slate-900/50 border-slate-800'
                    : 'bg-white border-slate-200'
                )}>
                  <CardHeader>
                    <CardTitle className="text-sm font-semibold">Review Feedback</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={cn(
                      "p-3 rounded-lg text-sm",
                      resolvedTheme === 'dark'
                        ? 'bg-slate-800/50'
                        : 'bg-slate-50'
                    )}>
                      {dsr.reviewNote}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
