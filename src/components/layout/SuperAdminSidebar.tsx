"use client"

import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"
import type { SuperAdminNavItem } from "@/components/layout/superadminNavigation"

export function SuperAdminSidebar({
  navigation,
  activePath,
  onNavigate,
  className,
}: {
  navigation: SuperAdminNavItem[]
  activePath: string
  onNavigate?: () => void
  className?: string
}) {
  const isActive = (href: string) =>
    activePath === href || (href !== "/dashboard" && activePath.startsWith(href))

  return (
    <aside className={cn("w-64 bg-white border-r shadow-sm overflow-hidden", className)}>
      <nav className="p-3 space-y-1 h-full overflow-y-auto">
        {navigation.map((item) => {
          const Icon = item.icon
          const active = isActive(item.href)
          return (
            <Link
              key={item.name}
              to={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-sm",
                active
                  ? "bg-red-50 text-red-600 font-semibold"
                  : "text-gray-700 hover:bg-gray-50"
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="truncate">{item.name}</span>
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}

