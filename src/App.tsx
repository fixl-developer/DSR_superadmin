import { Toaster } from "@/components/ui/toaster"
import { Toaster as Sonner } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"

// Super Admin Components
import SuperAdminLogin from "@/pages/SuperAdmin/SuperAdminLogin"
import SuperAdminLayout from "@/pages/SuperAdmin/SuperAdminLayout"
import SuperAdminDashboard from "@/pages/SuperAdmin/SuperAdminDashboard"
import TenantDirectory from "@/pages/SuperAdmin/TenantDirectory"
import TenantCreate from "@/pages/SuperAdmin/TenantCreate"
import TenantDetails from "@/pages/SuperAdmin/TenantDetails"
import PolicyRegistry from "@/pages/SuperAdmin/PolicyRegistry"
import OverrideManager from "@/pages/SuperAdmin/OverrideManager"
import FeatureFlags from "@/pages/SuperAdmin/FeatureFlags"
import AuditLogViewer from "@/pages/SuperAdmin/AuditLogViewer"
import DataGovernance from "@/pages/SuperAdmin/DataGovernance"
import Incidents from "@/pages/SuperAdmin/Incidents"
import KillSwitch from "@/pages/SuperAdmin/KillSwitch"
import Approvals from "@/pages/SuperAdmin/Approvals"
import Licenses from "@/pages/SuperAdmin/Licenses"
import IntegrationsHealth from "@/pages/SuperAdmin/IntegrationsHealth"
import Security from "@/pages/SuperAdmin/Security"

const queryClient = new QueryClient()

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<SuperAdminLogin />} />

          <Route element={<SuperAdminLayout />}>
            <Route path="/dashboard" element={<SuperAdminDashboard />} />
            <Route path="/tenants" element={<TenantDirectory />} />
            <Route path="/tenants/new" element={<TenantCreate />} />
            <Route path="/tenants/:id" element={<TenantDetails />} />
            <Route path="/policies" element={<PolicyRegistry />} />
            <Route path="/overrides" element={<OverrideManager />} />
            <Route path="/features" element={<FeatureFlags />} />
            <Route path="/data-governance" element={<DataGovernance />} />
            <Route path="/incidents" element={<Incidents />} />
            <Route path="/kill-switch" element={<KillSwitch />} />
            <Route path="/approvals" element={<Approvals />} />
            <Route path="/licenses" element={<Licenses />} />
            <Route path="/integrations" element={<IntegrationsHealth />} />
            <Route path="/security" element={<Security />} />
            <Route path="/audit" element={<AuditLogViewer />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
)

export default App
