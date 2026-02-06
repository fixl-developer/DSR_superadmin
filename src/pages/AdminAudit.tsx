"use client"

import { useEffect, useMemo, useState } from "react"
import { Navigate } from "react-router-dom"
import { PageHeader } from "@/components/common/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, Download, Filter, Activity, TrendingUp, Loader2 } from "lucide-react"
import { apiClient, API_CONFIG, TokenManager } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/AuthContext"

interface AuditLog {
  id: string
  timestamp: string | Date
  user: string
  action: string
  resource: string
  details: string
  ip: string
}

const actionColors: Record<string, string> = {
  CREATE: "bg-success/10 text-success border border-success/20",
  UPDATE: "bg-info/10 text-info border border-info/20",
  DELETE: "bg-destructive/10 text-destructive border border-destructive/20",
  APPROVE: "bg-success/10 text-success border border-success/20",
  REJECT: "bg-warning/10 text-warning border border-warning/20",
  LOGIN: "bg-muted text-muted-foreground",
  LOGOUT: "bg-muted text-muted-foreground",
}

export default function AdminAudit() {
  const { user } = useAuth()
  const { toast } = useToast()
  if (user?.role !== "admin") return <Navigate to="/dashboard" replace />
  const [searchQuery, setSearchQuery] = useState("")
  const [actionFilter, setActionFilter] = useState<string>("all")
  const [resourceFilter, setResourceFilter] = useState<string>("all")
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const response = await apiClient.get("/admin/audit?limit=500")
        if (response.success && response.data) {
          setLogs(response.data)
        } else {
          setLogs([])
        }
      } catch (err: any) {
        console.error("Failed to load audit logs:", err)
        toast({
          title: "Failed to load audit logs",
          description: err?.message || "An error occurred",
          variant: "destructive",
        })
        setLogs([])
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [toast])

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchesSearch =
        log.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(log.details || "").toLowerCase().includes(searchQuery.toLowerCase())
      const matchesAction = actionFilter === "all" || log.action === actionFilter
      const matchesResource = resourceFilter === "all" || log.resource === resourceFilter
      return matchesSearch && matchesAction && matchesResource
    })
  }, [logs, searchQuery, actionFilter, resourceFilter])

  const stats = [
    { label: "Total Activities", value: logs.length, icon: Activity },
    { label: "Today", value: logs.length, icon: TrendingUp },
    { label: "Users Active", value: new Set(logs.map((l) => l.user)).size },
    { label: "Critical Actions", value: logs.filter((l) => ["DELETE", "UPDATE"].includes(l.action)).length },
  ]

  const handleExport = async () => {
    try {
      const token = TokenManager.getAccessToken()
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/admin/audit/export`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      })
      if (!response.ok) {
        throw new Error("Export failed")
      }
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `tenant-audit-${new Date().toISOString()}.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
    } catch (err: any) {
      toast({
        title: "Export failed",
        description: err?.message || "An error occurred",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader title="Audit Logs" description="Track all system activities, changes, and user actions">
        <Button variant="outline" onClick={handleExport} disabled={loading}>
          <Download className="mr-2 h-4 w-4" />
          Export Report
        </Button>
      </PageHeader>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon
          return (
            <Card key={idx} className="card-elevated">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-3xl font-bold mt-2">{stat.value}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-accent/10 text-accent">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by user, action, or details..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Action" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              <SelectItem value="CREATE">Create</SelectItem>
              <SelectItem value="UPDATE">Update</SelectItem>
              <SelectItem value="DELETE">Delete</SelectItem>
              <SelectItem value="APPROVE">Approve</SelectItem>
              <SelectItem value="REJECT">Reject</SelectItem>
              <SelectItem value="LOGIN">Login</SelectItem>
            </SelectContent>
          </Select>
          <Select value={resourceFilter} onValueChange={setResourceFilter}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="Resource" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Resources</SelectItem>
              <SelectItem value="User">User</SelectItem>
              <SelectItem value="DSR">DSR</SelectItem>
              <SelectItem value="WSR">WSR</SelectItem>
              <SelectItem value="Settings">Settings</SelectItem>
              <SelectItem value="Session">Session</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="rounded-lg border border-border bg-card overflow-hidden card-elevated">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-b border-border">
                <TableHead className="w-40">Timestamp</TableHead>
                <TableHead>User</TableHead>
                <TableHead className="w-24">Action</TableHead>
                <TableHead className="w-24">Resource</TableHead>
                <TableHead className="hidden lg:table-cell">Details</TableHead>
                <TableHead className="hidden md:table-cell w-32">IP Address</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.map((log) => (
                <TableRow key={log.id} className="border-b border-border hover:bg-muted/30">
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {new Date(log.timestamp).toLocaleString()}
                  </TableCell>
                  <TableCell className="font-medium">{log.user}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={actionColors[log.action] || "bg-muted"}>
                      {log.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{log.resource}</TableCell>
                  <TableCell className="hidden lg:table-cell max-w-xs truncate text-sm text-muted-foreground">
                    {log.details}
                  </TableCell>
                  <TableCell className="hidden md:table-cell font-mono text-xs text-muted-foreground">{log.ip}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Showing {filteredLogs.length} of {logs.length} audit logs
        </span>
      </div>
    </div>
  )
}
