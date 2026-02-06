import { useEffect, useMemo, useState } from "react"
import { PageHeader } from "@/components/common/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { apiClient } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { Loader2, Plus, Pencil } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { Navigate } from "react-router-dom"

interface Department {
  id: string
  name: string
  isActive: boolean
  createdAt?: string
  updatedAt?: string
}

export default function AdminDepartments() {
  const { user } = useAuth()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [departments, setDepartments] = useState<Department[]>([])
  const [search, setSearch] = useState("")

  const [createOpen, setCreateOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const [newName, setNewName] = useState("")

  const [editId, setEditId] = useState<string | null>(null)
  const [editName, setEditName] = useState("")
  const [editActive, setEditActive] = useState(true)

  const isAdmin = user?.role === "admin"
  if (!isAdmin) return <Navigate to="/dashboard" replace />

  const fetchDepartments = async () => {
    setLoading(true)
    try {
      const res = await apiClient.get<{ success: boolean; data?: Department[] }>("/departments", {
        includeInactive: "true",
      })
      setDepartments(Array.isArray(res?.data) ? res.data : [])
    } catch (err: any) {
      toast({
        title: "Failed to load departments",
        description: err?.error || err?.message || "Please try again",
        variant: "destructive",
      })
      setDepartments([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDepartments()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return departments
    return departments.filter((d) => d.name.toLowerCase().includes(q))
  }, [departments, search])

  const openEdit = (dep: Department) => {
    setEditId(dep.id)
    setEditName(dep.name)
    setEditActive(dep.isActive)
    setEditOpen(true)
  }

  const handleCreate = async () => {
    const name = newName.trim()
    if (!name) {
      toast({ title: "Validation", description: "Department name is required", variant: "destructive" })
      return
    }

    setSaving(true)
    try {
      const res = await apiClient.post("/departments", { name })
      if (!res?.success) throw new Error(res?.error || "Failed to create department")
      toast({ title: "Created", description: "Department created" })
      setCreateOpen(false)
      setNewName("")
      await fetchDepartments()
    } catch (err: any) {
      toast({
        title: "Create failed",
        description: err?.error || err?.message || "Please try again",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async () => {
    if (!editId) return
    const name = editName.trim()
    if (!name) {
      toast({ title: "Validation", description: "Department name is required", variant: "destructive" })
      return
    }

    setSaving(true)
    try {
      const res = await apiClient.put(`/departments/${editId}`, { name, isActive: editActive })
      if (!res?.success) throw new Error(res?.error || "Failed to update department")
      toast({ title: "Updated", description: "Department updated" })
      setEditOpen(false)
      await fetchDepartments()
    } catch (err: any) {
      toast({
        title: "Update failed",
        description: err?.error || err?.message || "Please try again",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Departments" description="Create and manage departments">
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Department
        </Button>
      </PageHeader>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          className="max-w-md"
          placeholder="Search departments…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-72">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((dep) => (
            <Card key={dep.id} className="card-elevated">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="truncate">{dep.name}</CardTitle>
                    <CardDescription className="mt-1">
                      {dep.isActive ? "Active" : "Inactive"}
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className={dep.isActive ? "bg-green-50 text-green-700 border-green-200" : ""}>
                    {dep.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex items-center justify-end">
                <Button variant="outline" size="sm" onClick={() => openEdit(dep)}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              </CardContent>
            </Card>
          ))}
          {filtered.length === 0 && (
            <div className="text-sm text-muted-foreground">No departments found.</div>
          )}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Department</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Name</Label>
            <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g., Engineering" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Department</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <Label>Status</Label>
                <div className="text-sm text-muted-foreground">{editActive ? "Active" : "Inactive"}</div>
              </div>
              <Switch checked={editActive} onCheckedChange={setEditActive} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleUpdate} disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

