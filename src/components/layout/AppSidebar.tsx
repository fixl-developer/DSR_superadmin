"use client"

import type React from "react"
import { useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { useTheme } from "@/contexts/ThemeContext"
import type { UserRole } from "@/types"
import {
  LayoutDashboard,
  FileText,
  Calendar,
  CheckSquare,
  BarChart3,
  Users,
  Building2,
  Settings,
  Shield,
  Activity,
  LogOut,
  Sun,
  Moon,
  Monitor,
  ChevronDown,
  Search,
  GitBranch,
  ClipboardCheck,
  Zap,
  TrendingUp,
  Award,
  Target,
  ChevronRight,
  Sparkles,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  roles: UserRole[]
  badge?: number
  badgeVariant?: "default" | "success" | "warning" | "destructive"
  category?: string
}

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["employee", "team_lead", "manager", "admin"],
    category: "main",
  },
  {
    label: "Daily Reports",
    href: "/dsr",
    icon: FileText,
    roles: ["employee", "team_lead", "manager", "admin"],
    category: "reports",
  },
  {
    label: "Weekly Reports",
    href: "/wsr",
    icon: Calendar,
    roles: ["employee", "team_lead", "manager", "admin"],
    category: "reports",
  },
  // {
  //   label: "Approvals",
  //   href: "/approvals",
  //   icon: CheckSquare,
  //   roles: ["team_lead", "manager", "admin"],
  //   badge: 5,
  //   badgeVariant: "warning",
  //   category: "management",
  // },
  {
    label: "Analytics",
    href: "/analytics",
    icon: BarChart3,
    roles: ["team_lead", "manager", "admin", "hr"],
    category: "insights",
  },
  {
    label: "Team",
    href: "/team",
    icon: Users,
    roles: ["team_lead", "manager", "admin", "hr"],
    category: "management",
  },
  // {
  //   label: "Search",
  //   href: "/search",
  //   icon: Search,
  //   roles: ["employee", "team_lead", "manager", "admin"],
  //   category: "main",
  // },
  {
    label: "Assignments",
    href: "/admin/assignments",
    icon: GitBranch,
    roles: ["admin", "hr"],
    category: "admin",
  },
  {
    label: "Departments",
    href: "/admin/departments",
    icon: Building2,
    roles: ["admin"],
    category: "admin",
  },
  {
    label: "Compliance",
    href: "/admin/compliance",
    icon: ClipboardCheck,
    roles: ["admin", "hr"],
    category: "admin",
  },
  // {
  //   label: "Users",
  //   href: "/admin/users",
  //   icon: Users,
  //   roles: ["admin", "hr"],
  //   category: "admin",
  // },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
    roles: ["employee", "team_lead", "manager", "admin"],
    category: "other",
  },
]

const categoryLabels: Record<string, string> = {
  main: "Main",
  reports: "Reports",
  management: "Management",
  insights: "Insights",
  admin: "Administration",
  other: "Other",
}

interface AppSidebarProps {
  collapsed?: boolean
}

