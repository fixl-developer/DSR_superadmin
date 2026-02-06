/**
 * TENANT CREATE
 * ============
 * Dedicated page for provisioning a new tenant (no modal).
 */

import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { apiClient, handleApiError } from "@/lib/api"
import { ArrowLeft, Loader2, Plus } from "lucide-react"

type CreateFormState = {
  name: string
  slug: string
  plan: string
  region: string
  seat_limit: string
  reason: string
  admin_name: string
  admin_email: string
  admin_password: string
  admin_confirm_password: string
  admin_department: string
}

const initialForm: CreateFormState = {
  name: "",
  slug: "",
  plan: "professional",
  region: "us",
  seat_limit: "0",
  reason: "",
  admin_name: "",
  admin_email: "",
  admin_password: "",
  admin_confirm_password: "",
  admin_department: "General",
}

export default function TenantCreate() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<CreateFormState>(initialForm)

  const seatLimit = useMemo(() => Number(form.seat_limit || 0), [form.seat_limit])
  const adminEmail = form.admin_email.trim()
  const adminPassword = String(form.admin_password || "")
  const adminConfirmPassword = String(form.admin_confirm_password || "")

  const anyAdminFieldFilled =
    !!adminEmail ||
    !!adminPassword ||
    !!adminConfirmPassword ||
    !!form.admin_name.trim() ||
    (!!form.admin_department.trim() && form.admin_department.trim() !== "General")

  const submit = async () => {
    if (!form.name.trim() || !form.reason.trim()) {
      toast({ title: "Error", description: "Name and reason are required", variant: "destructive" })
      return
    }

    if (!Number.isFinite(seatLimit) || seatLimit < 0) {
      toast({ title: "Error", description: "seat_limit must be a non-negative number", variant: "destructive" })
      return
    }

    if (anyAdminFieldFilled) {
      if (!adminEmail || !adminPassword) {
        toast({
          title: "Error",
          description: "To provision a tenant admin, admin email and password are required.",
          variant: "destructive",
        })
        return
      }
      if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(adminEmail)) {
        toast({ title: "Error", description: "Admin email is not a valid email address.", variant: "destructive" })
        return
      }
      if (adminPassword.length < 8) {
        toast({ title: "Error", description: "Admin password must be at least 8 characters.", variant: "destructive" })
        return
      }
      if (!adminConfirmPassword) {
        toast({ title: "Error", description: "Please confirm admin password.", variant: "destructive" })
        return
      }
      if (adminPassword !== adminConfirmPassword) {
        toast({ title: "Error", description: "Admin passwords do not match.", variant: "destructive" })
        return
      }
    }

    setSaving(true)
    try {
      const body = await apiClient.post<{ success: boolean; data?: any; message?: string; error?: string }>(
        "/control-plane/superadmin/tenants",
        {
          name: form.name.trim(),
          slug: form.slug.trim() || undefined,
          plan: form.plan.trim(),
          region: form.region.trim(),
          seat_limit: seatLimit,
          reason: form.reason.trim(),
          tenant_admin:
            adminEmail && adminPassword
              ? {
                  name: form.admin_name.trim() || "Tenant Admin",
                  email: adminEmail,
                  password: adminPassword.trim(),
                  department: form.admin_department.trim() || "General",
                }
              : undefined,
        }
      )

      toast({ title: "Success", description: body?.message || "Tenant created" })
      const tenantId = body?.data?.id
      if (tenantId) {
        navigate(`/tenants/${tenantId}`)
      } else {
        navigate("/tenants")
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: handleApiError(err, false) || err?.message || "Failed to create tenant",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Link to="/tenants">
              <Button variant="outline" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">Create Tenant</h1>
          </div>
          <p className="text-gray-600 mt-2">Provision a new tenant and optionally create the first tenant admin.</p>
        </div>
        <Button onClick={submit} disabled={saving} className="min-w-[140px]">
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
          Create
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Tenant Details</CardTitle>
            <CardDescription>Basic tenant properties used for onboarding and billing.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Name *</Label>
                <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Acme Corp" />
              </div>
              <div className="space-y-2">
                <Label>Slug (optional)</Label>
                <Input value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} placeholder="acme-corp" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Plan</Label>
                <Input value={form.plan} onChange={(e) => setForm((p) => ({ ...p, plan: e.target.value }))} placeholder="professional" />
              </div>
              <div className="space-y-2">
                <Label>Region</Label>
                <Input value={form.region} onChange={(e) => setForm((p) => ({ ...p, region: e.target.value }))} placeholder="us" />
              </div>
              <div className="space-y-2">
                <Label>Seat limit</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.seat_limit}
                  onChange={(e) => setForm((p) => ({ ...p, seat_limit: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Reason *</Label>
              <Textarea
                value={form.reason}
                onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                placeholder="Required for audit logging"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Provision Tenant Admin</CardTitle>
            <CardDescription>Optional: creates the first admin user for this tenant.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Admin name</Label>
              <Input value={form.admin_name} onChange={(e) => setForm((p) => ({ ...p, admin_name: e.target.value }))} placeholder="Tenant Admin" />
            </div>
            <div className="space-y-2">
              <Label>Department</Label>
              <Input
                value={form.admin_department}
                onChange={(e) => setForm((p) => ({ ...p, admin_department: e.target.value }))}
                placeholder="General"
              />
            </div>
            <div className="space-y-2">
              <Label>Admin email</Label>
              <Input
                value={form.admin_email}
                onChange={(e) => setForm((p) => ({ ...p, admin_email: e.target.value }))}
                placeholder="admin@tenant.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Admin password</Label>
              <Input
                type="password"
                value={form.admin_password}
                onChange={(e) => setForm((p) => ({ ...p, admin_password: e.target.value }))}
                placeholder="Set a strong password"
              />
            </div>
            <div className="space-y-2">
              <Label>Confirm password</Label>
              <Input
                type="password"
                value={form.admin_confirm_password}
                onChange={(e) => setForm((p) => ({ ...p, admin_confirm_password: e.target.value }))}
                placeholder="Re-enter password"
              />
            </div>
            <div className="text-xs text-gray-500">
              Leave email/password empty to create tenant without users.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

