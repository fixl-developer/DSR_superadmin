import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  FileText,
  Plus,
  Eye,
  Calendar,
  LayoutGrid,
  List,
  Search,
  User,
  Building2,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api';
import { cn } from '@/lib/utils';

interface DSR {
  id: string;
  date: string;
  tasks?: Array<{
    title: string;
    description: string;
    status: string;
  }>;
  tomorrowFocus?: string;
  reportStatus: string;
  submittedAt: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    department: string;
    role: string;
  };
}

interface Department {
  id: string;
  name: string;
}

type ViewMode = 'card' | 'list';

export default function DSRList() {
  const [dsrs, setDsrs] = useState<DSR[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('card');
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const { user } = useAuth();
  const { resolvedTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const endpoint = isAdmin ? '/dsr' : '/dsr/my';
      const [dsrRes, deptRes] = await Promise.all([
        apiClient.get<{ success: boolean; data: DSR[] }>(endpoint),
        apiClient.get<{ success: boolean; data: Department[] }>('/departments')
      ]);

      if (dsrRes.success) {
        const dsrData = Array.isArray(dsrRes.data) ? dsrRes.data : [];
        dsrData.sort((a, b) =>
          new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
        );
        setDsrs(dsrData);
      }

      if (deptRes.success && Array.isArray(deptRes.data)) {
        setDepartments(deptRes.data);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to fetch data',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Filter DSRs
  const filteredDsrs = dsrs.filter((dsr) => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      dsr.user.name.toLowerCase().includes(searchLower) ||
      dsr.user.department.toLowerCase().includes(searchLower) ||
      dsr.user.email.toLowerCase().includes(searchLower) ||
      formatDate(dsr.date).toLowerCase().includes(searchLower);

    const matchesDepartment = departmentFilter === 'all' || dsr.user.department === departmentFilter;

    return matchesSearch && matchesDepartment;
  });

  // Group by status
  const approvedDsrs = filteredDsrs.filter(dsr => dsr.reportStatus === 'approved');
  const rejectedDsrs = filteredDsrs.filter(dsr => dsr.reportStatus === 'rejected');
  const submittedDsrs = filteredDsrs.filter(dsr => dsr.reportStatus === 'submitted');
  const allDsrs = filteredDsrs;

  const getStatusBadge = (status: string) => {
    const config: Record<string, { className: string }> = {
      submitted: {
        className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800'
      },
      approved: {
        className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800'
      },
      rejected: {
        className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800'
      },
      draft: {
        className: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400 border-gray-200 dark:border-gray-800'
      },
    };

    const statusConfig = config[status] || config.submitted;

    return (
      <Badge variant="outline" className={cn("capitalize font-medium", statusConfig.className)}>
        {status}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDate(dateString);
  };

  const getTaskSummary = (dsr: DSR): string => {
    if (dsr.tasks && dsr.tasks.length > 0) {
      const completedCount = dsr.tasks.filter(t => t.status === 'completed').length;
      return `${completedCount}/${dsr.tasks.length} tasks completed`;
    }
    return 'No tasks';
  };

  // Card View Component
  const DSRCard = ({ dsr }: { dsr: DSR }) => (
    <Card
      className={cn(
        "cursor-pointer transition-all duration-200 hover:shadow-lg",
        resolvedTheme === 'dark'
          ? 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
          : 'bg-white border-slate-200 hover:border-slate-300'
      )}
      onClick={() => navigate(`/dsr/${dsr.id}`)}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback className={cn(
                "font-semibold text-sm",
                resolvedTheme === 'dark'
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-slate-100 text-slate-700'
              )}>
                {dsr.user.name.split(' ').map((n) => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-base font-semibold">{dsr.user.name}</CardTitle>
              <CardDescription className="flex items-center gap-1.5 text-xs">
                <Building2 className="h-3 w-3" />
                {dsr.user.department}
              </CardDescription>
            </div>
          </div>
          {getStatusBadge(dsr.reportStatus)}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Date */}
        <div className="flex items-center gap-2 text-sm">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">{formatDate(dsr.date)}</span>
          <span className="text-muted-foreground">•</span>
          <Clock className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground text-xs">{formatDateTime(dsr.submittedAt)}</span>
        </div>

        {/* Task Summary */}
        <div className={cn(
          "p-3 rounded-lg text-sm",
          resolvedTheme === 'dark'
            ? 'bg-slate-800/50'
            : 'bg-slate-50'
        )}>
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
            <span className="font-medium">{getTaskSummary(dsr)}</span>
          </div>
          {dsr.tasks && dsr.tasks.length > 0 && (
            <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
              {dsr.tasks[0].title}
              {dsr.tasks.length > 1 && ` +${dsr.tasks.length - 1} more`}
            </p>
          )}
        </div>

        {/* View Button */}
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/dsr/${dsr.id}`);
          }}
        >
          <Eye className="h-4 w-4 mr-2" />
          View Details
        </Button>
      </CardContent>
    </Card>
  );

  // List View Component
  const DSRListView = ({ dsrs }: { dsrs: DSR[] }) => (
    <div className={cn(
      "rounded-lg border overflow-hidden",
      resolvedTheme === 'dark'
        ? 'border-slate-800'
        : 'border-slate-200'
    )}>
      <Table>
        <TableHeader>
          <TableRow className={cn(
            resolvedTheme === 'dark'
              ? 'bg-slate-900/50 border-slate-800'
              : 'bg-slate-50 border-slate-200'
          )}>
            {isAdmin && <TableHead>Employee</TableHead>}
            {isAdmin && <TableHead>Department</TableHead>}
            <TableHead>Date</TableHead>
            <TableHead>Tasks</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Submitted</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {dsrs.map((dsr) => (
            <TableRow
              key={dsr.id}
              className={cn(
                "cursor-pointer",
                resolvedTheme === 'dark'
                  ? 'hover:bg-slate-800/50'
                  : 'hover:bg-slate-50'
              )}
              onClick={() => navigate(`/dsr/${dsr.id}`)}
            >
              {isAdmin && (
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className={cn(
                        "text-xs font-semibold",
                        resolvedTheme === 'dark'
                          ? 'bg-slate-800 text-slate-300'
                          : 'bg-slate-100 text-slate-700'
                      )}>
                        {dsr.user.name.split(' ').map((n) => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <span>{dsr.user.name}</span>
                  </div>
                </TableCell>
              )}
              {isAdmin && (
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    {dsr.user.department}
                  </div>
                </TableCell>
              )}
              <TableCell>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  {formatDate(dsr.date)}
                </div>
              </TableCell>
              <TableCell>
                <span className="text-sm text-muted-foreground">
                  {getTaskSummary(dsr)}
                </span>
              </TableCell>
              <TableCell>{getStatusBadge(dsr.reportStatus)}</TableCell>
              <TableCell className="text-muted-foreground text-sm">
                {formatDateTime(dsr.submittedAt)}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/dsr/${dsr.id}`);
                  }}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  View
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );

  // Empty State Component
  const EmptyState = ({ title, description }: { title: string; description: string }) => (
    <div className="text-center py-12">
      <div className={cn(
        "h-16 w-16 rounded-full mx-auto mb-4 flex items-center justify-center",
        resolvedTheme === 'dark'
          ? 'bg-slate-800'
          : 'bg-slate-100'
      )}>
        <FileText className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );

  const ReportGrid = ({ items }: { items: DSR[] }) => (
    items.length === 0 ? (
      <Card>
        <CardContent className="py-8">
          <EmptyState
            title={searchQuery ? 'No matching reports' : 'No reports found'}
            description={
              searchQuery
                ? 'Try adjusting your search query'
                : 'No reports found in this category'
            }
          />
        </CardContent>
      </Card>
    ) : viewMode === 'card' ? (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((dsr) => (
          <DSRCard key={dsr.id} dsr={dsr} />
        ))}
      </div>
    ) : (
      <DSRListView dsrs={items} />
    )
  );

  return (
    <div className="container py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">
            {isAdmin ? 'All Daily Status Reports' : 'My Daily Status Reports'}
          </h1>
          <p className="text-muted-foreground mt-2">
            {isAdmin
              ? 'View and manage all employee DSRs'
              : 'View your submitted daily reports'}
          </p>
        </div>
        {!isAdmin && (
          <Button
            onClick={() => navigate('/dsr/today')}
            className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create DSR
          </Button>
        )}
      </div>

      {/* Controls: Search, Filter, View Toggle */}
      <div className="flex flex-col md:flex-row gap-4 items-end md:items-center">
        {/* Search */}
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, department, or date..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            disabled={isLoading}
          />
        </div>

        {/* Department Filter (Admin only) */}
        {isAdmin && (
          <div className="w-full md:w-64">
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger>
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  <SelectValue placeholder="All Departments" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept.id} value={dept.name}>
                    {dept.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* View Toggle */}
        <div className={cn(
          "flex items-center gap-1 p-1 rounded-lg shrink-0",
          resolvedTheme === 'dark'
            ? 'bg-slate-900/50 border border-slate-800'
            : 'bg-slate-100 border border-slate-200'
        )}>
          <Button
            variant={viewMode === 'card' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('card')}
            className="gap-2"
          >
            <LayoutGrid className="h-4 w-4" />
            <span className="hidden sm:inline">Card</span>
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
            className="gap-2"
          >
            <List className="h-4 w-4" />
            <span className="hidden sm:inline">List</span>
          </Button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <Card>
          <CardContent className="py-12">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Loading DSRs...</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      {!isLoading && (
        <Tabs defaultValue="all" className="space-y-6">
          <TabsList className="flex flex-wrap h-auto gap-2 bg-transparent p-0 justify-start">
            <TabsTrigger
              value="all"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground border border-input bg-background hover:bg-accent hover:text-accent-foreground"
            >
              All Reports ({allDsrs.length})
            </TabsTrigger>
            <TabsTrigger
              value="approved"
              className="data-[state=active]:bg-green-600 data-[state=active]:text-white border border-green-200 bg-green-50 text-green-700 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Approved ({approvedDsrs.length})
            </TabsTrigger>
            <TabsTrigger
              value="submitted"
              className="data-[state=active]:bg-blue-600 data-[state=active]:text-white border border-blue-200 bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-400"
            >
              <FileText className="h-4 w-4 mr-2" />
              Submitted ({submittedDsrs.length})
            </TabsTrigger>
            <TabsTrigger
              value="rejected"
              className="data-[state=active]:bg-red-600 data-[state=active]:text-white border border-red-200 bg-red-50 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Rejected ({rejectedDsrs.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            <ReportGrid items={allDsrs} />
          </TabsContent>

          <TabsContent value="approved" className="space-y-4">
            <ReportGrid items={approvedDsrs} />
          </TabsContent>

          <TabsContent value="submitted" className="space-y-4">
            <ReportGrid items={submittedDsrs} />
          </TabsContent>

          <TabsContent value="rejected" className="space-y-4">
            <ReportGrid items={rejectedDsrs} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