export function AppSidebar({ collapsed = false }: AppSidebarProps) {
  const location = useLocation()
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const [hoveredItem, setHoveredItem] = useState<string | null>(null)

  if (!user) return null

  const filteredNavItems = navItems.filter((item) => item.roles.includes(user.role))

  // Group items by category
  const groupedItems = filteredNavItems.reduce((acc, item) => {
    const category = item.category || "other"
    if (!acc[category]) acc[category] = []
    acc[category].push(item)
    return acc
  }, {} as Record<string, NavItem[]>)

  const userInitials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case "admin":
        return "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
      case "hr":
        return "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20"
      case "manager":
        return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
      case "team_lead":
        return "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20"
      default:
        return "bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/20"
    }
  }

  const getRoleIcon = (role: UserRole) => {
    switch (role) {
      case "admin":
        return Shield
      case "hr":
        return Shield
      case "manager":
        return Target
      case "team_lead":
        return Award
      default:
        return Zap
    }
  }

  const RoleIcon = getRoleIcon(user.role)

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-border/40 bg-gradient-to-b from-background via-background to-muted/20 backdrop-blur-xl transition-all duration-300",
        collapsed ? "w-20" : "w-72",
      )}
    >
      {/* Logo & Brand */}
      <div className="relative flex h-16 items-center border-b border-border/40 px-4">
        <Link to="/dashboard" className="flex items-center gap-3 group">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary via-primary to-primary/80 shadow-lg shadow-primary/20 transition-all duration-300 group-hover:shadow-xl group-hover:shadow-primary/30 group-hover:scale-105">
            <FileText className="h-5 w-5 text-primary-foreground" />
            <div className="absolute inset-0 rounded-xl bg-gradient-to-tr from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="text-lg font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                ReportHub
              </span>
              <span className="text-[10px] text-muted-foreground font-medium tracking-wider uppercase">
                Enterprise
              </span>
            </div>
          )}
        </Link>
      </div>

      {/* User Profile Card */}
      {!collapsed && (
        <div className="mx-3 mt-4 mb-2">
          <div className="relative overflow-hidden rounded-xl border border-border/40 bg-gradient-to-br from-muted/50 to-muted/30 p-4 backdrop-blur-sm">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl" />
            <div className="relative flex items-center gap-3">
              <div className="relative">
                <Avatar className="h-12 w-12 border-2 border-primary/20 shadow-lg">
                  <AvatarFallback className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground text-sm font-semibold">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-green-500 border-2 border-background shadow-sm" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{user.name}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <RoleIcon className="h-3 w-3 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground capitalize truncate">
                    {user.role.replace("_", " ")}
                  </p>
                </div>
              </div>
            </div>
            <Badge
              className={cn(
                "mt-3 w-full justify-center border font-medium",
                getRoleBadgeColor(user.role)
              )}
            >
              <Sparkles className="h-3 w-3 mr-1" />
              {user.role === "admin" ? "Full Access" : "Active Member"}
            </Badge>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
        {Object.entries(groupedItems).map(([category, items], categoryIndex) => (
          <div key={category} className={cn(categoryIndex > 0 && "mt-6")}>
            {!collapsed && (
              <div className="flex items-center gap-2 px-3 mb-2">
                <span className="text-[11px] font-semibold text-muted-foreground/70 uppercase tracking-wider">
                  {categoryLabels[category]}
                </span>
                <div className="flex-1 h-px bg-border/30" />
              </div>
            )}
            <ul className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname.startsWith(item.href)
                const isHovered = hoveredItem === item.href

                return (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      onMouseEnter={() => setHoveredItem(item.href)}
                      onMouseLeave={() => setHoveredItem(null)}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                        collapsed && "justify-center px-0",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                      )}
                      title={collapsed ? item.label : undefined}
                    >
                      {/* Active indicator */}
                      {isActive && !collapsed && (
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary-foreground rounded-r-full" />
                      )}

                      {/* Icon with animation */}
                      <div className={cn(
                        "relative flex items-center justify-center transition-transform duration-200",
                        isHovered && !isActive && "scale-110"
                      )}>
                        <Icon className={cn(
                          "h-5 w-5 flex-shrink-0 transition-all duration-200",
                          isActive && "drop-shadow-sm"
                        )} />
                        {isActive && (
                          <div className="absolute inset-0 bg-primary-foreground/20 rounded-full blur-md" />
                        )}
                      </div>

                      {!collapsed && (
                        <>
                          <span className="flex-1 truncate">{item.label}</span>

                          {/* Badge */}
                          {item.badge && (
                            <Badge
                              variant={item.badgeVariant === "warning" ? "destructive" : "secondary"}
                              className={cn(
                                "h-5 min-w-5 px-1.5 text-[10px] font-bold",
                                item.badgeVariant === "success" && "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20",
                                item.badgeVariant === "warning" && "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
                                !isActive && "opacity-70 group-hover:opacity-100"
                              )}
                            >
                              {item.badge}
                            </Badge>
                          )}

                          {/* Hover arrow */}
                          {isHovered && !isActive && (
                            <ChevronRight className="h-4 w-4 opacity-50" />
                          )}
                        </>
                      )}

                      {/* Tooltip for collapsed state */}
                      {collapsed && isHovered && (
                        <div className="absolute left-full ml-2 px-3 py-2 bg-popover text-popover-foreground text-sm rounded-lg shadow-lg border border-border whitespace-nowrap z-50">
                          {item.label}
                          {item.badge && (
                            <Badge variant="secondary" className="ml-2">
                              {item.badge}
                            </Badge>
                          )}
                        </div>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Theme Switcher */}
      <div className="border-t border-border/40 p-3">
        <div className={cn(
          "flex items-center gap-1 rounded-lg bg-muted/30 p-1 backdrop-blur-sm",
          collapsed && "flex-col"
        )}>
          <button
            onClick={() => setTheme("light")}
            className={cn(
              "flex flex-1 items-center justify-center rounded-md p-2.5 transition-all duration-200",
              theme === "light"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-background/50"
            )}
            title="Light"
          >
            <Sun className="h-4 w-4" />
          </button>
          <button
            onClick={() => setTheme("dark")}
            className={cn(
              "flex flex-1 items-center justify-center rounded-md p-2.5 transition-all duration-200",
              theme === "dark"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-background/50"
            )}
            title="Dark"
          >
            <Moon className="h-4 w-4" />
          </button>
          <button
            onClick={() => setTheme("system")}
            className={cn(
              "flex flex-1 items-center justify-center rounded-md p-2.5 transition-all duration-200",
              theme === "system"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-background/50"
            )}
            title="System"
          >
            <Monitor className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* User Menu */}
      <div className="border-t border-border/40 p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className={cn(
                "group flex w-full items-center gap-3 rounded-lg p-2.5 transition-all duration-200 hover:bg-muted/50",
                collapsed && "justify-center"
              )}
            >
              <Avatar className="h-9 w-9 border-2 border-border/40 transition-all duration-200 group-hover:border-primary/40">
                <AvatarFallback className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground text-sm font-semibold">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              {!collapsed && (
                <>
                  <div className="flex-1 text-left min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground capitalize truncate">
                      {user.role.replace("_", " ")}
                    </p>
                  </div>
                  <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-hover:translate-y-0.5" />
                </>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64" sideOffset={8}>
            <DropdownMenuLabel>
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12 border-2 border-primary/20">
                  <AvatarFallback className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground font-semibold">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{user.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  <Badge className={cn("mt-1 text-[10px]", getRoleBadgeColor(user.role))}>
                    <RoleIcon className="h-3 w-3 mr-1" />
                    {user.role.replace("_", " ")}
                  </Badge>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/settings" className="cursor-pointer">
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  )
}
