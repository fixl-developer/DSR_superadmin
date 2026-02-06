import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
    Mail,
    Building2,
    Briefcase,
    Calendar,
    MapPin,
    Phone,
    Shield,
    FileBarChart,
    AlertCircle,
    CheckCircle2,
    Clock
} from "lucide-react"

interface UserDetailProps {
    user: any
    open: boolean
    onClose: () => void
}

export function UserDetailDialog({ user, open, onClose }: UserDetailProps) {
    if (!user) return null

    // Mock stats since real API might not provide them yet
    const stats = {
        totalDueDSR: 5,
        totalMissingDSR: 2,
        totalDueWSR: 1,
        totalMissingWSR: 0,
        monthDueDSR: 3,
        monthMissingDSR: 1,
        monthDueWSR: 1,
        monthMissingWSR: 0,
    }

    const joinDate = user.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    }) : "N/A"

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>User Profile</DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                    {/* Header Section */}
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-4 bg-muted/30 rounded-lg">
                        <Avatar className="h-20 w-20 border-2 border-background shadow-md">
                            <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold">
                                {user.name?.split(" ").map((n: string) => n[0]).join("")}
                            </AvatarFallback>
                        </Avatar>
                        <div className="text-center sm:text-left space-y-1 flex-1">
                            <h2 className="text-2xl font-bold">{user.name}</h2>
                            <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                                <Badge variant="secondary" className="gap-1">
                                    <Shield className="h-3 w-3" />
                                    {user.role}
                                </Badge>
                                <Badge variant="outline" className={user.isActive ? "text-green-600 border-green-200" : "text-muted-foreground"}>
                                    {user.isActive ? "Active" : "Inactive"}
                                </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground pt-1 flex items-center justify-center sm:justify-start gap-2">
                                <Calendar className="h-3 w-3" />
                                Joined {joinDate}
                            </p>
                        </div>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                        {/* Personal Info */}
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base font-medium flex items-center gap-2">
                                    <Briefcase className="h-4 w-4 text-primary" />
                                    Work & Personal Info
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4 text-sm">
                                <div className="grid grid-cols-[100px_1fr] items-center gap-2">
                                    <span className="text-muted-foreground flex items-center gap-2">
                                        <Mail className="h-3 w-3" /> Email
                                    </span>
                                    <span className="font-medium truncate">{user.email}</span>
                                </div>
                                <div className="grid grid-cols-[100px_1fr] items-center gap-2">
                                    <span className="text-muted-foreground flex items-center gap-2">
                                        <Building2 className="h-3 w-3" /> Dept
                                    </span>
                                    <span className="font-medium">{user.department}</span>
                                </div>
                                <div className="grid grid-cols-[100px_1fr] items-center gap-2">
                                    <span className="text-muted-foreground flex items-center gap-2">
                                        <MapPin className="h-3 w-3" /> Location
                                    </span>
                                    <span className="font-medium">Remote</span>
                                </div>
                                <div className="grid grid-cols-[100px_1fr] items-center gap-2">
                                    <span className="text-muted-foreground flex items-center gap-2">
                                        <Phone className="h-3 w-3" /> Phone
                                    </span>
                                    <span className="font-medium">+1 (555) 000-0000</span>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Performance/Report Stats */}
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base font-medium flex items-center gap-2">
                                    <FileBarChart className="h-4 w-4 text-primary" />
                                    Report Statistics
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* DSR Support */}
                                <div>
                                    <h4 className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Daily Reports (DSR)</h4>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="bg-red-50 dark:bg-red-900/10 p-2 rounded border border-red-100 dark:border-red-900/20 text-center">
                                            <div className="text-2xl font-bold text-red-600">{stats.totalMissingDSR}</div>
                                            <div className="text-[10px] text-muted-foreground">Total Missing</div>
                                        </div>
                                        <div className="bg-orange-50 dark:bg-orange-900/10 p-2 rounded border border-orange-100 dark:border-orange-900/20 text-center">
                                            <div className="text-2xl font-bold text-orange-600">{stats.monthMissingDSR}</div>
                                            <div className="text-[10px] text-muted-foreground">Missing (This Month)</div>
                                        </div>
                                    </div>
                                </div>

                                <Separator />

                                {/* WSR Support */}
                                <div>
                                    <h4 className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Weekly Reports (WSR)</h4>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="bg-red-50 dark:bg-red-900/10 p-2 rounded border border-red-100 dark:border-red-900/20 text-center">
                                            <div className="text-2xl font-bold text-red-600">{stats.totalMissingWSR}</div>
                                            <div className="text-[10px] text-muted-foreground">Total Missing</div>
                                        </div>
                                        <div className="bg-orange-50 dark:bg-orange-900/10 p-2 rounded border border-orange-100 dark:border-orange-900/20 text-center">
                                            <div className="text-2xl font-bold text-orange-600">{stats.monthMissingWSR}</div>
                                            <div className="text-[10px] text-muted-foreground">Missing (This Month)</div>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
