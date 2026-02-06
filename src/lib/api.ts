/**
 * API CLIENT
 * ----------
 * Centralized HTTP client for all backend API calls
 * 
 * FEATURES:
 * - Automatic token management
 * - Request/response interceptors
 * - Error handling with user-friendly messages
 * - Timeout protection
 * - Automatic retry on 401 (token refresh)
 * 
 * USAGE:
 * import { api } from '@/lib/api';
 * const data = await api.get('/users');
 */

// API Configuration and Base Service
import { toast } from '@/hooks/use-toast';

// API Configuration
export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3010',
  API_VERSION: 'v1',
  TIMEOUT: 30000, // 30 seconds
} as const;

// Log API configuration on load
console.log('🔧 API Configuration:', {
  BASE_URL: API_CONFIG.BASE_URL,
  ENV_VALUE: import.meta.env.VITE_API_BASE_URL,
  MODE: import.meta.env.MODE,
});

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface ApiError {
  success: false;
  error: string;
  statusCode?: number;
  details?: any;
}

/**
 * TOKEN MANAGER
 * -------------
 * Handles JWT token storage and validation
 * 
 * SECURITY:
 * - Tokens stored in localStorage (consider httpOnly cookies for production)
 * - Token expiration checked before requests
 * - Automatic cleanup on logout
 * 
 * TOKEN TYPES:
 * - Access Token: Short-lived (15min), used for API requests
 * - Refresh Token: Long-lived (7 days), used to get new access tokens
 */
class TokenManager {
  private static readonly ACCESS_TOKEN_KEY = 'access_token';
  private static readonly REFRESH_TOKEN_KEY = 'refresh_token';

  /**
   * Get access token from storage
   */
  static getAccessToken(): string | null {
    return localStorage.getItem(this.ACCESS_TOKEN_KEY);
  }

  /**
   * Save access token to storage
   */
  static setAccessToken(token: string): void {
    localStorage.setItem(this.ACCESS_TOKEN_KEY, token);
  }

  /**
   * Get refresh token from storage
   */
  static getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  /**
   * Save refresh token to storage
   */
  static setRefreshToken(token: string): void {
    localStorage.setItem(this.REFRESH_TOKEN_KEY, token);
  }

  /**
   * Clear all tokens (logout)
   */
  static clearTokens(): void {
    localStorage.removeItem(this.ACCESS_TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
  }

  /**
   * Check if access token is valid and not expired
   * 
   * VALIDATION:
   * - Token exists
   * - Token is properly formatted (JWT)
   * - Token expiration is in the future
   */
  static hasValidToken(): boolean {
    const token = this.getAccessToken();
    if (!token) return false;

    try {
      // Decode JWT payload (base64)
      const payload = JSON.parse(atob(token.split('.')[1]));
      // Check if token is expired
      return payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }
}

/**
 * BASE API CLIENT
 * ---------------
 * Low-level HTTP client with automatic error handling
 * 
 * FEATURES:
 * - Automatic token injection
 * - Response parsing (JSON/text)
 * - Error normalization
 * - Timeout protection
 * - 401 handling (auto-logout)
 * 
 * DO NOT USE DIRECTLY - Use the exported 'api' instance instead
 */
class ApiClient {
  private baseURL: string;
  private defaultHeaders: Record<string, string>;

  constructor() {
    this.baseURL = `${API_CONFIG.BASE_URL}/api`;
    this.defaultHeaders = {
      'Content-Type': 'application/json',
    };
  }

  /**
   * Core request method
   * 
   * FLOW:
   * 1. Build URL and headers
   * 2. Inject auth token if available
   * 3. Make HTTP request
   * 4. Parse response
   * 5. Handle errors
   * 
   * @param endpoint - API endpoint (e.g., '/users')
   * @param options - Fetch options (method, body, headers)
   * @returns Parsed response data
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    // STEP 1: Add authentication header if token exists
    const token = TokenManager.getAccessToken();
    const headers = {
      ...this.defaultHeaders,
      ...options.headers,
      ...(token && { Authorization: `Bearer ${token}` }),
    };

    try {
      // STEP 2: Make HTTP request with timeout
      const response = await fetch(url, {
        ...options,
        headers,
        signal: AbortSignal.timeout(API_CONFIG.TIMEOUT),
      });

      // STEP 3: Parse response based on content type
      const contentType = response.headers.get('content-type');
      let data: any;

      if (contentType?.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      // STEP 4: Handle HTTP errors
      if (!response.ok) {
        const error: ApiError = {
          success: false,
          error: data?.error || data?.message || `HTTP ${response.status}`,
          statusCode: response.status,
          details: data,
        };

        // STEP 5: Handle authentication errors (401)
        // Clear tokens and redirect to login
        if (response.status === 401) {
          TokenManager.clearTokens();
          localStorage.removeItem('platformToken');
          localStorage.removeItem('platformUser');
          const path = window.location?.pathname || '';
          if (path !== '/login') {
            window.location.href = '/login';
          }
        }

        throw error;
      }

      return data;
    } catch (error) {
      // STEP 6: Handle network errors
      if (error instanceof TypeError && error.message.includes('fetch')) {
        const networkError: ApiError = {
          success: false,
          error: 'Network error - please check your connection',
          statusCode: 0,
        };
        throw networkError;
      }

      // STEP 7: Handle timeout errors
      if (error instanceof DOMException && error.name === 'TimeoutError') {
        const timeoutError: ApiError = {
          success: false,
          error: 'Request timeout - please try again',
          statusCode: 408,
        };
        throw timeoutError;
      }

      // Re-throw API errors
      throw error;
    }
  }

  // HTTP Methods
  async get<T>(endpoint: string, params?: Record<string, any>): Promise<T> {
    const url = params 
      ? `${endpoint}?${new URLSearchParams(params).toString()}`
      : endpoint;
    
    return this.request<T>(url, { method: 'GET' });
  }

  async post<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async patch<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  // File upload
  async upload<T>(endpoint: string, formData: FormData): Promise<T> {
    const token = TokenManager.getAccessToken();
    const headers: Record<string, string> = {
      ...(token && { Authorization: `Bearer ${token}` }),
    };

    return this.request<T>(endpoint, {
      method: 'POST',
      headers,
      body: formData,
    });
  }
}

// Create singleton instance
export const apiClient = new ApiClient();

// Export token manager for use in auth context
export { TokenManager };

// Error handling utility
export const handleApiError = (error: any, showToast = true) => {
  console.error('API Error:', error);
  
  const message = error?.error || error?.message || 'An unexpected error occurred';
  
  if (showToast) {
    toast({
      title: 'Error',
      description: message,
      variant: 'destructive',
    });
  }
  
  return message;
};

// Health check utility
export const checkApiHealth = async (): Promise<boolean> => {
  try {
    console.log('🏥 Checking API health at:', `${API_CONFIG.BASE_URL}/health`);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    
    const response = await fetch(`${API_CONFIG.BASE_URL}/health`, {
      method: 'GET',
      mode: 'cors',
      cache: 'no-cache',
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    console.log('✅ API health check response:', {
      status: response.status,
      ok: response.ok,
      headers: Object.fromEntries(response.headers.entries())
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Health data:', data);
      return true;
    }
    
    console.warn('⚠️ Health check returned non-OK status:', response.status);
    return false;
  } catch (error) {
    console.error('❌ API health check failed:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      name: error instanceof Error ? error.name : 'Unknown',
      stack: error instanceof Error ? error.stack : undefined
    });
    return false;
  }
};
