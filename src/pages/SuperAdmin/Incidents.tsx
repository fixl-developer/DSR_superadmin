/**
 * INCIDENT MANAGEMENT (Platform)
 * =============================
 * Create and manage platform incidents.
 *
 * Incidents are operational metadata only (no tenant content).
 */

import { useEffect, useMemo, useState } from "react"
import { AlertTriangle, CheckCircle2, Plus, RefreshCw } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useToast } from "@/hooks/use-toast"
import { API_CONFIG } from "@/lib/api"

type Incident = {
  _id: string
  title: string
  description?: string
  severity: "low" | "medium" | "high" | "critical"
  status: "open" | "resolved"
  tenantId?: string | null
  createdAt: string
  resolvedAt?: string | null
  actions?: Array<{ at: string; actorEmail?: string; note: string }>
}

export default function Incidents() {
  const { toast } = useToast()
  const token = useMemo(() => localStorage.getItem("platformToken") || "", [])

  const [loading, setLoading] = useState(true)
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [status, setStatus] = useState<"open" | "resolved">("open")

  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [severity, setSeverity] = useState<Incident["severity"]>("medium")

  const [actionDialog, setActionDialog] = useState<{ open: boolean; incident: Incident | null; note: string; resolve: boolean }>({
    open: false,
    incident: null,
    note: "",
    resolve: false,
  })
  const [updating, setUpdating] = useState(false)

  const fetchIncidents = async () => {
    setLoading(true)
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/admin/incidents?status=${status}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error || "Failed to fetch incidents")
      setIncidents(Array.isArray(data?.data) ? data.data : [])
    } catch (err: any) {
      console.error(err)
      toast({ title: "Error", description: err?.message || "Failed to load incidents", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchIncidents()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  const createIncident = async () => {
    if (!title.trim()) {
      toast({ title: "Title required", description: "Provide an incident title.", variant: "destructive" })
      return
    }
    setCreating(true)
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/admin/incidents`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), description: description.trim(), severity }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error || "Failed to create incident")
      toast({ title: "Incident created", description: "Incident is now open." })
      setCreateOpen(false)
      setTitle("")
      setDescription("")
      setSeverity("medium")
      await fetchIncidents()
    } catch (err: any) {
      console.error(err)
      toast({ title: "Error", description: err?.message || "Failed to create incident", variant: "destructive" })
    } finally {
      setCreating(false)
    }
  }

  const submitUpdate = async () => {
    if (!actionDialog.incident) return
    if (!actionDialog.note.trim() && !actionDialog.resolve) {
      toast({ title: "Nothing to update", description: "Add a note or resolve the incident.", variant: "destructive" })
      return
    }
    setUpdating(true)
    try {
      const response = await fetch(`${API_CONFIG.BASE_URL}/api/admin/incidents/${actionDialog.incident._id}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          action_note: actionDialog.note.trim() ? actionDialog.note.trim() : undefined,
          resolve: actionDialog.resolve ? true : undefined,
        }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error || "Failed to update incident")
      toast({ title: "Updated", description: "Incident updated." })
      setActionDialog({ open: false, incident: null, note: "", resolve: false })
      await fetchIncidents()
    } catch (err: any) {
      console.error(err)
      toast({ title: "Error", description: err?.message || "Failed to update incident", variant: "destructive" })
    } finally {
      setUpdating(false)
    }
  }

  const severityBadge = (sev: Incident["severity"]) => {
    if (sev === "critical") return "bg-red-50 text-red-700 border-red-200"
    if (sev === "high") return "bg-orange-50 text-orange-700 border-orange-200"
    if (sev === "medium") return "bg-yellow-50 text-yellow-700 border-yellow-200"
    return "bg-gray-50 text-gray-700 border-gray-200"
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Incidents</h1>
          <p className="text-sm text-gray-600">Operational incident tracking (no tenant content).</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={status} onValueChange={(v) => setStatus(v as any)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={fetchIncidents} disabled={loading}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-600" />
            Incident list
          </CardTitle>
          <CardDescription>{status === "open" ? "Currently open incidents" : "Resolved incidents"}</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-sm text-gray-600">Loading…</div>
          ) : incidents.length === 0 ? (
            <div className="text-sm text-gray-600">No incidents.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {incidents.map((i) => (
                  <TableRow key={i._id}>
                    <TableCell>
                      <div className="font-medium">{i.title}</div>
                      {i.description ? <div className="text-xs text-gray-500 mt-1 line-clamp-2">{i.description}</div> : null}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={severityBadge(i.severity)}>
                        {i.severity}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={i.status === "open" ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-green-50 text-green-700 border-green-200"}>
                        {i.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">{new Date(i.createdAt).toLocaleString()}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setActionDialog({ open: true, incident: i, note: "", resolve: false })}
                      >
                        Update
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create incident</DialogTitle>
            <DialogDescription>Incidents are immutable audit records for platform operations.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., MongoDB latency spike" />
            </div>
            <div className="space-y-2">
              <Label>Severity</Label>
              <Select value={severity} onValueChange={(v) => setSeverity(v as any)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">low</SelectItem>
                  <SelectItem value="medium">medium</SelectItem>
                  <SelectItem value="high">high</SelectItem>
                  <SelectItem value="critical">critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createIncident} disabled={creating}>
              {creating ? "Creating…" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={actionDialog.open} onOpenChange={(open) => setActionDialog((s) => ({ ...s, open }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update incident</DialogTitle>
            <DialogDescription>Add an action note and/or resolve the incident.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-lg border p-3">
              <div className="font-medium">{actionDialog.incident?.title}</div>
              <div className="text-xs text-gray-500">{actionDialog.incident?._id}</div>
            </div>
            <div className="space-y-2">
              <Label>Action note</Label>
              <Textarea
                value={actionDialog.note}
                onChange={(e) => setActionDialog((s) => ({ ...s, note: e.target.value }))}
                rows={4}
                placeholder="What was done, mitigation, timeline notes…"
              />
            </div>
            {status === "open" && (
              <Button
                variant="outline"
                onClick={() => setActionDialog((s) => ({ ...s, resolve: !s.resolve }))}
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                {actionDialog.resolve ? "Will mark as resolved" : "Mark as resolved"}
              </Button>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog({ open: false, incident: null, note: "", resolve: false })}>
              Cancel
            </Button>
            <Button onClick={submitUpdate} disabled={updating}>
              {updating ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

