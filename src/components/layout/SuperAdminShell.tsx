"use client"

import { useMemo, useState } from "react"
import { Outlet, useLocation, useNavigate } from "react-router-dom"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { TokenManager } from "@/lib/api"
import { SUPERADMIN_NAVIGATION } from "@/components/layout/superadminNavigation"
import { SuperAdminSidebar } from "@/components/layout/SuperAdminSidebar"
import { SuperAdminTopbar } from "@/components/layout/SuperAdminTopbar"

export function SuperAdminShell({
  platformUserRaw,
}: {
  platformUserRaw: string
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const platformUser = useMemo(() => {
    try {
      return JSON.parse(platformUserRaw || "{}")
    } catch {
      return null
    }
  }, [platformUserRaw])

  const handleLogout = () => {
    localStorage.removeItem("platformToken")
    localStorage.removeItem("platformUser")
    TokenManager.clearTokens()
    navigate("/login")
  }

  return (
    <div className="h-screen bg-gray-50 flex flex-col overflow-hidden">
      <SuperAdminTopbar
        platformUser={platformUser}
        onLogout={handleLogout}
        onOpenSidebar={() => setMobileNavOpen(true)}
      />

      {/* Mobile nav */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="p-0 w-72">
          <SheetHeader className="px-4 py-3 border-b">
            <SheetTitle className="text-left">Navigation</SheetTitle>
          </SheetHeader>
          <SuperAdminSidebar
            navigation={SUPERADMIN_NAVIGATION}
            activePath={location.pathname}
            onNavigate={() => setMobileNavOpen(false)}
            className="w-full border-r-0 shadow-none h-[calc(100vh-56px)]"
          />
        </SheetContent>
      </Sheet>

      <div className="flex flex-1 w-full overflow-hidden">
        {/* Desktop sidebar */}
        <div className="hidden md:block shrink-0">
          <SuperAdminSidebar
            navigation={SUPERADMIN_NAVIGATION}
            activePath={location.pathname}
            className="h-full"
          />
        </div>

        {/* Main content */}
        <main className="flex-1 bg-gray-50 overflow-y-auto">
          <div className="min-h-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
