import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Loader2,
  User,
  Building2,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  AlertTriangle,
  FileText,
  Target,
  AlertCircle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api';

interface WSR {
  id: string;
  weekStartDate: string;
  weekEndDate: string;
  achievements: string;
  challenges: string;
  nextWeekPlan: string;
  blockers: string | null;
  blockerSeverity: string | null;
  notes: string | null;
  reportStatus: string;
  submittedAt: string;
  reviewedAt: string | null;
  reviewNote: string | null;
  isLocked: boolean;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    department: string;
  };
  reviewedBy?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export default function WSRDetail() {
  const { id } = useParams<{ id: string }>();
  const [wsr, setWsr] = useState<WSR | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [reviewNote, setReviewNote] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);

  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const isAdmin = user?.role === 'admin';
  const canApprove = isAdmin && wsr?.reportStatus === 'submitted';

  useEffect(() => {
    if (id) {
      fetchWSR();
    }
  }, [id]);

  const fetchWSR = async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.get<{ success: boolean; data: WSR }>(`/wsr/${id}`);

      if (response.success) {
        setWsr(response.data);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to fetch WSR',
        variant: 'destructive',
      });
      navigate('/wsr');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!wsr) return;

    setIsApproving(true);
    try {
      const response = await apiClient.put<{ success: boolean; data: WSR }>(`/wsr/${wsr.id}/approve`, {
        reviewNote: reviewNote.trim() || undefined,
      });

      if (response.success) {
        toast({
          title: 'WSR Approved',
          description: 'The weekly status report has been approved successfully',
        });
        fetchWSR(); // Refresh data
        setReviewNote('');
      }
    } catch (error: any) {
      toast({
        title: 'Approval Failed',
        description: error.message || 'Failed to approve WSR',
        variant: 'destructive',
      });
    } finally {
      setIsApproving(false);
    }
  };

  const handleReject = async () => {
    if (!wsr) return;

    if (!reviewNote.trim()) {
      toast({
        title: 'Review Note Required',
        description: 'Please provide a reason for rejection',
        variant: 'destructive',
      });
      return;
    }

    setIsRejecting(true);
    try {
      const response = await apiClient.put<{ success: boolean; data: WSR }>(`/wsr/${wsr.id}/reject`, {
        reviewNote: reviewNote.trim(),
      });

      if (response.success) {
        toast({
          title: 'WSR Rejected',
          description: 'The weekly status report has been rejected',
        });
        fetchWSR(); // Refresh data
        setReviewNote('');
        setShowRejectForm(false);
      }
    } catch (error: any) {
      toast({
        title: 'Rejection Failed',
        description: error.message || 'Failed to reject WSR',
        variant: 'destructive',
      });
    } finally {
      setIsRejecting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      submitted: { variant: 'default', icon: FileText },
      approved: { variant: 'success', icon: CheckCircle2 },
      rejected: { variant: 'destructive', icon: XCircle },
      draft: { variant: 'secondary', icon: FileText },
    };

    const config = variants[status] || variants.submitted;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="capitalize">
        <Icon className="mr-1 h-3 w-3" />
        {status}
      </Badge>
    );
  };

  const getSeverityBadge = (severity: string) => {
    const variants: Record<string, string> = {
      low: 'secondary',
      medium: 'default',
      high: 'destructive',
      critical: 'destructive',
    };

    return (
      <Badge variant={variants[severity] as any} className="capitalize">
        {severity}
      </Badge>
    );
  };

  const formatWeek = (startDate: string, endDate: string) => {
    const start = new Date(startDate).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    const end = new Date(endDate).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return `${start} - ${end}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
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

  if (!wsr) {
    return (
      <div className="container py-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>WSR not found</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container max-w-5xl py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              title="Go back"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/wsr')}
            >
              View All WSRs
            </Button>
          </div>
          <div>
            <h1 className="text-3xl font-bold">Weekly Status Report</h1>
            <p className="text-muted-foreground mt-1">
              Week: {formatWeek(wsr.weekStartDate, wsr.weekEndDate)}
            </p>
          </div>
        </div>
        {getStatusBadge(wsr.reportStatus)}
      </div>

      {/* Employee Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Employee Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Name</p>
              <p className="font-medium">{wsr.user.name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Email</p>
              <p className="font-medium">{wsr.user.email}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Department</p>
              <p className="font-medium flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                {wsr.user.department}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Role</p>
              <p className="font-medium capitalize">{wsr.user.role}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Achievements */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            Achievements
          </CardTitle>
          <CardDescription>What was accomplished this week</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="whitespace-pre-wrap text-sm">{wsr.achievements}</div>
        </CardContent>
      </Card>

      {/* Challenges */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-yellow-600" />
            Challenges
          </CardTitle>
          <CardDescription>Challenges faced during the week</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="whitespace-pre-wrap text-sm">{wsr.challenges}</div>
        </CardContent>
      </Card>

      {/* Next Week Plan */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-blue-600" />
            Next Week Plan
          </CardTitle>
          <CardDescription>Plans for the upcoming week</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="whitespace-pre-wrap text-sm">{wsr.nextWeekPlan}</div>
        </CardContent>
      </Card>

      {/* Blockers (if any) */}
      {wsr.blockers && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-destructive" />
              Blockers
            </CardTitle>
            <CardDescription className="flex items-center gap-2">
              Severity: {wsr.blockerSeverity && getSeverityBadge(wsr.blockerSeverity)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="whitespace-pre-wrap text-sm">{wsr.blockers}</div>
          </CardContent>
        </Card>
      )}

      {/* Additional Notes (if any) */}
      {wsr.notes && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Additional Notes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="whitespace-pre-wrap text-sm">{wsr.notes}</div>
          </CardContent>
        </Card>
      )}

      {/* Review Information (if reviewed) */}
      {wsr.reviewedAt && (
        <Card>
          <CardHeader>
            <CardTitle>Review Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Reviewed At</p>
              <p className="font-medium">{formatDate(wsr.reviewedAt)}</p>
            </div>
            {wsr.reviewNote && (
              <div>
                <p className="text-sm text-muted-foreground">Review Note</p>
                <div className="mt-2 p-3 rounded-lg bg-muted">
                  <p className="text-sm">{wsr.reviewNote}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Admin Actions */}
      {canApprove && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle>Admin Actions</CardTitle>
            <CardDescription>
              Review and approve or reject this WSR
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Review Note */}
            <div className="space-y-2">
              <Label htmlFor="reviewNote">
                Review Note {showRejectForm && <span className="text-destructive">*</span>}
              </Label>
              <Textarea
                id="reviewNote"
                placeholder={showRejectForm ? "Provide reason for rejection..." : "Optional feedback for the employee..."}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                rows={3}
                className="resize-none"
              />
              {showRejectForm && (
                <p className="text-xs text-muted-foreground">
                  Review note is required when rejecting a WSR
                </p>
              )}
            </div>

            <Separator />

            {/* Action Buttons */}
            {!showRejectForm ? (
              <div className="flex gap-3">
                <Button
                  onClick={handleApprove}
                  disabled={isApproving}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  {isApproving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Approving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Approve WSR
                    </>
                  )}
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setShowRejectForm(true)}
                  className="flex-1"
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  Reject WSR
                </Button>
              </div>
            ) : (
              <div className="flex gap-3">
                <Button
                  variant="destructive"
                  onClick={handleReject}
                  disabled={isRejecting || !reviewNote.trim()}
                  className="flex-1"
                >
                  {isRejecting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Rejecting...
                    </>
                  ) : (
                    <>
                      <XCircle className="mr-2 h-4 w-4" />
                      Confirm Rejection
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowRejectForm(false);
                    setReviewNote('');
                  }}
                  disabled={isRejecting}
                >
                  Cancel
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Metadata */}
      <Card>
        <CardHeader>
          <CardTitle>Report Metadata</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Submitted At</p>
              <p className="font-medium">{formatDate(wsr.submittedAt)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Status</p>
              <p className="font-medium capitalize">{wsr.reportStatus}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Editable</p>
              <p className="font-medium">{wsr.isLocked ? 'No (Locked)' : 'Yes'}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
