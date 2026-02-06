"use client"

import { Shield, LogOut, Menu } from "lucide-react"
import { Button } from "@/components/ui/button"

export function SuperAdminTopbar({
  platformUser,
  onLogout,
  onOpenSidebar,
}: {
  platformUser: { name?: string; platform_role?: string } | null
  onLogout: () => void
  onOpenSidebar: () => void
}) {
  return (
    <header className="bg-red-600 text-white shadow-lg shrink-0 sticky top-0 z-50">
      <div className="mx-auto w-full px-3 sm:px-4 md:px-6 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="md:hidden text-white hover:bg-red-700"
              onClick={onOpenSidebar}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <Shield className="h-6 w-6 shrink-0" />
            <div className="min-w-0">
              <h1 className="font-bold text-base sm:text-lg truncate">Super Admin Console</h1>
              <p className="text-[11px] sm:text-xs text-red-100 truncate">Platform-level governance</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block text-right max-w-[200px]">
              <p className="text-sm font-medium truncate">{platformUser?.name || "Platform User"}</p>
              <p className="text-xs text-red-100 truncate">{platformUser?.platform_role || ""}</p>
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={onLogout}
              className="text-white hover:bg-red-700"
            >
              <LogOut className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline text-sm">Logout</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  )
}

