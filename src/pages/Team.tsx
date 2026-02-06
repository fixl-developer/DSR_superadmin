"use client"

import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { PageHeader } from "@/components/common/PageHeader"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { TeamCollaboration } from "@/components/team/TeamCollaboration"
import { apiClient } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import {
  Loader2,
  Mail,
  Search,
  Users,
  LayoutGrid,
  List,
  MoreHorizontal,
  Edit,
  Shield,
  Trash2,
  UserCheck,
  UserX,
  Plus,
  Upload
} from "lucide-react"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/contexts/AuthContext"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { UserRole } from "@/types"
import { UserDetailDialog } from "@/components/team/UserDetailDialog"

interface TeamMember {
  id: string
  name: string
  role: UserRole
  department: string
  departmentId?: string | null
  email: string
  isActive: boolean
  lastLoginAt?: string
  permissions?: string[]
}

const roleLabels: Record<string, string> = {
  admin: "Admin",
  manager: "Manager",
  team_lead: "Team Lead",
  employee: "Employee",
  hr: "HR",
  intern: "Intern",
}

const roleBadge: Record<string, string> = {
  admin: "bg-red-500 text-white hover:bg-red-600",
  manager: "bg-blue-500 text-white hover:bg-blue-600",
  team_lead: "bg-green-500 text-white hover:bg-green-600",
  employee: "bg-slate-500 text-white hover:bg-slate-600",
  hr: "bg-orange-500 text-white hover:bg-orange-600",
  intern: "bg-purple-500 text-white hover:bg-purple-600",
}

const roleIcon: Record<string, string> = {
  admin: "👑",
  manager: "👔",
  team_lead: "⭐",
  employee: "👤",
  hr: "👥",
  intern: "🎓",
}

