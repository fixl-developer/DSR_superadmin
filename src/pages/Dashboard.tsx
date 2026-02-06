import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { PageHeader } from "@/components/common/PageHeader"
import { KPICard } from "@/components/analytics/KPICard"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/contexts/AuthContext"
import { apiClient } from "@/lib/api"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import { Calendar, CheckSquare, ClipboardCheck, FileText, Loader2, Users } from "lucide-react"

type ReportStatus = "draft" | "submitted" | "approved" | "rejected"

interface ReportUser {
  id: string
  name: string
  email: string
  department?: string
  role?: string
}

interface DSR {
  id: string
  date: string
  reportStatus: ReportStatus
  submittedAt?: string
  createdAt?: string
  user?: ReportUser
}

interface WSR {
  id: string
  weekStartDate: string
  weekEndDate: string
  reportStatus: ReportStatus
  submittedAt?: string
  createdAt?: string
  user?: ReportUser
}

interface ComplianceSummary {
  metrics: {
    totalUsers: number
    compliantUsers: number
    nonCompliantUsers: number
    complianceRate: number
  }
  window: {
    dsrDays: number
    wsrWeeks: number
  }
}

function startOfWeekMonday(date: Date) {
  const d = new Date(date)
  const day = d.getDay() // 0 Sun, 1 Mon
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  d.setHours(0, 0, 0, 0)
  return d
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

function formatWeekRange(start: string, end: string) {
  const startLabel = new Date(start).toLocaleDateString("en-US", { month: "short", day: "numeric" })
  const endLabel = new Date(end).toLocaleDateString("en-US", { month: "short", day: "numeric" })
  return `${startLabel} – ${endLabel}`
}

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [todayDSR, setTodayDSR] = useState<DSR | null>(null)
  const [thisWeekWSR, setThisWeekWSR] = useState<WSR | null>(null)
  const [dsrs, setDsrs] = useState<DSR[]>([])
  const [wsrs, setWsrs] = useState<WSR[]>([])
  const [pendingApprovals, setPendingApprovals] = useState<{ dsr: DSR[]; wsr: WSR[] }>({
    dsr: [],
    wsr: [],
  })
  const [visibleUsersCount, setVisibleUsersCount] = useState<number>(0)
  const [compliance, setCompliance] = useState<ComplianceSummary | null>(null)

  const isAdmin = user?.role === "admin"
  const isReviewer = user?.role === "team_lead" || user?.role === "manager"
  const isHr = user?.role === "hr"

  useEffect(() => {
    const load = async () => {
      setLoading(true)

      const calls: Array<Promise<void>> = []

      calls.push(
        apiClient
          .get<{ success: boolean; data?: DSR }>("/dsr/today")
          .then((res) => {
            if (res?.success && res.data) setTodayDSR(res.data)
            else setTodayDSR(null)
          })
          .catch((err: any) => {
            if (err?.statusCode === 404) {
              setTodayDSR(null)
              return
            }
            setTodayDSR(null)
            console.warn("Failed to load today DSR:", err)
          })
      )

      calls.push(
        apiClient
          .get<{ success: boolean; data?: WSR[] }>("/wsr/my")
          .then((res) => {
            const list = Array.isArray(res?.data) ? res.data : []
            const weekStart = startOfWeekMonday(new Date())
            const current = list.find((w) => isSameDay(new Date(w.weekStartDate), weekStart)) || null
            setThisWeekWSR(current)
            setWsrs(list)
          })
          .catch((err) => {
            setThisWeekWSR(null)
            setWsrs([])
            console.warn("Failed to load WSRs:", err)
          })
      )

      calls.push(
        apiClient
          .get<{ success: boolean; data?: DSR[] }>("/dsr/my")
          .then((res) => {
            const list = Array.isArray(res?.data) ? res.data : []
            setDsrs(list)
          })
          .catch((err) => {
            setDsrs([])
            console.warn("Failed to load DSRs:", err)
          })
      )

      if (isReviewer) {
        calls.push(
          apiClient
            .get<{ success: boolean; data?: DSR[] }>("/dsr/review-queue")
            .then((res) => {
              const dsr = Array.isArray(res?.data) ? res.data : []
              setPendingApprovals((prev) => ({ ...prev, dsr }))
            })
            .catch((err) => {
              setPendingApprovals((prev) => ({ ...prev, dsr: [] }))
              console.warn("Failed to load DSR review queue:", err)
            })
        )

        calls.push(
          apiClient
            .get<{ success: boolean; data?: WSR[] }>("/wsr/review-queue")
            .then((res) => {
              const wsr = Array.isArray(res?.data) ? res.data : []
              setPendingApprovals((prev) => ({ ...prev, wsr }))
            })
            .catch((err) => {
              setPendingApprovals((prev) => ({ ...prev, wsr: [] }))
              console.warn("Failed to load WSR review queue:", err)
            })
        )
      } else {
        setPendingApprovals({ dsr: [], wsr: [] })
      }

      calls.push(
        apiClient
          .get<{ success: boolean; data?: any[] }>("/users/visible")
          .then((res) => {
            const users = Array.isArray(res?.data) ? res.data : []
            setVisibleUsersCount(users.length)
          })
          .catch(() => setVisibleUsersCount(0))
      )

      if (isAdmin || isReviewer || isHr) {
        calls.push(
          apiClient
            .get<{ success: boolean; data?: ComplianceSummary }>("/admin/compliance", {
              dsrDays: "10",
              wsrWeeks: "4",
            })
            .then((res) => {
              if (res?.success && res.data) setCompliance(res.data)
              else setCompliance(null)
            })
            .catch(() => setCompliance(null))
        )
      } else {
        setCompliance(null)
      }

      await Promise.allSettled(calls)
      setLoading(false)
    }

    load()
  }, [isAdmin, isReviewer, isHr])

  const pendingApprovalCount = (pendingApprovals.dsr?.length || 0) + (pendingApprovals.wsr?.length || 0)

  const visibleReportsLast30Days = useMemo(() => {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - 30)

    const dsrCount = dsrs.filter((d) => new Date(d.date) >= cutoff).length
    const wsrCount = wsrs.filter((w) => new Date(w.weekStartDate) >= cutoff).length
    return dsrCount + wsrCount
  }, [dsrs, wsrs])

  const complianceRate = useMemo(() => {
    if (!compliance) return null
    const value = Number(compliance.metrics?.complianceRate)
    if (!Number.isFinite(value)) return null
    return Math.round(value)
  }, [compliance])

  const complianceLabel = compliance
    ? `Last ${compliance.window.dsrDays} working days / ${compliance.window.wsrWeeks} weeks`
    : "Compliance window"

  const quickActions = useMemo(() => {
    if (!user) return []

    const actions = []

    if (user.role === "admin") {
      actions.push(
        { label: "Manage Users", to: "/admin/users" },
        { label: "Manage Assignments", to: "/admin/assignments" },
        { label: "Compliance", to: "/admin/compliance" },
      )
    } else {
      actions.push(
        { label: todayDSR ? "Edit Today’s DSR" : "Submit Today’s DSR", to: "/dsr/today" },
        { label: thisWeekWSR ? "View This Week’s WSR" : "Submit WSR", to: "/wsr/new" },
      )
    }

    if (isReviewer) {
      actions.push({ label: `Approvals (${pendingApprovalCount})`, to: "/approvals" })
    }

    return actions
  }, [user, todayDSR, thisWeekWSR, isReviewer, pendingApprovalCount])

  const recentDSRs = useMemo(() => dsrs.slice(0, 5), [dsrs])
  const recentWSRs = useMemo(() => wsrs.slice(0, 5), [wsrs])

  const mergedRecent = useMemo(() => {
    const items: Array<
      | { type: "DSR"; id: string; status: ReportStatus; when: string; label: string; user?: ReportUser }
      | { type: "WSR"; id: string; status: ReportStatus; when: string; label: string; user?: ReportUser }
    > = []

    for (const d of recentDSRs) {
      items.push({
        type: "DSR",
        id: d.id,
        status: d.reportStatus,
        when: d.submittedAt || d.createdAt || d.date,
        label: formatDate(d.date),
        user: d.user,
      })
    }

    for (const w of recentWSRs) {
      items.push({
        type: "WSR",
        id: w.id,
        status: w.reportStatus,
        when: w.submittedAt || w.createdAt || w.weekStartDate,
        label: formatWeekRange(w.weekStartDate, w.weekEndDate),
        user: w.user,
      })
    }

    return items
      .sort((a, b) => new Date(b.when).getTime() - new Date(a.when).getTime())
      .slice(0, 8)
  }, [recentDSRs, recentWSRs])

  const statusBadge = (status: ReportStatus) => {
    const map: Record<ReportStatus, { label: string; className: string }> = {
      submitted: { label: "Submitted", className: "bg-blue-100 text-blue-700 border-blue-200" },
      approved: { label: "Approved", className: "bg-green-100 text-green-700 border-green-200" },
      rejected: { label: "Rejected", className: "bg-red-100 text-red-700 border-red-200" },
      draft: { label: "Draft", className: "bg-gray-100 text-gray-700 border-gray-200" },
    }
    const cfg = map[status] || map.submitted
    return (
      <Badge variant="outline" className={cn("capitalize", cfg.className)}>
        {cfg.label}
      </Badge>
    )
  }

  if (!user) return null

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading dashboard…</span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader title="Dashboard" description="Your reporting overview">
        <div className="flex flex-wrap gap-2">
          {quickActions.map((a) => (
            <Button key={a.to} size="sm" variant="outline" onClick={() => navigate(a.to)}>
              {a.label}
            </Button>
          ))}
        </div>
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {!isAdmin && (
          <>
            <KPICard
              title="Today’s DSR"
              value={todayDSR ? "Submitted" : "Pending"}
              description={formatDate(new Date().toISOString())}
              icon={<FileText className="h-5 w-5" />}
              color={todayDSR ? "success" : "warning"}
              trend="neutral"
              onClick={() => navigate("/dsr/today")}
            />
            <KPICard
              title="This Week’s WSR"
              value={thisWeekWSR ? "Submitted" : "Pending"}
              description={"Weekly summary"}
              icon={<Calendar className="h-5 w-5" />}
              color={thisWeekWSR ? "success" : "warning"}
              trend="neutral"
              onClick={() => (!thisWeekWSR ? navigate("/wsr/new") : navigate(`/wsr/${thisWeekWSR.id}`))}
            />
          </>
        )}
        <KPICard
          title="Pending Approvals"
          value={pendingApprovalCount}
          description={isReviewer ? "Items awaiting your review" : "Not a reviewer"}
          icon={<CheckSquare className="h-5 w-5" />}
          color={isReviewer && pendingApprovalCount > 0 ? "warning" : "info"}
          trend="neutral"
          onClick={() => navigate("/approvals")}
        />
        <KPICard
          title="Compliance Rate"
          value={complianceRate === null ? "—" : `${complianceRate}%`}
          description={complianceLabel}
          icon={<ClipboardCheck className="h-5 w-5" />}
          color={complianceRate === null ? "info" : complianceRate >= 90 ? "success" : "warning"}
          trend="neutral"
          onClick={() => navigate(user.role === "admin" ? "/admin/compliance" : "/analytics")}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="card-elevated lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Reports</CardTitle>
            <CardDescription>
              Latest visible reports in your scope (no rankings, no peer visibility)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {mergedRecent.length === 0 ? (
              <div className="text-sm text-muted-foreground">No reports yet.</div>
            ) : (
              <div className="space-y-2">
                {mergedRecent.map((r) => (
                  <Link
                    key={`${r.type}-${r.id}`}
                    to={r.type === "DSR" ? `/dsr/${r.id}` : `/wsr/${r.id}`}
                    className={cn(
                      "flex items-center justify-between rounded-lg border p-3 transition-colors",
                      "hover:bg-accent/5"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="shrink-0">
                          {r.type}
                        </Badge>
                        <span className="font-medium text-sm">{r.label}</span>
                        {statusBadge(r.status)}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1 truncate">
                        {r.user?.name ? (
                          <>
                            {r.user.name}
                            {r.user.department ? ` • ${r.user.department}` : null}
                          </>
                        ) : (
                          "—"
                        )}
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">{formatDate(r.when)}</span>
                  </Link>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <div className="text-xs text-muted-foreground">
                Visible users: {visibleUsersCount} • Recent window count: {visibleReportsLast30Days}
              </div>
              <Button variant="outline" size="sm" onClick={() => navigate("/search")}>
                Search
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="card-elevated">
          <CardHeader>
            <CardTitle>Review Queue</CardTitle>
            <CardDescription>Reports you are allowed to approve</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {!isReviewer ? (
              <div className="text-sm text-muted-foreground">
                You’re not assigned as a reviewer.
              </div>
            ) : pendingApprovalCount === 0 ? (
              <div className="text-sm text-muted-foreground">No pending items.</div>
            ) : (
              <div className="space-y-2">
                {[
                  ...(pendingApprovals.dsr || []).slice(0, 3).map((d) => ({
                    type: "DSR" as const,
                    id: d.id,
                    label: d.user?.name || "User",
                    when: d.date,
                  })),
                  ...(pendingApprovals.wsr || []).slice(0, 3).map((w) => ({
                    type: "WSR" as const,
                    id: w.id,
                    label: w.user?.name || "User",
                    when: w.weekStartDate,
                  })),
                ]
                  .slice(0, 5)
                  .map((item) => (
                    <Link
                      key={`${item.type}-${item.id}`}
                      to={item.type === "DSR" ? `/dsr/${item.id}` : `/wsr/${item.id}`}
                      className={cn(
                        "flex items-center justify-between rounded-lg border p-3 text-sm transition-colors",
                        "hover:bg-accent/5"
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">{item.type}</Badge>
                          <span className="font-medium truncate">{item.label}</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">{formatDate(item.when)}</div>
                      </div>
                      <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                        Pending
                      </Badge>
                    </Link>
                  ))}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <Button className="w-full" size="sm" onClick={() => navigate("/approvals")}>
                Open Approvals
              </Button>
              <Button
                className="w-full"
                size="sm"
                variant="outline"
                onClick={() => {
                  toast({
                    title: "Tip",
                    description: "Approvals only show reports from users directly assigned to you with approval rights.",
                  })
                }}
              >
                Why?
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
