import axios from 'axios';
import { User, AuthToken } from '@signedge/shared';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

export interface LoginResponse {
  user: User;
  tokens: AuthToken;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  organizationName: string;
}

class AuthService {
  private baseURL: string;

  constructor() {
    this.baseURL = `${API_URL}/auth`;
  }

  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await axios.post(`${this.baseURL}/login`, {
      email,
      password,
    });

    if (!response.data.success) {
      throw new Error(response.data.error || 'Login failed');
    }

    return response.data.data;
  }

  async register(data: RegisterData): Promise<LoginResponse> {
    const response = await axios.post(`${this.baseURL}/register`, data);

    if (!response.data.success) {
      throw new Error(response.data.error || 'Registration failed');
    }

    return response.data.data;
  }

  async refreshToken(refreshToken: string): Promise<AuthToken> {
    const response = await axios.post(`${this.baseURL}/refresh`, {
      refreshToken,
    });

    if (!response.data.success) {
      throw new Error(response.data.error || 'Token refresh failed');
    }

    return response.data.data.tokens;
  }

  async getProfile(token: string): Promise<User> {
    const response = await axios.get(`${this.baseURL}/profile`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get profile');
    }

    return response.data.data.user;
  }

  async updateProfile(token: string, data: { firstName?: string; lastName?: string }): Promise<User> {
    const response = await axios.put(`${this.baseURL}/profile`, data, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to update profile');
    }

    return response.data.data.user;
  }

  async changePassword(token: string, currentPassword: string, newPassword: string): Promise<void> {
    const response = await axios.put(
      `${this.baseURL}/password`,
      {
        currentPassword,
        newPassword,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to change password');
    }
  }

  async logout(token: string): Promise<void> {
    try {
      await axios.post(`${this.baseURL}/logout`, {}, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (error) {
      // Ignore logout errors as the user should be logged out locally anyway
      console.error('Logout error:', error);
    }
  }
}

export const authService = new AuthService();