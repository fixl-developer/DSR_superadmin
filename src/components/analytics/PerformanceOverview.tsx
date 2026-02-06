import type React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Target, TrendingUp, Users, Zap } from "lucide-react"

interface MetricData {
  label: string
  value: number
  target: number
  unit: string
  icon: React.ReactNode
  color: string
}

const metrics: MetricData[] = [
  {
    label: "Submission Rate",
    value: 92,
    target: 95,
    unit: "%",
    icon: <TrendingUp className="h-4 w-4" />,
    color: "bg-accent/10 text-accent",
  },
  {
    label: "Approval Rate",
    value: 93,
    target: 90,
    unit: "%",
    icon: <Target className="h-4 w-4" />,
    color: "bg-success/10 text-success",
  },
  {
    label: "Team Participation",
    value: 47,
    target: 50,
    unit: "users",
    icon: <Users className="h-4 w-4" />,
    color: "bg-info/10 text-info",
  },
  {
    label: "Avg Response Time",
    value: 8.2,
    target: 10,
    unit: "hours",
    icon: <Zap className="h-4 w-4" />,
    color: "bg-warning/10 text-warning",
  },
]

export function PerformanceOverview() {
  return (
    <Card className="card-elevated">
      <CardHeader>
        <CardTitle>Performance Overview</CardTitle>
        <CardDescription>Key metrics vs targets for the current period</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {metrics.map((metric) => {
            const percentage = (metric.value / metric.target) * 100
            const isAboveTarget = metric.value >= metric.target

            return (
              <div key={metric.label} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${metric.color}`}>{metric.icon}</div>
                    <div>
                      <p className="font-medium text-sm">{metric.label}</p>
                      <p className="text-xs text-muted-foreground">
                        Target: {metric.target}
                        {metric.unit}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-lg">
                      {metric.value}
                      <span className="text-sm text-muted-foreground ml-1">{metric.unit}</span>
                    </p>
                    <Badge
                      variant="secondary"
                      className={isAboveTarget ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}
                    >
                      {isAboveTarget ? "+" : ""}
                      {(((metric.value - metric.target) / metric.target) * 100).toFixed(1)}%
                    </Badge>
                  </div>
                </div>
                <div className="space-y-1">
                  <Progress value={Math.min(percentage, 100)} className="h-2" />
                  <p className="text-xs text-muted-foreground text-right">{percentage.toFixed(0)}% of target</p>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
