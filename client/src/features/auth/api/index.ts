/**
 * Auth API Client Facade
 * This is the ONLY way auth-related code should access backend auth APIs.
 * Components must use authClient, not @/lib/api/auth directly.
 */

import { authApi } from '@/lib/api/auth';

export const authClient = {
  register: authApi.register,
  login: authApi.login,
  signInWithGoogle: authApi.signInWithGoogle,
  logout: authApi.logout,
  getSession: authApi.getSession,
  requestPasswordReset: authApi.requestPasswordReset,
  resetPassword: authApi.resetPassword,
};