export default function Team() {
  const { user } = useAuth()
  const { toast } = useToast()

  // Data State
  const [members, setMembers] = useState<TeamMember[]>([])
  const [activeDepartments, setActiveDepartments] = useState<Array<{ id: string; name: string; isActive: boolean }>>([])

  // UI State
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card')
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedDepartment, setSelectedDepartment] = useState("all")
  const [roleFilter, setRoleFilter] = useState("all")

  // Edit/Action State
  const [editOpen, setEditOpen] = useState(false)
  const [editSaving, setEditSaving] = useState(false)
  const [editUser, setEditUser] = useState<TeamMember | null>(null)

  // Detail View State
  const [detailOpen, setDetailOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<TeamMember | null>(null)

  // Form State
  const [editRole, setEditRole] = useState<UserRole>("employee")
  const [editDepartmentId, setEditDepartmentId] = useState<string>("")
  const [editPrimaryManagerId, setEditPrimaryManagerId] = useState<string>("")
  const [editIsActive, setEditIsActive] = useState(true)

  const isAdminOrHr = user?.role === "admin" || user?.role === "hr"

  // Load Data
  useEffect(() => {
    loadTeamData()
  }, [])

  // Load Departments for Edit Form
  useEffect(() => {
    if (isAdminOrHr) {
      const fetchDepartments = async () => {
        try {
          const res = await apiClient.get<{ success: boolean; data: any[] }>("/departments", { includeInactive: "true" })
          setActiveDepartments(Array.isArray(res?.data) ? res.data : [])
        } catch {
          setActiveDepartments([])
        }
      }
      fetchDepartments()
    }
  }, [isAdminOrHr])

  const loadTeamData = async () => {
    try {
      setLoading(true)
      const endpoint = isAdminOrHr ? "/users" : "/users/visible"

      const response = await apiClient.get<{ success: boolean; data: any[] }>(endpoint)

      if (response.success && response.data) {
        const rows = (response.data as any[]).map((u) => ({
          id: String(u.id),
          name: String(u.name),
          role: (String(u.role || "employee") as UserRole),
          department: String(u.department || "General"),
          departmentId: u.departmentId ?? null,
          email: String(u.email),
          isActive: !!u.isActive,
          lastLoginAt: u.lastLoginAt,
          permissions: Array.isArray(u.permissions) ? u.permissions : [],
        }))
        setMembers(rows)
      } else {
        setMembers([])
      }
    } catch (err: any) {
      console.error("Failed to load team:", err)
      toast({
        title: "Failed to load team",
        description: err?.message || "An error occurred",
        variant: "destructive",
      })
      setMembers([])
    } finally {
      setLoading(false)
    }
  }

  // Filters
  const uniqueDepartments = useMemo(
    () => ["all", ...new Set(members.map((m) => m.department))],
    [members]
  )

  const deptFilteredMembers = useMemo(() => {
    return selectedDepartment === 'all'
      ? members
      : members.filter(m => m.department === selectedDepartment)
  }, [members, selectedDepartment])

  const filteredMembers = useMemo(() => {
    return deptFilteredMembers.filter((member) => {
      const matchesSearch =
        member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.email.toLowerCase().includes(searchQuery.toLowerCase())

      const matchesRole = roleFilter === "all" || member.role === roleFilter

      return matchesSearch && matchesRole
    })
  }, [deptFilteredMembers, searchQuery, roleFilter])

  const countByRole = useMemo(() => {
    const counts: Record<string, number> = { admin: 0, manager: 0, team_lead: 0, employee: 0, hr: 0 }
    for (const m of deptFilteredMembers) counts[m.role] = (counts[m.role] || 0) + 1
    return counts
  }, [deptFilteredMembers])

  const managersForEdit = useMemo(() => {
    const deptId = editDepartmentId
    return members.filter((u) => {
      const isManager = u.role === "manager" || u.role === "team_lead"
      const sameDept = !deptId || String(u.departmentId || "") === String(deptId)
      return isManager && sameDept && u.id !== editUser?.id
    })
  }, [members, editDepartmentId, editUser])

  // Actions
  const openDetail = (u: TeamMember) => {
    setSelectedUser(u)
    setDetailOpen(true)
  }

  const openEdit = (u: TeamMember) => {
    setEditUser(u)
    setEditRole(u.role || "employee")
    setEditDepartmentId(String(u.departmentId || ""))
    setEditIsActive(!!u.isActive)
    // This logic for primaryManagerId ideally should fetch detailed user data if not present on list
    setEditPrimaryManagerId("")
    setEditOpen(true)
  }

  const saveEdit = async () => {
    if (!editUser) return
    setEditSaving(true)
    try {
      const payload: any = {
        role: editRole,
        departmentId: editDepartmentId || null,
        // Removed permissions from payload
        isActive: editIsActive,
      }
      if (editPrimaryManagerId) payload.primaryManagerId = editPrimaryManagerId

      const res = await apiClient.put<{ success: boolean; error?: string }>(`/users/${editUser.id}`, payload)
      if (!res?.success) throw new Error(res?.error || "Failed to update user")

      toast({ title: "Updated", description: "User updated successfully" })
      setEditOpen(false)
      setEditUser(null)
      loadTeamData()
    } catch (err: any) {
      toast({
        title: "Update failed",
        description: err?.error || err?.message || "Please try again",
        variant: "destructive",
      })
    } finally {
      setEditSaving(false)
    }
  }

  const handleDeactivateUser = async (userId: string) => {
    try {
      await apiClient.put(`/users/${userId}`, { isActive: false })
      toast({ title: "User deactivated", description: "User access revoked" })
      loadTeamData()
    } catch (error: any) {
      toast({ title: "Failed", description: error.message, variant: "destructive" })
    }
  }

  const handleActivateUser = async (userId: string) => {
    try {
      await apiClient.put(`/users/${userId}`, { isActive: true })
      toast({ title: "User activated", description: "User access restored" })
      loadTeamData()
    } catch (error: any) {
      toast({ title: "Failed", description: error.message, variant: "destructive" })
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this user? This action cannot be undone.")) return;
    try {
      const res = await apiClient.delete<{ success: boolean; error?: string }>(`/users/${userId}`)
      if (!res?.success) throw new Error(res?.error || "Failed to delete user")

      toast({ title: "User deleted", description: "User permanently removed" })
      loadTeamData()
    } catch (err: any) {
      toast({ title: "Delete failed", description: err?.message, variant: "destructive" })
    }
  }

  const getTimeAgo = (dateString?: string) => {
    if (!dateString) return "Never"
    const date = new Date(dateString)
    const now = new Date()
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (seconds < 60) return "Just now"
    if (seconds < 3600) return `${Math.floor(seconds / 60)} mins ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`
    return date.toLocaleDateString()
  }

  // --- Render Components ---

  const AdminActions = ({ member }: { member: TeamMember }) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="md:opacity-0 md:group-hover:opacity-100 transition-opacity">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Actions</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => openEdit(member)}>
          <Edit className="mr-2 h-4 w-4" /> Edit User
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => openEdit(member)}>
          <Shield className="mr-2 h-4 w-4" /> Change Role
        </DropdownMenuItem>
        {member.isActive ? (
          <DropdownMenuItem onClick={() => handleDeactivateUser(member.id)}>
            <UserX className="mr-2 h-4 w-4" /> Deactivate
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onClick={() => handleActivateUser(member.id)}>
            <UserCheck className="mr-2 h-4 w-4" /> Activate
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteUser(member.id)}>
          <Trash2 className="mr-2 h-4 w-4" /> Delete User
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        title="Team Directory"
        description="View all team members and manage users"
      >
        {isAdminOrHr && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <Upload className="mr-2 h-4 w-4" />
              Import
            </Button>
            <Button size="sm" asChild>
              <Link to="/admin/users/add">
                <Plus className="mr-2 h-4 w-4" />
                Add User
              </Link>
            </Button>
          </div>
        )}
      </PageHeader>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-slate-600">{deptFilteredMembers.length}</p>
              <p className="text-sm text-muted-foreground mt-1">Total Members</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-red-600">{countByRole.admin || 0}</p>
              <p className="text-sm text-muted-foreground mt-1">Admins</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-blue-600">{countByRole.manager || 0}</p>
              <p className="text-sm text-muted-foreground mt-1">Managers</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-green-600">{countByRole.team_lead || 0}</p>
              <p className="text-sm text-muted-foreground mt-1">Team Leads</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row gap-4 justify-between items-end md:items-center">
          <div className="relative flex-1 w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              disabled={loading}
            />
          </div>

          <div className="flex gap-2 items-center">
            <div className="flex bg-muted p-1 rounded-lg border shrink-0">
              <Button
                variant={viewMode === 'card' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('card')}
                className={viewMode === 'card' ? 'shadow-sm' : 'text-muted-foreground'}
              >
                <LayoutGrid className="mr-2 h-4 w-4" />
                Card
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className={viewMode === 'list' ? 'shadow-sm' : 'text-muted-foreground'}
              >
                <List className="mr-2 h-4 w-4" />
                List
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          {/* Dept Filters */}
          {uniqueDepartments.map((dept) => (
            <Button
              key={dept}
              variant={selectedDepartment === dept ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedDepartment(dept)}
              disabled={loading}
            >
              {dept === "all" ? "All Depts" : dept}
            </Button>
          ))}

          {/* Role Filter */}
          {isAdminOrHr && (
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[140px] h-9">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="hr">HR</SelectItem>
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="team_lead">Team Lead</SelectItem>
                <SelectItem value="employee">Employee</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : filteredMembers.length === 0 ? (
        <Card className="card-elevated">
          <CardContent className="py-10 text-center text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No team members found</p>
          </CardContent>
        </Card>
      ) : viewMode === 'card' ? (
        // CARD VIEW
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredMembers.map((member) => (
            <Card
              key={member.id}
              className="card-elevated hover:shadow-lg transition-all group relative cursor-pointer"
              onClick={() => openDetail(member)}
            >
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-accent/10 text-accent font-semibold text-lg">
                          {member.name.split(" ").map((n) => n[0]).join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-base">{roleIcon[member.role] || "👤"}</span>
                          <p className="font-semibold">{member.name}</p>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {roleLabels[member.role] || member.role.replace("_", " ")}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge className={roleBadge[member.role] || roleBadge.employee}>
                        {member.department}
                      </Badge>
                      {isAdminOrHr && (
                        <div className="absolute top-2 right-2" onClick={(e) => e.stopPropagation()}>
                          <AdminActions member={member} />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-border">
                    <Button variant="ghost" size="sm" className="w-full justify-start text-xs">
                      <Mail className="h-3 w-3 mr-2" />
                      {member.email}
                    </Button>
                  </div>

                  <div className="flex gap-2 pt-2 items-center justify-between">
                    <Badge variant="outline" className={member.isActive ? "text-green-600 border-green-200" : "text-muted-foreground"}>
                      {member.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {isAdminOrHr && member.lastLoginAt && (
                      <span className="text-[10px] text-muted-foreground">
                        Active {getTimeAgo(member.lastLoginAt)}
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        // LIST VIEW (Table)
        <div className="rounded-lg border border-border bg-card overflow-hidden card-elevated">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-b border-border">
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="hidden md:table-cell">Department</TableHead>
                <TableHead className="hidden sm:table-cell">Status</TableHead>
                {isAdminOrHr && <TableHead className="hidden lg:table-cell">Last Active</TableHead>}
                {isAdminOrHr && <TableHead className="w-12"></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMembers.map(member => (
                <TableRow
                  key={member.id}
                  className="group border-b border-border hover:bg-muted/30 cursor-pointer"
                  onClick={() => openDetail(member)}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-accent/10 text-accent text-xs font-semibold">
                          {member.name.split(" ").map((n) => n[0]).join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{member.name}</p>
                        <p className="text-sm text-muted-foreground">{member.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={roleBadge[member.role] || roleBadge.employee}>
                      {roleLabels[member.role] || String(member.role)}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">{member.department}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex items-center gap-2">
                      <div className={`h-2 w-2 rounded-full ${member.isActive ? "bg-emerald-500" : "bg-slate-400"}`} />
                      <span className="capitalize text-sm">{member.isActive ? 'Active' : 'Inactive'}</span>
                    </div>
                  </TableCell>
                  {isAdminOrHr && (
                    <TableCell className="hidden lg:table-cell text-muted-foreground text-sm">
                      {getTimeAgo(member.lastLoginAt)}
                    </TableCell>
                  )}
                  {isAdminOrHr && (
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <AdminActions member={member} />
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {!loading && <TeamCollaboration department={selectedDepartment} />}

      <UserDetailDialog
        user={selectedUser}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
      />

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              {editUser ? `${editUser.name} • ${editUser.email}` : ""}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={editRole} onValueChange={(v) => setEditRole(v as UserRole)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="employee">Employee</SelectItem>
                    <SelectItem value="team_lead">Team Lead</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    {user?.role === "admin" ? <SelectItem value="hr">HR</SelectItem> : null}
                    {user?.role === "admin" ? <SelectItem value="admin">Admin</SelectItem> : null}
                  </SelectContent>
                </Select>
                {user?.role === "hr" && editRole === "admin" ? (
                  <div className="text-xs text-destructive">HR cannot grant Admin role.</div>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label>Department</Label>
                <Select value={editDepartmentId} onValueChange={setEditDepartmentId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeDepartments.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Reporting Manager (Primary)</Label>
              <Select value={editPrimaryManagerId} onValueChange={setEditPrimaryManagerId}>
                <SelectTrigger>
                  <SelectValue placeholder="Optional" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__" disabled>
                    Select a manager (Load from API if needed)
                  </SelectItem>
                  {managersForEdit.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name} ({roleLabels[m.role]})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="text-xs text-muted-foreground">
                Assigns a primary reviewer. Visibility is upward only.
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <div className="text-sm font-medium">Active</div>
                <div className="text-xs text-muted-foreground">Allow user to sign in</div>
              </div>
              <Switch checked={editIsActive} onCheckedChange={setEditIsActive} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)} disabled={editSaving}>
              Cancel
            </Button>
            <Button onClick={saveEdit} disabled={editSaving || (user?.role === "hr" && editRole === "admin")}>
              {editSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
