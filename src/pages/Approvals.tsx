import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api';
import { cn } from '@/lib/utils';
import {
  Search,
  FileText,
  Calendar,
  Clock,
  User,
  Eye,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

interface Report {
  id: string;
  type: 'DSR' | 'WSR';
  date: string;
  weekStartDate?: string;
  weekEndDate?: string;
  reportStatus: string;
  submittedAt: string;
  createdAt: string;
  reviewedAt?: string;
  user: {
    id: string;
    name: string;
    email: string;
    department: string;
    role: string;
  };
  // DSR specific
  tasks?: Array<{
    title: string;
    description: string;
    status: string;
  }>;
  tomorrowFocus?: string;
  // WSR specific
  achievements?: string;
  challenges?: string;
  nextWeekPlan?: string;
}

export default function Approvals() {
  const { toast } = useToast();
  const { user } = useAuth();
  const { resolvedTheme } = useTheme();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('pending');
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch reports based on active tab
  useEffect(() => {
    fetchReports();
  }, [activeTab]);

  const fetchReports = async () => {
    setIsLoading(true);
    setError(null);
    setReports([]); // Clear current reports while loading

    try {
      if (activeTab === 'pending') {
        await fetchPendingReports();
      } else {
        await fetchApprovedReports();
      }
    } catch (error: any) {
      console.error('Error fetching reports:', error);
      setError(error.message || 'Failed to load reports');
      toast({
        title: 'Error',
        description: 'Failed to load reports',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchPendingReports = async () => {
    // Fetch both DSRs and WSRs from review queue
    const [dsrResponse, wsrResponse] = await Promise.all([
      apiClient.get('/dsr/review-queue'),
      apiClient.get('/wsr/review-queue'),
    ]);

    const allReports: Report[] = [];

    // Process DSRs
    if (dsrResponse.success && dsrResponse.data) {
      const dsrs = Array.isArray(dsrResponse.data) ? dsrResponse.data : [];
      const submittedDSRs = dsrs.map((dsr: any) => ({
        ...dsr,
        type: 'DSR' as const,
      }));
      allReports.push(...submittedDSRs);
    }

    // Process WSRs
    if (wsrResponse.success && wsrResponse.data) {
      const wsrs = Array.isArray(wsrResponse.data) ? wsrResponse.data : [];
      const submittedWSRs = wsrs.map((wsr: any) => ({
        ...wsr,
        type: 'WSR' as const,
      }));
      allReports.push(...submittedWSRs);
    }

    // Sort by submission date (newest first)
    allReports.sort((a, b) =>
      new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );

    setReports(allReports);
  };

  const fetchApprovedReports = async () => {
    // Fetch all DSRs and WSRs (Admins/HR can typically see all)
    // We filter for 'approved' status on the client side if the API returns all
    const [dsrResponse, wsrResponse] = await Promise.all([
      apiClient.get('/dsr'),
      apiClient.get('/wsr'),
    ]);

    const allReports: Report[] = [];

    // Process DSRs
    if (dsrResponse.success && dsrResponse.data) {
      const dsrs = Array.isArray(dsrResponse.data) ? dsrResponse.data : [];
      const approvedDSRs = dsrs
        .filter((dsr: any) => dsr.reportStatus === 'approved')
        .map((dsr: any) => ({
          ...dsr,
          type: 'DSR' as const,
        }));
      allReports.push(...approvedDSRs);
    }

    // Process WSRs
    if (wsrResponse.success && wsrResponse.data) {
      const wsrs = Array.isArray(wsrResponse.data) ? wsrResponse.data : [];
      const approvedWSRs = wsrs
        .filter((wsr: any) => wsr.reportStatus === 'approved')
        .map((wsr: any) => ({
          ...wsr,
          type: 'WSR' as const,
        }));
      allReports.push(...approvedWSRs);
    }

    // Sort by reviewedAt date if available, else submittedAt
    allReports.sort((a, b) => {
      const dateA = a.reviewedAt || a.submittedAt;
      const dateB = b.reviewedAt || b.submittedAt;
      return new Date(dateB).getTime() - new Date(dateA).getTime();
    });

    setReports(allReports);
  };

  const filteredReports = reports.filter((report) =>
    report.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    report.user.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
    report.user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const dsrReports = filteredReports.filter((r) => r.type === 'DSR');
  const wsrReports = filteredReports.filter((r) => r.type === 'WSR');

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    return formatDate(dateString);
  };

  const getReportPreview = (report: Report): string => {
    if (report.type === 'DSR') {
      if (report.tasks && report.tasks.length > 0) {
        return report.tasks
          .slice(0, 2)
          .map(task => task.title)
          .join(', ') + (report.tasks.length > 2 ? '...' : '');
      }
      return 'No tasks recorded';
    } else {
      return report.achievements?.substring(0, 100) + '...' || 'No content';
    }
  };

  const handleViewDetails = (report: Report) => {
    if (report.type === 'DSR') {
      navigate(`/dsr/${report.id}`);
    } else {
      navigate(`/wsr/${report.id}`);
    }
  };

  const ReportCard = ({ report }: { report: Report }) => (
    <Card className={cn(
      "card-hover transition-all duration-200",
      resolvedTheme === 'dark'
        ? 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
        : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-md'
    )}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback className={cn(
                "font-semibold",
                resolvedTheme === 'dark'
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-slate-100 text-slate-700'
              )}>
                {report.user.name.split(' ').map((n) => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-base font-semibold">{report.user.name}</CardTitle>
              <CardDescription className="flex items-center gap-1.5 text-xs">
                <User className="h-3 w-3" />
                {report.user.department}
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {report.type === 'DSR' ? (
              <div className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg",
                resolvedTheme === 'dark'
                  ? 'bg-blue-900/30 text-blue-400'
                  : 'bg-blue-100 text-blue-600'
              )}>
                <FileText className="h-4 w-4" />
              </div>
            ) : (
              <div className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg",
                resolvedTheme === 'dark'
                  ? 'bg-purple-900/30 text-purple-400'
                  : 'bg-purple-100 text-purple-600'
              )}>
                <Calendar className="h-4 w-4" />
              </div>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
            <Calendar className="h-3 w-3" />
            {report.type === 'DSR'
              ? formatDate(report.date)
              : `${formatDate(report.weekStartDate!)} - ${formatDate(report.weekEndDate!)}`
            }
            <span className="mx-1">•</span>
            <Clock className="h-3 w-3" />
            {formatDateTime(report.submittedAt)}
          </div>
          <p className="text-sm line-clamp-2 text-muted-foreground">
            {getReportPreview(report)}
          </p>
        </div>

        {/* Status Badge */}
        <div className="flex items-center gap-2">
          {report.reportStatus === 'submitted' ? (
            <Badge className={cn(
              "text-xs font-medium",
              resolvedTheme === 'dark'
                ? 'bg-yellow-900/30 text-yellow-400 border-yellow-800'
                : 'bg-yellow-100 text-yellow-700 border-yellow-200'
            )}>
              <Clock className="h-3 w-3 mr-1" />
              Pending Review
            </Badge>
          ) : (
            <Badge className={cn(
              "text-xs font-medium",
              resolvedTheme === 'dark'
                ? 'bg-green-900/30 text-green-400 border-green-800'
                : 'bg-green-100 text-green-700 border-green-200'
            )}>
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Approved
            </Badge>
          )}

          {report.tasks && report.tasks.length > 0 && (
            <Badge variant="outline" className="text-xs">
              {report.tasks.length} {report.tasks.length === 1 ? 'task' : 'tasks'}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2 pt-2 border-t">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => handleViewDetails(report)}
          >
            <Eye className="mr-2 h-4 w-4" />
            View Details
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Approvals"
        description={
          activeTab === 'pending'
            ? `${reports.length} report${reports.length !== 1 ? 's' : ''} pending your review`
            : 'View history of approved reports'
        }
      />

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        {/* Search */}
        <div className="relative max-w-sm w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, department, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            disabled={isLoading}
          />
        </div>

        {/* Tab Switcher */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full sm:w-auto">
          <TabsList className="grid w-full grid-cols-2 sm:w-[300px]">
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Loading reports...</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && !isLoading && (
        <Card className="border-destructive">
          <CardContent className="py-8">
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center">
                <AlertCircle className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Failed to Load Reports</h3>
                <p className="text-sm text-muted-foreground mb-4">{error}</p>
                <Button onClick={fetchReports} variant="outline" size="sm">
                  Try Again
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Content Tabs (All/DSR/WSR) */}
      {!isLoading && !error && (
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">
              All ({filteredReports.length})
            </TabsTrigger>
            <TabsTrigger value="dsr">
              DSR ({dsrReports.length})
            </TabsTrigger>
            <TabsTrigger value="wsr">
              WSR ({wsrReports.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-6">
            {filteredReports.length === 0 ? (
              <EmptyState
                icon={activeTab === 'pending' ? CheckCircle2 : FileText}
                title={searchQuery ? 'No matching reports' : (activeTab === 'pending' ? 'All caught up!' : 'No approved reports')}
                description={
                  searchQuery
                    ? 'Try adjusting your search query'
                    : (activeTab === 'pending' ? 'There are no reports pending your approval.' : 'You haven\'t approved any reports yet.')
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredReports.map((report) => (
                  <ReportCard key={`${report.type}-${report.id}`} report={report} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="dsr" className="mt-6">
            {dsrReports.length === 0 ? (
              <EmptyState
                icon={FileText}
                title={searchQuery ? 'No matching DSRs' : 'No DSRs found'}
                description={
                  searchQuery
                    ? 'Try adjusting your search query'
                    : 'No daily status reports found in this section.'
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {dsrReports.map((report) => (
                  <ReportCard key={`DSR-${report.id}`} report={report} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="wsr" className="mt-6">
            {wsrReports.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title={searchQuery ? 'No matching WSRs' : 'No WSRs found'}
                description={
                  searchQuery
                    ? 'Try adjusting your search query'
                    : 'No weekly status reports found in this section.'
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {wsrReports.map((report) => (
                  <ReportCard key={`WSR-${report.id}`} report={report} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
