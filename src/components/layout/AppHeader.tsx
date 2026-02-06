import { useState } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { Bell, Search, Menu, X, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { ApiHealthCheck } from "@/components/common/ApiHealthCheck"
import { cn } from "@/lib/utils"

interface AppHeaderProps {
  sidebarCollapsed: boolean
  onToggleSidebar: () => void
}

const mockNotifications = [
  {
    id: "1",
    title: "Report Approved",
    message: "Your DSR for Dec 15 has been approved",
    read: false,
    time: "5m ago",
  },
  {
    id: "2",
    title: "New Comment",
    message: "Sarah left a comment on your WSR",
    read: false,
    time: "1h ago",
  },
  {
    id: "3",
    title: "Reminder",
    message: "Don't forget to submit your WSR",
    read: true,
    time: "2h ago",
  },
]

export function AppHeader({ sidebarCollapsed, onToggleSidebar }: AppHeaderProps) {
  const { user } = useAuth()
  const [searchFocused, setSearchFocused] = useState(false)

  const unreadCount = mockNotifications.filter((n) => !n.read).length
  const isAdmin = user?.role === 'admin'

  return (
    <header
      className={cn(
        "fixed top-0 right-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 transition-all duration-300",
        sidebarCollapsed ? "left-16" : "left-64",
      )}
    >
      <div className="flex items-center gap-4">
        {/* Sidebar Toggle */}
        <Button variant="ghost" size="icon" onClick={onToggleSidebar} className="lg:flex">
          {sidebarCollapsed ? <Menu className="h-5 w-5" /> : <X className="h-5 w-5" />}
        </Button>

        <Link to="/search" className={cn("relative transition-all duration-200", searchFocused ? "w-80" : "w-64")}>
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search reports, users, comments..."
            className="pl-9"
            data-search-input
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            readOnly
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:flex">
            ⌘/
          </kbd>
        </Link>
      </div>

      <div className="flex items-center gap-2">
        {/* API Health Check */}
        <ApiHealthCheck showDetails className="hidden sm:flex" />

        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -right-1 -top-1 h-5 w-5 rounded-full p-0 text-xs flex items-center justify-center"
                >
                  {unreadCount}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 bg-popover">
            <DropdownMenuLabel className="flex items-center justify-between">
              Notifications
              {unreadCount > 0 && <Badge variant="secondary">{unreadCount} new</Badge>}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {mockNotifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className={cn(
                  "flex flex-col items-start gap-1 p-3 cursor-pointer",
                  !notification.read && "bg-accent/50",
                )}
              >
                <div className="flex w-full items-start justify-between">
                  <span className="font-medium text-sm">{notification.title}</span>
                  <span className="text-xs text-muted-foreground">{notification.time}</span>
                </div>
                <span className="text-xs text-muted-foreground">{notification.message}</span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="text-center justify-center text-sm text-accent cursor-pointer">
              <Link to="/search">View all notifications</Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
