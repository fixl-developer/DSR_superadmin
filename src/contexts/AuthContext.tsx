import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { User } from '@/types';
import { authService } from '@/services/authService';
import { checkApiHealth } from '@/lib/api';
import { toast } from '@/hooks/use-toast';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isApiConnected: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isApiConnected, setIsApiConnected] = useState(true);

  // Check API connection on mount
  useEffect(() => {
    const checkConnection = async () => {
      const connected = await checkApiHealth();
      setIsApiConnected(connected);
      
      if (!connected) {
        toast({
          title: 'API Connection',
          description: 'Backend API is not available. Please start the backend server.',
          variant: 'default',
        });
      } else {
        console.log('✅ Backend API is connected and ready');
        toast({
          title: 'API Connected',
          description: 'Successfully connected to backend API.',
          variant: 'default',
        });
      }
    };

    checkConnection();
  }, []);

  useEffect(() => {
    const initializeAuth = async () => {
      setIsLoading(true);

      try {
        if (!isApiConnected) {
          setUser(null);
          return;
        }

        if (!authService.isAuthenticated()) {
          setUser(null);
          return;
        }

        const currentUser = await authService.getCurrentUser();
        setUser(currentUser);
      } catch (error) {
        console.error('Auth initialization failed:', error);
        // Clear invalid tokens and force login
        authService.logout();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, [isApiConnected]);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    
    try {
      if (!isApiConnected) {
        throw new Error('Backend API is not available. Please start the backend server.');
      }

      const response = await authService.login({ email, password });
      setUser(response.user);

      toast({
        title: 'Login Successful',
        description: `Welcome back, ${response.user.name}!`,
        variant: 'default',
      });
    } catch (error) {
      console.error('❌ Login error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      
      toast({
        title: 'Login Failed',
        description: errorMessage,
        variant: 'destructive',
      });
      
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [isApiConnected]);

  const logout = useCallback(async () => {
    setIsLoading(true);
    
    try {
      await authService.logout();
      
      setUser(null);
      
      toast({
        title: 'Logged Out',
        description: 'You have been successfully logged out.',
        variant: 'default',
      });
    } catch (error) {
      console.error('Logout error:', error);
      // Continue with logout even if API call fails
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!isApiConnected || !authService.isAuthenticated()) {
      return;
    }

    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      console.error('Failed to refresh user:', error);
      // If refresh fails, logout user
      await logout();
    }
  }, [isApiConnected, logout]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user && authService.isAuthenticated(),
        isApiConnected,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
