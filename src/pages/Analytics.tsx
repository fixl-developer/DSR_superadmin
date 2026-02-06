"use client"

import { useEffect, useMemo, useState } from "react"
import { PageHeader } from "@/components/common/PageHeader"
import { KPICard } from "@/components/analytics/KPICard"
import { PerformanceMetrics, type MetricsData } from "@/components/analytics/PerformanceMetrics"
import { TrendAnalysis, type TrendPoint } from "@/components/analytics/TrendAnalysis"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts"
import { CheckCircle, Clock, Download, FileText, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { apiClient } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/AuthContext"

type ReportStatus = "draft" | "submitted" | "approved" | "rejected"

interface ReportUser {
  id: string
  name: string
  department?: string
}

interface DSR {
  id: string
  userId?: string
  date: string
  reportStatus: ReportStatus
  submittedAt?: string
  createdAt?: string
  user?: ReportUser
}

interface WSR {
  id: string
  userId?: string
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
    avgSubmissionTime?: number
    departmentBreakdown?: Array<{ department: string; totalUsers: number; compliantUsers: number; complianceRate: number }>
  }
  nonCompliantUsers?: Array<{ userId: string; userName: string; department: string; missingDSRs: number; missingWSRs: number }>
  window: { dsrDays: number; wsrWeeks: number }
}

function startOfWeekMonday(date: Date) {
  const d = new Date(date)
  const day = d.getDay() // 0 Sun, 1 Mon
  const diff = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diff)
  d.setHours(0, 0, 0, 0)
  return d
}

function dateKey(d: Date) {
  return d.toISOString().slice(0, 10)
}

function toDateKey(value: string) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ""
  return dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate()))
}

function getLastWorkingDays(count: number, now = new Date()) {
  const days: Date[] = []
  const cursor = new Date(now)
  cursor.setHours(0, 0, 0, 0)

  while (days.length < count) {
    const day = cursor.getDay()
    if (day !== 0 && day !== 6) {
      days.push(new Date(cursor))
    }
    cursor.setDate(cursor.getDate() - 1)
  }

  return days.reverse()
}

function getLastWeekStarts(count: number, now = new Date()) {
  const weeks: Date[] = []
  let cursor = startOfWeekMonday(now)
  while (weeks.length < count) {
    weeks.push(new Date(cursor))
    cursor = new Date(cursor)
    cursor.setDate(cursor.getDate() - 7)
  }
  return weeks.reverse()
}

function rangeStart(range: string) {
  const now = new Date()
  const from = new Date(now)
  from.setHours(0, 0, 0, 0)

  if (range === "week") from.setDate(from.getDate() - 7)
  else if (range === "month") from.setDate(from.getDate() - 30)
  else if (range === "quarter") from.setDate(from.getDate() - 90)
  else if (range === "year") from.setDate(from.getDate() - 365)

  return from
}

