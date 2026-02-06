/**
 * DATA GOVERNANCE (Platform)
 * =========================
 * Super Admin / Security Admin tools:
 * - View & update tenant retention policy
 * - Create legal holds
 * - View legal holds
 */

import { useEffect, useMemo, useState } from "react"
import { ShieldCheck, Gavel, RefreshCw } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { API_CONFIG } from "@/lib/api"

type Tenant = {
  id: string
  name: string
  status: "active" | "trial" | "suspended" | "readonly"
}

type RetentionState = {
  tenantId: string
  retentionDays: number
  anonymizeOnRetention: boolean
  updatedAt?: string
  updatedById?: string | null
}

type LegalHold = {
  _id: string
  tenantId: string
  scopeType: "tenant" | "user" | "report"
  subjectId?: string
  reason: string
  active: boolean
  createdById: string
  createdAt: string
}

export default function DataGovernance() {
  const { toast } = useToast()
  const token = useMemo(() => localStorage.getItem("platformToken") || "", [])

  const [tenants, setTenants] = useState<Tenant[]>([])
  const [tenantId, setTenantId] = useState<string>("")
  const [loadingTenants, setLoadingTenants] = useState(true)

  const [retention, setRetention] = useState<RetentionState | null>(null)
  const [retentionDays, setRetentionDays] = useState("365")
  const [anonymizeOnRetention, setAnonymizeOnRetention] = useState(false)
  const [loadingRetention, setLoadingRetention] = useState(false)
  const [savingRetention, setSavingRetention] = useState(false)

  const [legalHolds, setLegalHolds] = useState<LegalHold[]>([])
  const [loadingHolds, setLoadingHolds] = useState(false)
  const [creatingHold, setCreatingHold] = useState(false)
  const [holdScope, setHoldScope] = useState<"tenant" | "user" | "report">("tenant")
  const [holdSubjectId, setHoldSubjectId] = useState("")
  const [holdReason, setHoldReason] = useState("")

  useEffect(() => {
    const loadTenants = async () => {
      setLoadingTenants(true)
      try {
        const response = await fetch(`${API_CONFIG.BASE_URL}/api/control-plane/superadmin/tenants`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!response.ok) throw new Error("Failed to fetch tenants")
        const data = await response.json()
        setTenants(Array.isArray(data?.data) ? data.data : [])
      } catch (err) {
        console.error(err)
        toast({ title: "Error", description: "Failed to load tenants", variant: "destructive" })
      } finally {
        setLoadingTenants(false)
      }
    }
    loadTenants()
  }, [token, toast])

  const loadRetention = async (targetTenantId: string) => {
    setLoadingRetention(true)
    try {
      const response = await fetch(
        `${API_CONFIG.BASE_URL}/api/data-governance/retention?tenantId=${encodeURIComponent(targetTenantId)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error || "Failed to load retention")

      const state = data?.data as RetentionState
      setRetention(state)
      setRetentionDays(String(state.retentionDays))
      setAnonymizeOnRetention(!!state.anonymizeOnRetention)
    } catch (err: any) {
      console.error(err)
      toast({ title: "Error", description: err?.message || "Failed to load retention", variant: "destructive" })
    } finally {
      setLoadingRetention(false)
    }
  }

  const loadLegalHolds = async (targetTenantId: string) => {
    setLoadingHolds(true)
    try {
      const response = await fetch(
        `${API_CONFIG.BASE_URL}/api/data-governance/legal-holds?tenantId=${encodeURIComponent(targetTenantId)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error || "Failed to load legal holds")
      setLegalHolds(Array.isArray(data?.data?.legalHolds) ? data.data.legalHolds : [])
    } catch (err: any) {
      console.error(err)
      toast({ title: "Error", description: err?.message || "Failed to load legal holds", variant: "destructive" })
    } finally {
      setLoadingHolds(false)
    }
  }

  const onSelectTenant = async (value: string) => {
    setTenantId(value)
    if (!value) return
    await Promise.all([loadRetention(value), loadLegalHolds(value)])
  }

  const saveRetention = async () => {
    if (!tenantId) return
    const days = Number(retentionDays)
    if (!Number.isFinite(days) || days < 1 || days > 3650) {
      toast({ title: "Invalid input", description: "Retention days must be 1–3650", variant: "destructive" })
      return
    }

    setSavingRetention(true)
    try {
      const response = await fetch(
        `${API_CONFIG.BASE_URL}/api/data-governance/retention?tenantId=${encodeURIComponent(tenantId)}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ retentionDays: days, anonymizeOnRetention }),
        }
      )
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error || "Failed to save retention")
      setRetention(data?.data)
      toast({ title: "Saved", description: "Retention policy updated." })
    } catch (err: any) {
      console.error(err)
      toast({ title: "Error", description: err?.message || "Failed to save retention", variant: "destructive" })
    } finally {
      setSavingRetention(false)
    }
  }

  const createHold = async () => {
    if (!tenantId) return
    if (!holdReason.trim()) {
      toast({ title: "Reason required", description: "Provide a reason for audit purposes.", variant: "destructive" })
      return
    }
    if (holdScope !== "tenant" && !holdSubjectId.trim()) {
      toast({ title: "Subject required", description: "Provide subjectId for user/report holds.", variant: "destructive" })
      return
    }

    setCreatingHold(true)
    try {
      const response = await fetch(
        `${API_CONFIG.BASE_URL}/api/data-governance/legal-hold?tenantId=${encodeURIComponent(tenantId)}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            scopeType: holdScope,
            subjectId: holdScope === "tenant" ? undefined : holdSubjectId.trim(),
            reason: holdReason.trim(),
          }),
        }
      )
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error || "Failed to create legal hold")

      toast({
        title: response.status === 202 ? "Approval requested" : "Legal hold created",
        description: data?.message || (response.status === 202 ? "Legal hold requires approval." : "Retention tools will respect this hold."),
      })
      setHoldReason("")
      setHoldSubjectId("")
      await loadLegalHolds(tenantId)
    } catch (err: any) {
      console.error(err)
      toast({ title: "Error", description: err?.message || "Failed to create legal hold", variant: "destructive" })
    } finally {
      setCreatingHold(false)
    }
  }

  const setHoldActive = async (holdId: string, active: boolean) => {
    if (!tenantId) return
    try {
      const response = await fetch(
        `${API_CONFIG.BASE_URL}/api/data-governance/legal-holds/${encodeURIComponent(holdId)}?tenantId=${encodeURIComponent(tenantId)}`,
        {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ active }),
        }
      )
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error || "Failed to update legal hold")
      await loadLegalHolds(tenantId)
      toast({
        title: response.status === 202 ? "Approval requested" : "Updated",
        description: data?.message || (response.status === 202 ? "Legal hold update requires approval." : `Legal hold ${active ? "activated" : "deactivated"}.`),
      })
    } catch (err: any) {
      console.error(err)
      toast({ title: "Error", description: err?.message || "Failed to update legal hold", variant: "destructive" })
    }
  }

  const selectedTenant = tenants.find((t) => t.id === tenantId)

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Data Governance</h1>
          <p className="text-sm text-gray-600">Retention rules and legal holds (platform governed).</p>
        </div>
        <Button
          variant="outline"
          onClick={() => tenantId && Promise.all([loadRetention(tenantId), loadLegalHolds(tenantId)])}
          disabled={!tenantId || loadingRetention || loadingHolds}
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Select tenant</CardTitle>
          <CardDescription>Choose the tenant you want to manage.</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingTenants ? (
            <div className="text-sm text-gray-600">Loading tenants…</div>
          ) : (
            <Select value={tenantId} onValueChange={onSelectTenant}>
              <SelectTrigger className="max-w-xl">
                <SelectValue placeholder="Select a tenant" />
              </SelectTrigger>
              <SelectContent>
                {tenants.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name} ({t.status})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {selectedTenant && (
            <div className="mt-3 text-sm text-gray-600">
              Tenant: <span className="font-medium">{selectedTenant.name}</span>
              <Badge variant="outline" className="ml-2">
                {selectedTenant.status}
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" />
              Retention policy
            </CardTitle>
            <CardDescription>View/update tenant retention settings.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!tenantId ? (
              <div className="text-sm text-gray-600">Select a tenant to edit retention.</div>
            ) : loadingRetention ? (
              <div className="text-sm text-gray-600">Loading retention…</div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label>Retention days</Label>
                  <Input value={retentionDays} onChange={(e) => setRetentionDays(e.target.value)} />
                  <div className="text-xs text-gray-500">1–3650 days</div>
                </div>
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <div className="text-sm font-medium">Anonymize on retention</div>
                    <div className="text-xs text-gray-500">Redact report content for data minimization</div>
                  </div>
                  <Switch checked={anonymizeOnRetention} onCheckedChange={setAnonymizeOnRetention} />
                </div>
                <Button onClick={saveRetention} disabled={savingRetention}>
                  {savingRetention ? "Saving..." : "Save retention"}
                </Button>
                {retention?.updatedAt && (
                  <div className="text-xs text-gray-500">
                    Updated: {new Date(retention.updatedAt).toLocaleString()}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gavel className="h-5 w-5" />
              Legal holds
            </CardTitle>
            <CardDescription>Create and view legal holds (security).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!tenantId ? (
              <div className="text-sm text-gray-600">Select a tenant to manage legal holds.</div>
            ) : (
              <>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Scope</Label>
                    <Select value={holdScope} onValueChange={(v) => setHoldScope(v as any)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="tenant">Tenant</SelectItem>
                        <SelectItem value="user">User</SelectItem>
                        <SelectItem value="report">Report</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Subject ID</Label>
                    <Input
                      value={holdSubjectId}
                      onChange={(e) => setHoldSubjectId(e.target.value)}
                      placeholder={holdScope === "user" ? "userId" : holdScope === "report" ? "reportId" : "N/A"}
                      disabled={holdScope === "tenant"}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Reason</Label>
                  <Textarea value={holdReason} onChange={(e) => setHoldReason(e.target.value)} rows={3} />
                </div>
                <Button onClick={createHold} disabled={creatingHold}>
                  {creatingHold ? "Creating..." : "Create legal hold"}
                </Button>

                <div className="pt-2">
                  <div className="text-sm font-medium mb-2">Current holds</div>
                  {loadingHolds ? (
                    <div className="text-sm text-gray-600">Loading holds…</div>
                  ) : legalHolds.length === 0 ? (
                    <div className="text-sm text-gray-600">No legal holds.</div>
                  ) : (
                    <div className="space-y-2">
                      {legalHolds.slice(0, 10).map((h) => (
                        <div key={h._id} className="rounded-lg border p-3">
                          <div className="flex items-center justify-between">
                            <div className="text-sm font-medium">
                              {h.scopeType.toUpperCase()}
                              {h.subjectId ? `: ${h.subjectId}` : ""}
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className={h.active ? "bg-green-50 text-green-700" : ""}>
                                {h.active ? "active" : "inactive"}
                              </Badge>
                              {h.active && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setHoldActive(h._id, false)}
                                >
                                  Deactivate
                                </Button>
                              )}
                            </div>
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {new Date(h.createdAt).toLocaleString()}
                          </div>
                          <div className="text-sm text-gray-700 mt-2 whitespace-pre-wrap">{h.reason}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
