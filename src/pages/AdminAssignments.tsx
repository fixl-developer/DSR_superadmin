/**
 * Admin Assignments Management
 * 
 * Allows admins to create, modify, and delete reporting assignments
 */

import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useHierarchy } from '@/contexts/HierarchyContext';
import { apiClient } from '@/lib/api';
import { Plus, Trash2, Edit, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import type { Assignment } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
}

export default function AdminAssignments() {
  const { user } = useAuth();
  const { toast } = useToast();
  const {
    assignments,
    isLoading: assignmentsLoading,
    addAssignment,
    updateAssignment,
    removeAssignment,
    validateAssignment,
  } = useHierarchy();

  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    userId: '',
    seniorId: '',
    assignmentType: 'direct' as 'direct' | 'project' | 'dotted_line',
    isPrimaryReviewer: false,
    canApprove: true,
  });

  const isAdminOrHr = user?.role === 'admin' || user?.role === 'hr';
  if (!isAdminOrHr) return <Navigate to="/dashboard" replace />;

  // Fetch users from API
  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const response = await apiClient.get('/users');
      if (response.success && response.data) {
        setUsers(response.data);
      }
    } catch (error: any) {
      toast({
        title: 'Failed to load users',
        description: error.message || 'An error occurred',
        variant: 'destructive',
      });
    } finally {
      setUsersLoading(false);
    }
  };

  const handleAddAssignment = async () => {
    try {
      // Validate
      const validation = validateAssignment(formData.userId, formData.seniorId);
      if (!validation.valid) {
        toast({
          title: 'Invalid Assignment',
          description: validation.reason,
          variant: 'destructive',
        });
        return;
      }

      await addAssignment({
        ...formData,
        isActive: true,
        startDate: new Date(),
        createdBy: 'current_user', // Should be actual user ID
      });

      toast({
        title: 'Assignment Created',
        description: 'Reporting assignment has been created successfully.',
      });

      setShowAddForm(false);
      setFormData({
        userId: '',
        seniorId: '',
        assignmentType: 'direct',
        isPrimaryReviewer: false,
        canApprove: true,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to create assignment',
        variant: 'destructive',
      });
    }
  };

  const handleRemoveAssignment = async (id: string) => {
    try {
      await removeAssignment(id);
      toast({
        title: 'Assignment Removed',
        description: 'Reporting assignment has been removed.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to remove assignment',
        variant: 'destructive',
      });
    }
  };

  const handleToggleActive = async (assignment: Assignment) => {
    try {
      await updateAssignment(assignment.id, {
        isActive: !assignment.isActive,
      });
      toast({
        title: assignment.isActive ? 'Assignment Deactivated' : 'Assignment Activated',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update assignment',
        variant: 'destructive',
      });
    }
  };

  const getUserName = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user ? `${user.name} (${user.role})` : 'Unknown';
  };

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      ADMIN: 'Admin',
      MANAGER: 'Manager',
      LEAD: 'Team Lead',
      EMPLOYEE: 'Employee',
    };
    return labels[role] || role;
  };

  if (assignmentsLoading || usersLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Reporting Assignments"
        description="Manage reporting hierarchy and assignment relationships"
      >
        <Button onClick={() => setShowAddForm(!showAddForm)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Assignment
        </Button>
      </PageHeader>

      {/* Add Assignment Form */}
      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle>Create New Assignment</CardTitle>
            <CardDescription>
              Define who reports to whom. Assignments control report visibility.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="userId">User (Junior)</Label>
                <Select
                  value={formData.userId}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, userId: value }))}
                >
                  <SelectTrigger id="userId">
                    <SelectValue placeholder="Select user" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map(user => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name} - {getRoleLabel(user.role)} ({user.department})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="seniorId">Reports To (Senior)</Label>
                <Select
                  value={formData.seniorId}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, seniorId: value }))}
                >
                  <SelectTrigger id="seniorId">
                    <SelectValue placeholder="Select senior" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map(user => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name} - {getRoleLabel(user.role)} ({user.department})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="assignmentType">Assignment Type</Label>
                <Select
                  value={formData.assignmentType}
                  onValueChange={(value: any) => setFormData(prev => ({ ...prev, assignmentType: value }))}
                >
                  <SelectTrigger id="assignmentType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="direct">Direct Reporting</SelectItem>
                    <SelectItem value="project">Project Assignment</SelectItem>
                    <SelectItem value="dotted_line">Dotted Line</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="isPrimaryReviewer">Primary Reviewer</Label>
                <Select
                  value={formData.isPrimaryReviewer ? 'yes' : 'no'}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, isPrimaryReviewer: value === 'yes' }))}
                >
                  <SelectTrigger id="isPrimaryReviewer">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">Yes</SelectItem>
                    <SelectItem value="no">No</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="canApprove">Can Approve</Label>
                <Select
                  value={formData.canApprove ? 'yes' : 'no'}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, canApprove: value === 'yes' }))}
                >
                  <SelectTrigger id="canApprove">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">Yes</SelectItem>
                    <SelectItem value="no">No</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-4 border-t">
              <Button onClick={handleAddAssignment}>
                Create Assignment
              </Button>
              <Button variant="outline" onClick={() => setShowAddForm(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Assignments List */}
      <Card>
        <CardHeader>
          <CardTitle>Current Assignments</CardTitle>
          <CardDescription>
            {assignments.length} active assignment{assignments.length !== 1 ? 's' : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {assignments.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <AlertCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No assignments configured</p>
                <p className="text-sm">Create assignments to establish reporting hierarchy</p>
              </div>
            ) : (
              assignments.map(assignment => (
                <div
                  key={assignment.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <span className="font-medium">{getUserName(assignment.userId)}</span>
                      <span className="text-muted-foreground">→</span>
                      <span className="font-medium">{getUserName(assignment.seniorId)}</span>
                      
                      <Badge variant={assignment.isActive ? 'default' : 'secondary'}>
                        {assignment.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                      
                      <Badge variant="outline">
                        {assignment.assignmentType}
                      </Badge>
                      
                      {assignment.isPrimaryReviewer && (
                        <Badge variant="outline">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Primary
                        </Badge>
                      )}
                      
                      {assignment.canApprove && (
                        <Badge variant="outline">Can Approve</Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Created {assignment.createdAt.toLocaleDateString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleActive(assignment)}
                    >
                      {assignment.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRemoveAssignment(assignment.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Rules Card */}
      <Card>
        <CardHeader>
          <CardTitle>Assignment Rules</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
            <span>Reports are visible only to assigned seniors</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
            <span>One user can have multiple seniors (matrix reporting)</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 text-green-500 mt-0.5" />
            <span>Only one primary reviewer per user</span>
          </div>
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-red-500 mt-0.5" />
            <span>Circular assignments are forbidden</span>
          </div>
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-red-500 mt-0.5" />
            <span>Users cannot review their own reports</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
