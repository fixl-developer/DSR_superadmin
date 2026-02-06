import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { MessageSquare, Share2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface TeamActivity {
  id: string
  user: string
  action: string
  timestamp: string
  status?: string
  comments?: number
  department: string // Added department
}

const teamActivityData: TeamActivity[] = [
  {
    id: "1",
    user: "Sarah Smith",
    action: "Submitted Weekly Report",
    timestamp: "2 hours ago",
    status: "approved",
    comments: 2,
    department: "Marketing" // Mock department
  },
  {
    id: "2",
    user: "Mike Johnson",
    action: "Commented on DSR",
    timestamp: "4 hours ago",
    comments: 1,
    department: "Engineering" // Mock department
  },
  {
    id: "3",
    user: "Emily Davis",
    action: "Shared analytics dashboard",
    timestamp: "6 hours ago",
    department: "Product" // Mock department
  },
  {
    id: "4",
    user: "David Wilson",
    action: "Updated team goals",
    timestamp: "1 day ago",
    department: "Sales" // Mock department
  },
  {
    id: "5",
    user: "Jessica Brown",
    action: "Approved leave request",
    timestamp: "1 day ago",
    department: "HR" // Mock department
  },
]

interface TeamCollaborationProps {
  department: string
}

export function TeamCollaboration({ department }: TeamCollaborationProps) {
  const filteredActivity = department === 'all'
    ? teamActivityData
    : teamActivityData.filter(item => item.department === department)

  return (
    <Card className="card-elevated">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Share2 className="h-5 w-5" />
          Team Activity
        </CardTitle>
        <CardDescription>
          {department === 'all' ? "Recent team collaboration and updates" : `Recent updates from ${department} department`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {filteredActivity.length > 0 ? (
            filteredActivity.map((activity) => (
              <div
                key={activity.id}
                className="flex items-start gap-4 pb-4 border-b border-border last:border-0 last:pb-0"
              >
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-accent/10 text-accent text-sm font-semibold">
                    {activity.user
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-medium text-sm">{activity.user}</p>
                    <span className="text-xs text-muted-foreground">{activity.timestamp}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">{activity.action}</p>
                  <div className="flex items-center gap-2">
                    {activity.status && <Badge variant="secondary">{activity.status}</Badge>}
                    {activity.comments ? (
                      <Button variant="ghost" size="sm" className="h-7 gap-1 px-2">
                        <MessageSquare className="h-3 w-3" />
                        <span className="text-xs">{activity.comments}</span>
                      </Button>
                    ) : null}
                    <Badge variant="outline" className="text-[10px] h-5">{activity.department}</Badge>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No recent activity for this department.</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
