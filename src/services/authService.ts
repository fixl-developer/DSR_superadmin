// Authentication Service
import { apiClient, TokenManager, handleApiError, type ApiResponse } from '@/lib/api';
import type { User, UserRole } from '@/types';

// Auth API Types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  department?: string;
}

// Authentication Service Class
class AuthService {
  /**
   * Login user with email and password
   */
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    try {
      const response = await apiClient.post<ApiResponse<LoginResponse>>(
        '/auth/login',
        credentials
      );

      if (response.success && response.data) {
        // Store tokens
        TokenManager.setAccessToken(response.data.accessToken);
        TokenManager.setRefreshToken(response.data.refreshToken);
        
        return response.data;
      }

      throw new Error(response.error || 'Login failed');
    } catch (error) {
      throw new Error(handleApiError(error, false));
    }
  }

  /**
   * Register new user
   */
  async register(userData: RegisterRequest): Promise<LoginResponse> {
    try {
      const response = await apiClient.post<ApiResponse<LoginResponse>>(
        '/auth/register',
        userData
      );

      if (response.success && response.data) {
        // Store tokens
        TokenManager.setAccessToken(response.data.accessToken);
        TokenManager.setRefreshToken(response.data.refreshToken);
        
        return response.data;
      }

      throw new Error(response.error || 'Registration failed');
    } catch (error) {
      throw new Error(handleApiError(error, false));
    }
  }

  /**
   * Logout user
   */
  async logout(): Promise<void> {
    try {
      // Call backend logout endpoint to invalidate tokens
      await apiClient.post('/auth/logout');
    } catch (error) {
      // Continue with logout even if backend call fails
      console.warn('Backend logout failed:', error);
    } finally {
      // Always clear local tokens
      TokenManager.clearTokens();
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(): Promise<string> {
    try {
      const refreshToken = TokenManager.getRefreshToken();
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await apiClient.post<ApiResponse<RefreshTokenResponse>>(
        '/auth/refresh',
        { refreshToken }
      );

      if (response.success && response.data) {
        TokenManager.setAccessToken(response.data.accessToken);
        TokenManager.setRefreshToken(response.data.refreshToken);
        
        return response.data.accessToken;
      }

      throw new Error(response.error || 'Token refresh failed');
    } catch (error) {
      TokenManager.clearTokens();
      throw new Error(handleApiError(error, false));
    }
  }

  /**
   * Get current user profile
   */
  async getCurrentUser(): Promise<User> {
    try {
      const response = await apiClient.get<ApiResponse<User>>('/auth/me');

      if (response.success && response.data) {
        return response.data;
      }

      throw new Error(response.error || 'Failed to get user profile');
    } catch (error) {
      throw new Error(handleApiError(error, false));
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(updates: Partial<User>): Promise<User> {
    try {
      const response = await apiClient.patch<ApiResponse<User>>(
        '/auth/profile',
        updates
      );

      if (response.success && response.data) {
        return response.data;
      }

      throw new Error(response.error || 'Failed to update profile');
    } catch (error) {
      throw new Error(handleApiError(error, false));
    }
  }

  /**
   * Change password
   */
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    try {
      const response = await apiClient.post<ApiResponse<void>>(
        '/auth/change-password',
        {
          currentPassword,
          newPassword,
        }
      );

      if (!response.success) {
        throw new Error(response.error || 'Failed to change password');
      }
    } catch (error) {
      throw new Error(handleApiError(error, false));
    }
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(email: string): Promise<void> {
    try {
      const response = await apiClient.post<ApiResponse<void>>(
        '/auth/forgot-password',
        { email }
      );

      if (!response.success) {
        throw new Error(response.error || 'Failed to request password reset');
      }
    } catch (error) {
      throw new Error(handleApiError(error, false));
    }
  }

  /**
   * Reset password with token
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    try {
      const response = await apiClient.post<ApiResponse<void>>(
        '/auth/reset-password',
        {
          token,
          newPassword,
        }
      );

      if (!response.success) {
        throw new Error(response.error || 'Failed to reset password');
      }
    } catch (error) {
      throw new Error(handleApiError(error, false));
    }
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return TokenManager.hasValidToken();
  }

  /**
   * Get stored access token
   */
  getAccessToken(): string | null {
    return TokenManager.getAccessToken();
  }

  /**
   * Demo login for development (fallback to mock data)
   */
  async demoLogin(role: UserRole): Promise<User> {
    // Mock user data for demo purposes
    const mockUsers: Record<UserRole, User> = {
      employee: {
        id: '1',
        email: 'john.doe@company.com',
        name: 'John Doe',
        role: 'employee',
        department: 'Engineering',
        isActive: true,
        createdAt: new Date('2023-01-15'),
        updatedAt: new Date('2024-01-15'),
      },
      team_lead: {
        id: '2',
        email: 'sarah.smith@company.com',
        name: 'Sarah Smith',
        role: 'team_lead',
        department: 'Engineering',
        isActive: true,
        createdAt: new Date('2022-06-10'),
        updatedAt: new Date('2024-01-15'),
      },
      manager: {
        id: '4',
        email: 'mike.manager@company.com',
        name: 'Mike Manager',
        role: 'manager',
        department: 'Engineering',
        isActive: true,
        createdAt: new Date('2021-03-20'),
        updatedAt: new Date('2024-01-15'),
      },
      admin: {
        id: '3',
        email: 'admin@company.com',
        name: 'Alex Admin',
        role: 'admin',
        department: 'IT',
        isActive: true,
        createdAt: new Date('2021-03-20'),
        updatedAt: new Date('2024-01-15'),
      },
    };

    return mockUsers[role];
  }
}

// Create singleton instance
export const authService = new AuthService();

// Export types
export type { LoginRequest, LoginResponse, RefreshTokenResponse, RegisterRequest };