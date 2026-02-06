import type { LucideIcon } from "lucide-react"
import {
  AlertTriangle,
  Building2,
  ClipboardCheck,
  FileText,
  Flag,
  Home,
  KeyRound,
  Lock,
  PlugZap,
  Shield,
  ShieldCheck,
  Siren,
} from "lucide-react"

export type SuperAdminNavItem = {
  name: string
  href: string
  icon: LucideIcon
}

export const SUPERADMIN_NAVIGATION: SuperAdminNavItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: Home },
  { name: "Tenant Directory", href: "/tenants", icon: Building2 },
  { name: "Policy Registry", href: "/policies", icon: Shield },
  { name: "Override Manager", href: "/overrides", icon: AlertTriangle },
  { name: "Feature Flags", href: "/features", icon: Flag },
  { name: "Integrations", href: "/integrations", icon: PlugZap },
  { name: "Data Governance", href: "/data-governance", icon: ShieldCheck },
  { name: "Licenses", href: "/licenses", icon: KeyRound },
  { name: "Security", href: "/security", icon: Lock },
  { name: "Incidents", href: "/incidents", icon: AlertTriangle },
  { name: "Kill Switch", href: "/kill-switch", icon: Siren },
  { name: "Approvals", href: "/approvals", icon: ClipboardCheck },
  { name: "Audit Logs", href: "/audit", icon: FileText },
]

