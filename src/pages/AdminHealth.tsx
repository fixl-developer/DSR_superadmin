"use client"

import type React from "react"

import { useCallback, useEffect, useState } from "react"
import { Navigate } from "react-router-dom"
import { PageHeader } from "@/components/common/PageHeader"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Activity,
  Server,
  Database,
  Mail,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  TrendingUp,
} from "lucide-react"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { apiClient } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"

interface ServiceStatus {
  name: string
  status: "operational" | "degraded" | "down"
  latency: number
  uptime: number
  lastCheck: string
  icon: React.ComponentType<{ className?: string }>
}

const uptimeData = [
  { time: "00:00", uptime: 99.9 },
  { time: "04:00", uptime: 99.95 },
  { time: "08:00", uptime: 99.92 },
  { time: "12:00", uptime: 98.5 },
  { time: "16:00", uptime: 99.97 },
  { time: "20:00", uptime: 99.98 },
  { time: "24:00", uptime: 99.97 },
]

const statusConfig = {
  operational: {
    label: "Operational",
    color: "bg-success/10 text-success border border-success/20",
    icon: CheckCircle,
    iconColor: "text-success",
  },
  degraded: {
    label: "Degraded",
    color: "bg-warning/10 text-warning border border-warning/20",
    icon: AlertTriangle,
    iconColor: "text-warning",
  },
  down: {
    label: "Down",
    color: "bg-destructive/10 text-destructive border border-destructive/20",
    icon: XCircle,
    iconColor: "text-destructive",
  },
}

export default function AdminHealth() {
  const { user } = useAuth()
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [health, setHealth] = useState<any>(null)

  if (user?.role !== "admin") return <Navigate to="/dashboard" replace />

  const fetchHealth = useCallback(async () => {
    try {
      const response = await apiClient.get("/admin/health")
      if (response.success && response.data) {
        setHealth(response.data)
      }
    } catch (err) {
      console.error("Failed to load admin health:", err)
      setHealth(null)
    }
  }, [])

  useEffect(() => {
    fetchHealth()
  }, [fetchHealth])

  const handleRefresh = () => {
    setIsRefreshing(true)
    fetchHealth().finally(() => setTimeout(() => setIsRefreshing(false), 500))
  }

  const services: ServiceStatus[] = (health?.services || []).map((s: any) => {
    const name = String(s.name || "Service")
    const status = String(s.status || "operational") as ServiceStatus["status"]
    const icon =
      name.toLowerCase().includes("database") ? Database :
      name.toLowerCase().includes("email") ? Mail :
      name.toLowerCase().includes("background") ? Activity :
      Server

    return {
      name,
      status: status === "down" ? "down" : status === "degraded" ? "degraded" : "operational",
      latency: 0,
      uptime: status === "operational" ? 100 : status === "degraded" ? 90 : 0,
      lastCheck: "Just now",
      icon,
    }
  })

  const overallStatus = health?.status === "healthy" ? "operational" : "degraded"

  const OverallStatusIcon = statusConfig[overallStatus].icon
  const uptimeSeconds = Number(health?.uptimeSeconds || 0)
  const uptimeHours = Math.floor(uptimeSeconds / 3600)

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="System Health & Monitoring"
        description="Real-time status of all system services and infrastructure"
      >
        <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </PageHeader>

      {/* Overall Status */}
      <Card className="card-elevated border-l-4 border-l-success bg-gradient-to-br from-card to-card/50">
        <CardContent className="flex items-center justify-between py-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-full bg-accent/10">
              <OverallStatusIcon className={`h-6 w-6 ${statusConfig[overallStatus].iconColor}`} />
            </div>
            <div>
              <p className="text-lg font-semibold">
                System Status:{" "}
                <span className={statusConfig[overallStatus].iconColor}>{statusConfig[overallStatus].label}</span>
              </p>
              <p className="text-sm text-muted-foreground">
                Last checked: {health?.timestamp ? new Date(health.timestamp).toLocaleString() : "—"}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold">{uptimeHours}h</p>
            <p className="text-sm text-muted-foreground">Process uptime</p>
          </div>
        </CardContent>
      </Card>

      {/* Uptime Trend Chart */}
      <Card className="card-elevated">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-accent" />
            Uptime Trend
          </CardTitle>
          <CardDescription>System uptime over the last 24 hours</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={uptimeData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="time" className="text-xs fill-muted-foreground" />
                <YAxis domain={[98, 100]} className="text-xs fill-muted-foreground" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  formatter={(value) => `${value}%`}
                />
                <Line
                  type="monotone"
                  dataKey="uptime"
                  stroke="hsl(var(--success))"
                  strokeWidth={2}
                  dot={{ fill: "hsl(var(--success))", r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Services Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {services.map((service) => {
          const StatusIcon = statusConfig[service.status].icon
          const ServiceIcon = service.icon

          return (
            <Card key={service.name} className="card-elevated">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                      <ServiceIcon className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{service.name}</CardTitle>
                      <CardDescription className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {service.lastCheck}
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant="secondary" className={statusConfig[service.status].color}>
                    <StatusIcon className="mr-1 h-3 w-3" />
                    {statusConfig[service.status].label}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Latency</p>
                    <p className="text-2xl font-semibold">{service.latency}ms</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Uptime</p>
                    <p className="text-2xl font-semibold">{service.uptime}%</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Health Score</span>
                    <span className="font-medium">{service.uptime}%</span>
                  </div>
                  <Progress value={service.uptime} className="h-2" />
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Recent Incidents */}
      <Card className="card-elevated">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            Recent Incidents
          </CardTitle>
          <CardDescription>Past incidents affecting system availability</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start gap-4 rounded-lg border border-border p-4 hover:border-accent/30 transition-colors">
              <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="font-medium">Email Service Degradation</p>
                  <span className="text-xs text-muted-foreground">2 hours ago</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Increased latency on email delivery. Some emails may be delayed by up to 5 minutes.
                </p>
                <Badge variant="secondary" className="mt-2 bg-warning/10 text-warning border border-warning/20">
                  Investigating
                </Badge>
              </div>
            </div>
            <div className="flex items-start gap-4 rounded-lg border border-border p-4 opacity-70 hover:border-accent/30 transition-colors">
              <CheckCircle className="h-5 w-5 text-success mt-0.5" />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="font-medium">Database Maintenance</p>
                  <span className="text-xs text-muted-foreground">Yesterday</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Scheduled maintenance completed successfully. No data loss occurred.
                </p>
                <Badge variant="secondary" className="mt-2 bg-success/10 text-success border border-success/20">
                  Resolved
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
