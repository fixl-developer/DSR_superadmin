/**
 * Hierarchy Context Provider
 * 
 * Manages assignments and provides hierarchy enforcement throughout the app
 */

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { Assignment, User } from '@/types';
import { useAuth } from './AuthContext';
import { apiClient } from '@/lib/api';

interface HierarchyContextType {
  assignments: Assignment[];
  isLoading: boolean;
  addAssignment: (assignment: Omit<Assignment, 'id' | 'createdAt'>) => Promise<void>;
  updateAssignment: (id: string, updates: Partial<Assignment>) => Promise<void>;
  removeAssignment: (id: string) => Promise<void>;
  getAssignmentsForUser: (userId: string) => Assignment[];
  getSeniorsForUser: (userId: string) => Assignment[];
  getJuniorsForUser: (userId: string) => Assignment[];
  validateAssignment: (userId: string, seniorId: string) => { valid: boolean; reason: string };
}

const HierarchyContext = createContext<HierarchyContextType | undefined>(undefined);

function parseAssignment(raw: any): Assignment {
  return {
    id: String(raw.id),
    userId: String(raw.userId),
    seniorId: String(raw.seniorId),
    assignmentType: raw.assignmentType,
    isPrimaryReviewer: !!raw.isPrimaryReviewer,
    canApprove: !!raw.canApprove,
    isActive: !!raw.isActive,
    startDate: raw.startDate ? new Date(raw.startDate) : new Date(),
    endDate: raw.endDate ? new Date(raw.endDate) : undefined,
    createdAt: raw.createdAt ? new Date(raw.createdAt) : new Date(),
    createdBy: String(raw.createdBy || ''),
  };
}

export function HierarchyProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadAssignments = async () => {
      setIsLoading(true);

      try {
        if (!user || !isAuthenticated) {
          setAssignments([]);
          return;
        }

        const response = await apiClient.get('/assignments');
        if (response.success && response.data) {
          setAssignments((response.data as any[]).map(parseAssignment));
        } else {
          setAssignments([]);
        }
      } catch (error) {
        console.error('Failed to load assignments:', error);
        setAssignments([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadAssignments();
  }, [user, isAuthenticated]);

  /**
   * Add new assignment
   */
  const addAssignment = useCallback(async (
    assignment: Omit<Assignment, 'id' | 'createdAt'>
  ) => {
    // Validate no circular dependency
    const validation = validateAssignment(assignment.userId, assignment.seniorId);
    if (!validation.valid) {
      throw new Error(validation.reason);
    }

    const payload = {
      userId: assignment.userId,
      seniorId: assignment.seniorId,
      assignmentType: assignment.assignmentType,
      isPrimaryReviewer: assignment.isPrimaryReviewer,
      canApprove: assignment.canApprove,
      startDate: assignment.startDate?.toISOString?.() || new Date().toISOString(),
      endDate: assignment.endDate?.toISOString?.() || undefined,
    };

    const response = await apiClient.post('/assignments', payload);
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Failed to create assignment');
    }

    setAssignments((prev) => [...prev, parseAssignment(response.data)]);
  }, [assignments]);

  /**
   * Update existing assignment
   */
  const updateAssignment = useCallback(async (
    id: string,
    updates: Partial<Assignment>
  ) => {
    const payload: any = {};
    if (updates.assignmentType !== undefined) payload.assignmentType = updates.assignmentType;
    if (updates.isPrimaryReviewer !== undefined) payload.isPrimaryReviewer = updates.isPrimaryReviewer;
    if (updates.canApprove !== undefined) payload.canApprove = updates.canApprove;
    if (updates.isActive !== undefined) payload.isActive = updates.isActive;
    if (updates.endDate !== undefined) payload.endDate = updates.endDate ? updates.endDate.toISOString() : null;

    const response = await apiClient.put(`/assignments/${id}`, payload);
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Failed to update assignment');
    }

    const updated = parseAssignment(response.data);
    setAssignments((prev) => prev.map((a) => (a.id === id ? updated : a)));
  }, []);

  /**
   * Remove assignment
   */
  const removeAssignment = useCallback(async (id: string) => {
    const response = await apiClient.delete(`/assignments/${id}`);
    if (!response.success) {
      throw new Error(response.error || 'Failed to delete assignment');
    }

    setAssignments((prev) => prev.filter((a) => a.id !== id));
  }, []);

  /**
   * Get all assignments for a user (both as junior and senior)
   */
  const getAssignmentsForUser = useCallback((userId: string): Assignment[] => {
    return assignments.filter(
      a => a.isActive && (a.userId === userId || a.seniorId === userId)
    );
  }, [assignments]);

  /**
   * Get seniors for a user (people they report to)
   */
  const getSeniorsForUser = useCallback((userId: string): Assignment[] => {
    return assignments.filter(a => a.isActive && a.userId === userId);
  }, [assignments]);

  /**
   * Get juniors for a user (people reporting to them)
   */
  const getJuniorsForUser = useCallback((userId: string): Assignment[] => {
    return assignments.filter(a => a.isActive && a.seniorId === userId);
  }, [assignments]);

  /**
   * Validate assignment doesn't create circular dependency
   */
  const validateAssignment = useCallback((
    userId: string,
    seniorId: string
  ): { valid: boolean; reason: string } => {
    // Cannot assign to self
    if (userId === seniorId) {
      return { valid: false, reason: 'Cannot assign user to themselves' };
    }

    // Check if this would create a circular dependency
    const visited = new Set<string>();
    const checkCircular = (currentId: string): boolean => {
      if (currentId === userId) return true;
      if (visited.has(currentId)) return false;
      visited.add(currentId);

      const seniors = assignments.filter(
        a => a.isActive && a.userId === currentId
      );

      for (const assignment of seniors) {
        if (checkCircular(assignment.seniorId)) {
          return true;
        }
      }

      return false;
    };

    if (checkCircular(seniorId)) {
      return { valid: false, reason: 'This assignment would create a circular dependency' };
    }

    return { valid: true, reason: 'Valid assignment' };
  }, [assignments]);

  return (
    <HierarchyContext.Provider
      value={{
        assignments,
        isLoading,
        addAssignment,
        updateAssignment,
        removeAssignment,
        getAssignmentsForUser,
        getSeniorsForUser,
        getJuniorsForUser,
        validateAssignment,
      }}
    >
      {children}
    </HierarchyContext.Provider>
  );
}

export function useHierarchy() {
  const context = useContext(HierarchyContext);
  if (context === undefined) {
    throw new Error('useHierarchy must be used within a HierarchyProvider');
  }
  return context;
}
