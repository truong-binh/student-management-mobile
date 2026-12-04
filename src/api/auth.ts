import { api, requestEnvelope } from './client';
import type { AuthUser, User } from '../types/models';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResult {
  token: string;
  user: AuthUser;
}

export interface RegisterPayload {
  userCode: string;
  userCodeYear: string;
  email: string;
  password: string;
  fullName: string;
  className?: string;
  birthDate?: string;
}

export const authApi = {
  login: (payload: LoginPayload) => api.post<LoginResult>('/api/auth/login', payload),

  register: (payload: RegisterPayload) =>
    requestEnvelope<null>({ method: 'POST', url: '/api/auth/register', data: payload }),

  forgotPassword: (email: string) =>
    requestEnvelope<null>({ method: 'POST', url: '/api/auth/forgot-password', data: { email } }),

  resetPassword: (token: string, password: string) =>
    requestEnvelope<null>({ method: 'POST', url: '/api/auth/reset-password', data: { token, password } }),

  changePassword: (oldPassword: string, newPassword: string) =>
    requestEnvelope<null>({
      method: 'POST',
      url: '/api/auth/change-password',
      data: { oldPassword, newPassword },
    }),

  /** Không có /api/auth/me ở backend → dùng /api/users/:id để kiểm tra phiên & lấy hồ sơ. */
  getUser: (id: string) => api.get<User>(`/api/users/${id}`),
};
