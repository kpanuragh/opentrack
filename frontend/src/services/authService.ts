/**
 * Authentication service
 * Handles user login, registration, and token management
 */

import api from './api';
import type { User, AuthResponse, ApiResponse } from '../types';

class AuthService {
  /**
   * Register a new user
   */
  async register(email: string, password: string): Promise<AuthResponse> {
    try {
      const response = await api.post<ApiResponse<AuthResponse>>('/auth/register', {
        email,
        password,
      });

      if (response.data.success && response.data.data) {
        const { user, token } = response.data.data;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        return { user, token };
      }

      throw new Error(response.data.error || 'Registration failed');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Registration failed'
      );
    }
  }

  /**
   * Login user
   */
  async login(email: string, password: string): Promise<AuthResponse> {
    try {
      const response = await api.post<ApiResponse<AuthResponse>>('/auth/login', {
        email,
        password,
      });

      if (response.data.success && response.data.data) {
        const { user, token } = response.data.data;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        return { user, token };
      }

      throw new Error(response.data.error || 'Login failed');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Login failed'
      );
    }
  }

  /**
   * Logout user
   */
  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  /**
   * Get current user from localStorage
   */
  getCurrentUser(): User | null {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }

  /**
   * Get stored token
   */
  getToken(): string | null {
    return localStorage.getItem('token');
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  /**
   * Verify current user with backend
   */
  async verifyAuth(): Promise<User> {
    try {
      const response = await api.get<ApiResponse<User>>('/auth/me');

      if (response.data.success && response.data.data) {
        return response.data.data;
      }

      throw new Error('Failed to verify authentication');
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error || error.message || 'Authentication verification failed'
      );
    }
  }
}

export default new AuthService();
