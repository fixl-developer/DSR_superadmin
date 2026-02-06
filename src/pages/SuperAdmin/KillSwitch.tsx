/**
 * GLOBAL KILL SWITCH (Platform)
 * =============================
 * Activates FORCE_DENY for all tenants (temporary).
 *
 * Use only during platform incidents.
 */

import { useMemo, useState } from "react"
import { AlertTriangle, ShieldAlert } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"
import { API_CONFIG } from "@/lib/api"

export default function KillSwitch() {
  const { toast } = useToast()
  const token = useMemo(() => localStorage.getItem("platformToken") || "", [])

  const [reason, setReason] = useState("")
  const [ticketId, setTicketId] = useState("")
  const [durationHours, setDurationHours] = useState("1")
  const [loading, setLoading] = useState(false)
  const [last, setLast] = useState<{ id: string; expires_at: string; label: string } | null>(null)

  const activate = async () => {
    const hours = Number(durationHours)
    if (!reason.trim() || !ticketId.trim()) {
      toast({ title: "Missing fields", description: "Reason and ticket id are required.", variant: "destructive" })
      return
    }
    if (!Number.isFinite(hours) || hours < 1 || hours > 168) {
      toast({ title: "Invalid duration", description: "duration_hours must be 1..168", variant: "destructive" })
      return
    }
    setLoading(true)
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/admin/kill-switch`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim(), ticket_id: ticketId.trim(), duration_hours: hours }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error || "Failed to activate kill switch")
      if (response.status === 202) {
        setLast(data?.data ? { id: data.data.approval_request_id, expires_at: data.data.expires_at, label: "Approval Request" } : null)
        toast({ title: "Approval requested", description: data?.message || "Kill switch activation requires approval." })
      } else {
        setLast(data?.data ? { id: data.data.id, expires_at: data.data.expires_at, label: "Override" } : null)
        toast({ title: "Activated", description: data?.message || "Global kill switch is now active." })
      }
    } catch (err: any) {
      console.error(err)
      toast({ title: "Error", description: err?.message || "Failed to activate kill switch", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Kill Switch</h1>
        <p className="text-sm text-gray-600">Emergency global write freeze via FORCE_DENY override.</p>
      </div>

      <Alert className="border-red-200 bg-red-50">
        <ShieldAlert className="h-4 w-4 text-red-600" />
        <AlertDescription className="text-red-800">
          This stops tenant write operations (submit/edit/approve, user updates, uploads, etc.) while active.
        </AlertDescription>
      </Alert>

      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="h-5 w-5" />
            Activate global kill switch
          </CardTitle>
          <CardDescription>Requires platform permission: FORCE_DENY.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Ticket ID</Label>
              <Input value={ticketId} onChange={(e) => setTicketId(e.target.value)} placeholder="INC-1234" />
            </div>
            <div className="space-y-2">
              <Label>Duration (hours)</Label>
              <Input value={durationHours} onChange={(e) => setDurationHours(e.target.value)} inputMode="numeric" />
              <div className="text-xs text-gray-500">1–168 hours</div>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Reason</Label>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} />
          </div>
          <Button onClick={activate} disabled={loading} className="bg-red-600 hover:bg-red-700">
            {loading ? "Activating..." : "Activate"}
          </Button>

          {last?.id && (
            <div className="rounded-lg border p-3 bg-white">
              <div className="text-sm">
                {last.label} ID: <span className="font-mono">{last.id}</span>
              </div>
              <div className="text-sm text-gray-600">Expires: {new Date(last.expires_at).toLocaleString()}</div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