function downloadCsv(filename: string, rows: string[][]) {
  const escape = (value: string) => {
    const v = String(value ?? "")
    if (/[\",\n]/.test(v)) return `"${v.replace(/\"/g, '""')}"`
    return v
  }

  const csv = rows.map((r) => r.map(escape).join(",")).join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export default function Analytics() {
  const [timeRange, setTimeRange] = useState("month")
  const { user } = useAuth()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [dsrs, setDsrs] = useState<DSR[]>([])
  const [wsrs, setWsrs] = useState<WSR[]>([])
  const [visibleUsersCount, setVisibleUsersCount] = useState(0)
  const [reviewQueueCount, setReviewQueueCount] = useState(0)
  const [compliance, setCompliance] = useState<ComplianceSummary | null>(null)

  const isReviewer = user?.role === "team_lead" || user?.role === "manager"

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [dsrRes, wsrRes, usersRes] = await Promise.all([
          apiClient.get<{ success: boolean; data?: DSR[] }>("/dsr/my"),
          apiClient.get<{ success: boolean; data?: WSR[] }>("/wsr/my"),
          apiClient.get<{ success: boolean; data?: any[] }>("/users/visible"),
        ])

        setDsrs(Array.isArray(dsrRes?.data) ? dsrRes.data : [])
        setWsrs(Array.isArray(wsrRes?.data) ? wsrRes.data : [])
        setVisibleUsersCount(Array.isArray(usersRes?.data) ? usersRes.data.length : 0)
      } catch (err: any) {
        toast({
          title: "Failed to load analytics",
          description: err?.error || err?.message || "Please try again",
          variant: "destructive",
        })
        setDsrs([])
        setWsrs([])
        setVisibleUsersCount(0)
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [toast])

  useEffect(() => {
    const loadReviewerQueue = async () => {
      if (!isReviewer) {
        setReviewQueueCount(0)
        return
      }

      try {
        const [q1, q2] = await Promise.all([
          apiClient.get<{ success: boolean; data?: any[] }>("/dsr/review-queue"),
          apiClient.get<{ success: boolean; data?: any[] }>("/wsr/review-queue"),
        ])
        const dsrCount = Array.isArray(q1?.data) ? q1.data.length : 0
        const wsrCount = Array.isArray(q2?.data) ? q2.data.length : 0
        setReviewQueueCount(dsrCount + wsrCount)
      } catch {
        setReviewQueueCount(0)
      }
    }

    loadReviewerQueue()
  }, [isReviewer])

  useEffect(() => {
    const loadCompliance = async () => {
      const windowForRange =
        timeRange === "week"
          ? { dsrDays: 5, wsrWeeks: 1 }
          : timeRange === "month"
            ? { dsrDays: 10, wsrWeeks: 4 }
            : timeRange === "quarter"
              ? { dsrDays: 20, wsrWeeks: 8 }
              : { dsrDays: 31, wsrWeeks: 12 }

      try {
        const res = await apiClient.get<{ success: boolean; data?: ComplianceSummary }>("/admin/compliance", {
          dsrDays: String(windowForRange.dsrDays),
          wsrWeeks: String(windowForRange.wsrWeeks),
        })
        if (res?.success && res.data) setCompliance(res.data)
        else setCompliance(null)
      } catch {
        setCompliance(null)
      }
    }

    loadCompliance()
  }, [timeRange])

  const start = useMemo(() => rangeStart(timeRange), [timeRange])

  const filteredDSRs = useMemo(
    () => dsrs.filter((d) => new Date(d.date) >= start),
    [dsrs, start]
  )

  const filteredWSRs = useMemo(
    () => wsrs.filter((w) => new Date(w.weekStartDate) >= start),
    [wsrs, start]
  )

  const totals = useMemo(() => {
    const all = [...filteredDSRs, ...filteredWSRs] as Array<{ reportStatus: ReportStatus }>
    const total = all.length
    const approved = all.filter((r) => r.reportStatus === "approved").length
    const rejected = all.filter((r) => r.reportStatus === "rejected").length
    const pending = all.filter((r) => r.reportStatus === "submitted").length
    const reviewed = approved + rejected
    const approvalRate = reviewed === 0 ? 0 : Math.round((approved / reviewed) * 100)

    return { total, approved, rejected, pending, approvalRate }
  }, [filteredDSRs, filteredWSRs])

  const statusDistribution = useMemo(() => {
    const all = [...filteredDSRs, ...filteredWSRs] as Array<{ reportStatus: ReportStatus }>
    const approved = all.filter((r) => r.reportStatus === "approved").length
    const pending = all.filter((r) => r.reportStatus === "submitted").length
    const rejected = all.filter((r) => r.reportStatus === "rejected").length

    return [
      { name: "Approved", value: approved, color: "hsl(var(--success))" },
      { name: "Pending", value: pending, color: "hsl(var(--warning))" },
      { name: "Rejected", value: rejected, color: "hsl(var(--destructive))" },
    ]
  }, [filteredDSRs, filteredWSRs])

  const departmentData = useMemo(() => {
    const byDept = new Map<string, { name: string; submitted: number; pending: number; approved: number }>()

    const bump = (dept: string, status: ReportStatus) => {
      const key = dept || "General"
      if (!byDept.has(key)) byDept.set(key, { name: key, submitted: 0, pending: 0, approved: 0 })
      const row = byDept.get(key)!
      row.submitted += 1
      if (status === "submitted") row.pending += 1
      if (status === "approved") row.approved += 1
    }

    for (const r of filteredDSRs) bump(r.user?.department || "General", r.reportStatus)
    for (const r of filteredWSRs) bump(r.user?.department || "General", r.reportStatus)

    return Array.from(byDept.values()).sort((a, b) => b.submitted - a.submitted)
  }, [filteredDSRs, filteredWSRs])

  const submissionRateData = useMemo(() => {
    const days = getLastWorkingDays(5)
    const dsrByDay = new Map<string, Set<string>>()

    for (const d of dsrs) {
      if (d.reportStatus === "draft") continue
      const key = toDateKey(d.date)
      if (!key) continue

      const uid = String(d.user?.id || d.userId || "")
      if (!uid) continue

      if (!dsrByDay.has(key)) dsrByDay.set(key, new Set())
      dsrByDay.get(key)!.add(uid)
    }

    const denom = visibleUsersCount || 0

    return days.map((day) => {
      const key = dateKey(day)
      const unique = dsrByDay.get(key)?.size || 0
      const rate = denom === 0 ? 0 : Math.round((unique / denom) * 100)
      return {
        day: day.toLocaleDateString("en-US", { weekday: "short" }),
        rate,
      }
    })
  }, [dsrs, visibleUsersCount])

  const complianceByDepartment = useMemo(() => {
    const rows = compliance?.metrics?.departmentBreakdown || []
    return rows.map((r) => ({ department: r.department, rate: Math.round(Number(r.complianceRate || 0)) }))
  }, [compliance])

  const coverageMetrics = useMemo(() => {
    const window = compliance?.window || { dsrDays: 10, wsrWeeks: 4 }
    const requiredDays = getLastWorkingDays(window.dsrDays)
    const requiredWeeks = getLastWeekStarts(window.wsrWeeks)
    const requiredDayKeys = new Set(requiredDays.map(dateKey))
    const requiredWeekKeys = new Set(requiredWeeks.map(dateKey))

    const dsrActual = dsrs.filter((d) => d.reportStatus !== "draft" && requiredDayKeys.has(toDateKey(d.date))).length
    const wsrActual = wsrs.filter((w) => w.reportStatus !== "draft" && requiredWeekKeys.has(toDateKey(w.weekStartDate))).length

    const expectedDSR = (visibleUsersCount || 0) * requiredDays.length
    const expectedWSR = (visibleUsersCount || 0) * requiredWeeks.length

    const dsrCoverage = expectedDSR === 0 ? 0 : Math.round((dsrActual / expectedDSR) * 100)
    const wsrCoverage = expectedWSR === 0 ? 0 : Math.round((wsrActual / expectedWSR) * 100)

    const complianceRate = compliance ? Math.round(Number(compliance.metrics.complianceRate || 0)) : 0

    const metrics: MetricsData[] = [
      { name: "DSR Coverage", target: 100, actual: dsrCoverage },
      { name: "WSR Coverage", target: 100, actual: wsrCoverage },
      { name: "Approval Rate", target: 95, actual: totals.approvalRate },
      { name: "Compliance Rate", target: 100, actual: complianceRate },
    ]

    return metrics
  }, [compliance, dsrs, wsrs, visibleUsersCount, totals.approvalRate])

  const trendData = useMemo(() => {
    const weeks = getLastWeekStarts(6)
    const points: TrendPoint[] = []

    for (const wkStart of weeks) {
      const wkKey = dateKey(wkStart)
      const wkEnd = new Date(wkStart)
      wkEnd.setDate(wkEnd.getDate() + 6)
      wkEnd.setHours(23, 59, 59, 999)

      const dsrInWeek = dsrs.filter((d) => {
        const dt = new Date(d.date)
        return dt >= wkStart && dt <= wkEnd && d.reportStatus !== "draft"
      })
      const wsrInWeek = wsrs.filter((w) => toDateKey(w.weekStartDate) === wkKey && w.reportStatus !== "draft")

      const submissions = dsrInWeek.length + wsrInWeek.length
      const approvals =
        dsrInWeek.filter((d) => d.reportStatus === "approved").length +
        wsrInWeek.filter((w) => w.reportStatus === "approved").length

      points.push({
        period: wkStart.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        submissions,
        approvals,
      })
    }

    return points
  }, [dsrs, wsrs])

  const handleExport = () => {
    const rows: string[][] = [
      ["Time Range", timeRange],
      ["Total Reports", String(totals.total)],
      ["Approval Rate", `${totals.approvalRate}%`],
      ["Pending Review Queue", String(reviewQueueCount)],
      ["Visible Users", String(visibleUsersCount)],
      ["", ""],
      ["Department", "Submitted", "Pending", "Approved"],
      ...departmentData.map((d) => [d.name, String(d.submitted), String(d.pending), String(d.approved)]),
    ]

    downloadCsv(`analytics-${timeRange}.csv`, rows)
    toast({ title: "Export ready", description: "Downloaded analytics CSV" })
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader title="Analytics & Insights" description="Aggregated reporting & compliance insights">
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExport} disabled={loading}>
            <Download className="mr-2 h-4 w-4" />
            Export Report
          </Button>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="quarter">This Quarter</SelectItem>
              <SelectItem value="year">This Year</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Reports"
          value={loading ? "—" : totals.total}
          icon={<FileText className="h-5 w-5" />}
          color="accent"
          trend="neutral"
        />
        <KPICard
          title="Approval Rate"
          value={loading ? "—" : `${totals.approvalRate}%`}
          icon={<CheckCircle className="h-5 w-5" />}
          color="success"
          trend="neutral"
        />
        <KPICard
          title="Pending Review"
          value={loading ? "—" : reviewQueueCount}
          icon={<Clock className="h-5 w-5" />}
          color="warning"
          trend="neutral"
        />
        <KPICard
          title="Active Users"
          value={loading ? "—" : visibleUsersCount}
          icon={<Users className="h-5 w-5" />}
          color="info"
          trend="neutral"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-6 lg:grid-cols-2">
        <PerformanceMetrics data={coverageMetrics} />
        <TrendAnalysis data={trendData} />
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Department Breakdown */}
        <Card className="card-elevated">
          <CardHeader>
            <CardTitle>Department Activity</CardTitle>
            <CardDescription>Report submissions by department</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departmentData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis type="number" className="text-xs fill-muted-foreground" />
                  <YAxis dataKey="name" type="category" width={80} className="text-xs fill-muted-foreground" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend />
                  <Bar dataKey="approved" name="Approved" fill="hsl(var(--success))" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="hsl(var(--warning))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card className="card-elevated">
          <CardHeader>
            <CardTitle>Status Distribution</CardTitle>
            <CardDescription>Breakdown of report statuses</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {statusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 3 */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Submission Rate */}
        <Card className="card-elevated">
          <CardHeader>
            <CardTitle>Daily Submission Rate</CardTitle>
            <CardDescription>Percentage of team members submitting daily</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={submissionRateData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="day" className="text-xs fill-muted-foreground" />
                  <YAxis
                    domain={[0, 100]}
                    className="text-xs fill-muted-foreground"
                    tickFormatter={(value) => `${value}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                    formatter={(value) => [`${value}%`, "Rate"]}
                  />
                  <Bar dataKey="rate" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="card-elevated">
          <CardHeader>
            <CardTitle>Department Compliance</CardTitle>
            <CardDescription>Compliance rate by department (scope-limited)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={complianceByDepartment} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis type="number" domain={[0, 100]} className="text-xs fill-muted-foreground" />
                  <YAxis dataKey="department" type="category" width={90} className="text-xs fill-muted-foreground" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                    formatter={(value) => [`${value}%`, "Compliance"]}
                  />
                  <Bar dataKey="rate" name="Compliance Rate" fill="hsl(var(--success))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
