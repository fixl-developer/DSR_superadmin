/**
 * SUPER ADMIN LAYOUT
 * ==================
 * Separate namespace for platform operations
 * 
 * ACCESS: Platform roles ONLY
 * COMPLETELY SEPARATE from tenant UI
 */

import { Navigate } from 'react-router-dom';
import { TokenManager } from '@/lib/api';
import { SuperAdminShell } from '@/components/layout/SuperAdminShell';

export default function SuperAdminLayout() {
  const token = localStorage.getItem('platformToken');
  const userRaw = localStorage.getItem('platformUser');

  // Treat expired/invalid token as unauthenticated. Prefer TokenManager, fall back to legacy platformToken check.
  let hasValid = TokenManager.hasValidToken();
  if (!hasValid && token) {
    try {
      const payload = JSON.parse(atob(String(token).split('.')[1] || ''));
      hasValid = !!payload?.exp && payload.exp * 1000 > Date.now();
    } catch {
      hasValid = false;
    }
  }

  if (!hasValid || !userRaw) {
    localStorage.removeItem('platformToken');
    localStorage.removeItem('platformUser');
    TokenManager.clearTokens();
    return <Navigate to="/login" replace />;
  }

  try {
    JSON.parse(userRaw);
  } catch (error) {
    console.error('Failed to parse platform user:', error);
    localStorage.removeItem('platformToken');
    localStorage.removeItem('platformUser');
    TokenManager.clearTokens();
    return <Navigate to="/login" replace />;
  }

  return <SuperAdminShell platformUserRaw={userRaw} />;
}
