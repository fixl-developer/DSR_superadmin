"use client"

import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { PageHeader } from "@/components/common/PageHeader"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { apiClient } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { SearchIcon, Clock, FileText, User, Loader2 } from "lucide-react"

type ResultType = "dsr" | "wsr" | "user"

interface SearchResult {
  id: string
  title: string
  type: ResultType
  category: string
  date: string
  preview: string
  author?: string
  status?: "approved" | "pending" | "rejected" | "draft"
}

const typeIcons: Record<ResultType, JSX.Element> = {
  dsr: <FileText className="h-4 w-4" />,
  wsr: <FileText className="h-4 w-4" />,
  user: <User className="h-4 w-4" />,
}

const typeColors: Record<ResultType, string> = {
  dsr: "bg-accent/10 text-accent",
  wsr: "bg-info/10 text-info",
  user: "bg-success/10 text-success",
}

const statusBadgeColors: Record<string, string> = {
  approved: "bg-success/10 text-success border border-success/20",
  pending: "bg-warning/10 text-warning border border-warning/20",
  rejected: "bg-destructive/10 text-destructive border border-destructive/20",
  draft: "bg-muted text-muted-foreground border border-border",
}

export default function Search() {
  const navigate = useNavigate()
  const { toast } = useToast()

  const [query, setQuery] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [results, setResults] = useState<SearchResult[]>([])
  const [filters, setFilters] = useState({
    types: [] as ResultType[],
    dateRange: "all",
    status: "all",
  })

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true)
        const [usersRes, dsrRes, wsrRes] = await Promise.all([
          apiClient.get("/users/visible"),
          apiClient.get("/dsr/my"),
          apiClient.get("/wsr/my"),
        ])

        const rows: SearchResult[] = []

        if (usersRes.success && Array.isArray(usersRes.data)) {
          for (const u of usersRes.data) {
            rows.push({
              id: String(u.id),
              title: `${u.name} - ${u.department}`,
              type: "user",
              category: "User",
              date: "",
              preview: u.email,
            })
          }
        }

        const normalizeStatus = (s: any): SearchResult["status"] => {
          const v = String(s || "").toLowerCase()
          if (v === "submitted") return "pending"
          if (v === "approved") return "approved"
          if (v === "rejected") return "rejected"
          if (v === "draft") return "draft"
          return undefined
        }

        if (dsrRes.success && Array.isArray(dsrRes.data)) {
          for (const d of dsrRes.data) {
            const tasks = Array.isArray(d.tasks) ? d.tasks : []
            const preview = [
              tasks.map((t: any) => t?.title).filter(Boolean).join(", "),
              d.tomorrowFocus || "",
            ]
              .filter(Boolean)
              .join(" • ")
              .slice(0, 180)

            rows.push({
              id: String(d.id),
              title: `DSR - ${new Date(d.date).toLocaleDateString()}`,
              type: "dsr",
              category: "Report",
              date: d.date ? new Date(d.date).toISOString().slice(0, 10) : "",
              preview: preview || "Daily status report",
              author: d.user?.name || "",
              status: normalizeStatus(d.reportStatus),
            })
          }
        }

        if (wsrRes.success && Array.isArray(wsrRes.data)) {
          for (const w of wsrRes.data) {
            const preview = [w.achievements, w.challenges, w.nextWeekPlan]
              .filter(Boolean)
              .join(" • ")
              .slice(0, 180)
            const start = w.weekStartDate ? new Date(w.weekStartDate).toLocaleDateString() : ""
            const end = w.weekEndDate ? new Date(w.weekEndDate).toLocaleDateString() : ""

            rows.push({
              id: String(w.id),
              title: `WSR - ${start}${end ? ` → ${end}` : ""}`,
              type: "wsr",
              category: "Report",
              date: w.weekEndDate ? new Date(w.weekEndDate).toISOString().slice(0, 10) : "",
              preview: preview || "Weekly status report",
              author: w.user?.name || "",
              status: normalizeStatus(w.reportStatus),
            })
          }
        }

        setResults(rows)
      } catch (err: any) {
        console.error("Search load failed:", err)
        toast({
          title: "Search unavailable",
          description: err?.message || "Failed to load search index",
          variant: "destructive",
        })
        setResults([])
      } finally {
        setIsLoading(false)
      }
    }

    load()
  }, [toast])

  const toggleType = (type: ResultType) => {
    setFilters((prev) => ({
      ...prev,
      types: prev.types.includes(type) ? prev.types.filter((t) => t !== type) : [...prev.types, type],
    }))
  }

  const filteredResults = useMemo(() => {
    const now = new Date()
    const dayStart = new Date(now)
    dayStart.setHours(0, 0, 0, 0)

    const withinRange = (dateStr: string) => {
      if (!dateStr) return true
      const d = new Date(dateStr)
      if (Number.isNaN(d.getTime())) return true
      if (filters.dateRange === "today") return d >= dayStart
      if (filters.dateRange === "week") return d >= new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      if (filters.dateRange === "month") return d >= new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      if (filters.dateRange === "quarter") return d >= new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
      return true
    }

    return results.filter((result) => {
      const q = query.trim().toLowerCase()
      const matchesQuery = !q || result.title.toLowerCase().includes(q) || result.preview.toLowerCase().includes(q)
      const matchesType = filters.types.length === 0 || filters.types.includes(result.type)
      const matchesStatus = filters.status === "all" || result.status === filters.status
      const matchesDate = result.type === "user" ? true : withinRange(result.date)
      return matchesQuery && matchesType && matchesStatus && matchesDate
    })
  }, [query, filters, results])

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="Advanced Search"
        description="Search your visible reports and users (assignment-based)"
      />

      {/* Search Bar */}
      <div className="relative">
        <SearchIcon className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search reports and users..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-12 h-12 text-base"
          disabled={isLoading}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Filters Sidebar */}
        <Card className="card-elevated h-fit lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">Filters</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Type Filter */}
            <div className="space-y-3">
              <p className="text-sm font-semibold">Type</p>
              {(["dsr", "wsr", "user"] as ResultType[]).map((type) => (
                <label key={type} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox checked={filters.types.includes(type)} onCheckedChange={() => toggleType(type)} />
                  <span className="text-sm">
                    {type === "dsr" ? "Daily Report" : type === "wsr" ? "Weekly Report" : "User"}
                  </span>
                </label>
              ))}
            </div>

            {/* Date Range Filter */}
            <div className="space-y-3 pt-4 border-t border-border">
              <p className="text-sm font-semibold">Date Range</p>
              <Select value={filters.dateRange} onValueChange={(v) => setFilters({ ...filters, dateRange: v })}>
                <SelectTrigger className="text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any Time</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                  <SelectItem value="quarter">This Quarter</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Status Filter */}
            <div className="space-y-3 pt-4 border-t border-border">
              <p className="text-sm font-semibold">Status</p>
              <Select value={filters.status} onValueChange={(v) => setFilters({ ...filters, status: v })}>
                <SelectTrigger className="text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Clear Filters */}
            <Button
              variant="outline"
              className="w-full mt-4 bg-transparent"
              onClick={() =>
                setFilters({
                  types: [],
                  dateRange: "all",
                  status: "all",
                })
              }
              disabled={isLoading}
            >
              Clear Filters
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        <div className="lg:col-span-3 space-y-4">
          {isLoading ? (
            <Card className="card-elevated">
              <CardContent className="flex items-center justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </CardContent>
            </Card>
          ) : filteredResults.length === 0 ? (
            <Card className="card-elevated">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <SearchIcon className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <p className="text-lg font-semibold mb-2">No results found</p>
                <p className="text-sm text-muted-foreground text-center max-w-sm">
                  Try adjusting your search query or filters to find what you're looking for
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <p className="text-sm text-muted-foreground mb-4">
                Found <span className="font-semibold text-foreground">{filteredResults.length}</span> results
              </p>
              {filteredResults.map((result) => (
                <Card
                  key={`${result.type}-${result.id}`}
                  className="card-elevated hover:border-accent/30 hover:shadow-md transition-all cursor-pointer"
                  onClick={() => {
                    if (result.type === "dsr") navigate(`/dsr/${result.id}`)
                    if (result.type === "wsr") navigate(`/wsr/${result.id}`)
                    if (result.type === "user") navigate("/team")
                  }}
                >
                  <CardContent className="pt-6">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <div className={`p-2 rounded-lg ${typeColors[result.type]} mt-0.5`}>
                            {typeIcons[result.type]}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-base leading-tight">{result.title}</p>
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{result.preview}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {result.status && (
                            <Badge
                              variant="secondary"
                              className={statusBadgeColors[result.status] || "bg-muted"}
                            >
                              {result.status}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-border/50">
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <Badge variant="outline" className="text-xs">
                            {result.category}
                          </Badge>
                          {result.author && <span>by {result.author}</span>}
                          {result.date && (
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {result.date}
                            </div>
                          )}
                        </div>
                        <Button variant="ghost" size="sm">
                          View
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

