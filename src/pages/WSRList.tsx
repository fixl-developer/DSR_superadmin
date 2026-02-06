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
  AlertCircle,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/lib/api';
import { cn } from '@/lib/utils';

interface WSR {
  id: string;
  weekStartDate: string;
  weekEndDate: string;
  achievements: string;
  reportStatus: string;
  submittedAt: string;
  user: {
    name: string;
    email: string;
    department: string;
  };
}

interface Department {
  id: string;
  name: string;
}

type ViewMode = 'card' | 'list';

export default function WSRList() {
  const [wsrs, setWsrs] = useState<WSR[]>([]);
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
      const endpoint = isAdmin ? '/wsr' : '/wsr/my';
      const [wsrRes, deptRes] = await Promise.all([
        apiClient.get<{ success: boolean; data: WSR[] }>(endpoint),
        apiClient.get<{ success: boolean; data: Department[] }>('/departments')
      ]);

      if (wsrRes.success) {
        setWsrs(wsrRes.data);
      }
      if (deptRes.success && Array.isArray(deptRes.data)) {
        setDepartments(deptRes.data);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to fetch WSRs',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Filter WSRs based on search query
  const filteredWsrs = wsrs.filter((wsr) => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      wsr.user.name.toLowerCase().includes(searchLower) ||
      wsr.user.department.toLowerCase().includes(searchLower) ||
      wsr.user.email.toLowerCase().includes(searchLower);

    const matchesDepartment = departmentFilter === 'all' || wsr.user.department === departmentFilter;

    return matchesSearch && matchesDepartment;
  });

  // Separate WSRs by status
  const approvedWsrs = filteredWsrs.filter(wsr => wsr.reportStatus === 'approved');
  const rejectedWsrs = filteredWsrs.filter(wsr => wsr.reportStatus === 'rejected');
  const submittedWsrs = filteredWsrs.filter(wsr => wsr.reportStatus === 'submitted');
  const allWsrs = filteredWsrs;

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

  const WSRCard = ({ wsr }: { wsr: WSR }) => (
    <Card
      className={cn(
        "cursor-pointer transition-all duration-200 hover:shadow-lg",
        resolvedTheme === 'dark'
          ? 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
          : 'bg-white border-slate-200 hover:border-slate-300'
      )}
      onClick={() => navigate(`/wsr/${wsr.id}`)}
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
                {wsr.user.name.split(' ').map((n) => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-base font-semibold">{wsr.user.name}</CardTitle>
              <CardDescription className="flex items-center gap-1.5 text-xs">
                <Building2 className="h-3 w-3" />
                {wsr.user.department}
              </CardDescription>
            </div>
          </div>
          {getStatusBadge(wsr.reportStatus)}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Date */}
        <div className="flex items-center gap-2 text-sm">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">
            {formatDate(wsr.weekStartDate)} - {formatDate(wsr.weekEndDate)}
          </span>
        </div>

        {/* Task Summary */}
        <div className={cn(
          "p-3 rounded-lg text-sm",
          resolvedTheme === 'dark'
            ? 'bg-slate-800/50'
            : 'bg-slate-50'
        )}>
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="h-4 w-4 text-purple-600 dark:text-purple-400" />
            <span className="font-medium">Achievements</span>
          </div>
          <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
            {wsr.achievements}
          </p>
        </div>

        {/* View Button */}
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/wsr/${wsr.id}`);
          }}
        >
          <Eye className="h-4 w-4 mr-2" />
          View Details
        </Button>
      </CardContent>
    </Card>
  );

  const WSRListView = ({ wsrs }: { wsrs: WSR[] }) => (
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
            <TableHead>Week</TableHead>
            <TableHead>Achievements</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Submitted</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {wsrs.map((wsr) => (
            <TableRow
              key={wsr.id}
              className={cn(
                "cursor-pointer",
                resolvedTheme === 'dark'
                  ? 'hover:bg-slate-800/50'
                  : 'hover:bg-slate-50'
              )}
              onClick={() => navigate(`/wsr/${wsr.id}`)}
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
                        {wsr.user.name.split(' ').map((n) => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <span>{wsr.user.name}</span>
                  </div>
                </TableCell>
              )}
              {isAdmin && (
                <TableCell className="text-muted-foreground">{wsr.user.department}</TableCell>
              )}
              <TableCell>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">
                    {formatDate(wsr.weekStartDate)} - {formatDate(wsr.weekEndDate)}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <div className="max-w-[300px] truncate text-muted-foreground text-sm">
                  {wsr.achievements}
                </div>
              </TableCell>
              <TableCell>{getStatusBadge(wsr.reportStatus)}</TableCell>
              <TableCell className="text-muted-foreground text-sm">
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDateTime(wsr.submittedAt)}
                </div>
              </TableCell>
              <TableCell className="text-right">
                <Button variant="ghost" size="sm">
                  <Eye className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );

  // Empty State Component
  const EmptyState = ({ title, description, icon: Icon = FileText }: { title: string; description: string, icon?: any }) => (
    <div className="text-center py-12">
      <div className={cn(
        "h-16 w-16 rounded-full mx-auto mb-4 flex items-center justify-center",
        resolvedTheme === 'dark'
          ? 'bg-slate-800'
          : 'bg-slate-100'
      )}>
        <Icon className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );

  const ReportGrid = ({ items }: { items: WSR[] }) => (
    items.length === 0 ? (
      <Card>
        <CardContent className="py-8">
          <EmptyState
            title={searchQuery ? 'No matching reports' : 'No reports found'}
            description={
              searchQuery
                ? "We couldn't find any reports matching your search query."
                : "No WSRs have been found in this category."
            }
          />
        </CardContent>
      </Card>
    ) : viewMode === 'card' ? (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((wsr) => (
          <WSRCard key={wsr.id} wsr={wsr} />
        ))}
      </div>
    ) : (
      <WSRListView wsrs={items} />
    )
  );

  return (
    <div className="container py-8 space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {isAdmin ? 'All Weekly Status Reports' : 'My Weekly Status Reports'}
          </h1>
          <p className="text-muted-foreground mt-2">
            {isAdmin
              ? 'View and manage all employee WSRs'
              : 'View your submitted weekly reports'
            }
          </p>
        </div>
        {!isAdmin && (
          <Button onClick={() => navigate('/wsr/new')} className="shrink-0">
            <Plus className="mr-2 h-4 w-4" />
            New WSR
          </Button>
        )}
      </div>

      {/* Controls & Metrics */}
      <div className="flex flex-col md:flex-row justify-between gap-4 items-end md:items-center">
        <div className="relative flex-1 w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, department, or date..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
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

        <div className="flex items-center bg-muted p-1 rounded-lg border shrink-0">
          <Button
            variant={viewMode === 'card' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('card')}
            className="gap-2"
          >
            <LayoutGrid className="h-4 w-4" />
            Card
          </Button>
          <Button
            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
            className="gap-2"
          >
            <List className="h-4 w-4" />
            List
          </Button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <Tabs defaultValue="all" className="space-y-6">
          <TabsList className="flex flex-wrap h-auto gap-2 bg-transparent p-0 justify-start">
            <TabsTrigger
              value="all"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground border border-input bg-background hover:bg-accent hover:text-accent-foreground"
            >
              All Reports ({allWsrs.length})
            </TabsTrigger>
            <TabsTrigger
              value="approved"
              className="data-[state=active]:bg-green-600 data-[state=active]:text-white border border-green-200 bg-green-50 text-green-700 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Approved ({approvedWsrs.length})
            </TabsTrigger>
            <TabsTrigger
              value="submitted"
              className="data-[state=active]:bg-blue-600 data-[state=active]:text-white border border-blue-200 bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-400"
            >
              <FileText className="h-4 w-4 mr-2" />
              Submitted ({submittedWsrs.length})
            </TabsTrigger>
            <TabsTrigger
              value="rejected"
              className="data-[state=active]:bg-red-600 data-[state=active]:text-white border border-red-200 bg-red-50 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Rejected ({rejectedWsrs.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-6">
            <ReportGrid items={allWsrs} />
          </TabsContent>

          <TabsContent value="approved" className="space-y-6">
            <ReportGrid items={approvedWsrs} />
          </TabsContent>

          <TabsContent value="submitted" className="space-y-6">
            <ReportGrid items={submittedWsrs} />
          </TabsContent>

          <TabsContent value="rejected" className="space-y-6">
            <ReportGrid items={rejectedWsrs} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
