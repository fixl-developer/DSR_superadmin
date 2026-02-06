import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, AlertCircle, Clock } from "lucide-react"

interface ComplianceItem {
  id: string
  name: string
  status: "compliant" | "at-risk" | "non-compliant"
  percentage: number
  users: number
}

const complianceData: ComplianceItem[] = [
  {
    id: "1",
    name: "Daily Report Submission",
    status: "compliant",
    percentage: 95,
    users: 47,
  },
  {
    id: "2",
    name: "Timely Approvals",
    status: "compliant",
    percentage: 92,
    users: 12,
  },
  {
    id: "3",
    name: "Data Completeness",
    status: "at-risk",
    percentage: 88,
    users: 42,
  },
  {
    id: "4",
    name: "Weekend Coverage",
    status: "non-compliant",
    percentage: 65,
    users: 15,
  },
]

const statusConfig = {
  compliant: {
    label: "Compliant",
    color: "bg-success/10 text-success border border-success/20",
    icon: CheckCircle,
  },
  "at-risk": {
    label: "At Risk",
    color: "bg-warning/10 text-warning border border-warning/20",
    icon: AlertCircle,
  },
  "non-compliant": {
    label: "Non-Compliant",
    color: "bg-destructive/10 text-destructive border border-destructive/20",
    icon: Clock,
  },
}

export function ComplianceMetrics() {
  return (
    <Card className="card-elevated">
      <CardHeader>
        <CardTitle>Compliance Metrics</CardTitle>
        <CardDescription>System-wide compliance across key operational areas</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {complianceData.map((item) => {
            const config = statusConfig[item.status]
            const StatusIcon = config.icon

            return (
              <div
                key={item.id}
                className="flex items-center justify-between p-4 rounded-lg border border-border hover:border-accent/30 transition-colors"
              >
                <div className="flex items-center gap-3 flex-1">
                  <StatusIcon className="h-5 w-5" />
                  <div>
                    <p className="font-medium text-sm">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{item.users} affected users</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-semibold text-lg">{item.percentage}%</p>
                  </div>
                  <Badge variant="secondary" className={config.color}>
                    {config.label}
                  </Badge>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
