import { api } from './api';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'SALES' | 'MANAGER' | 'WAREHOUSE';
}

export const auth = {
  getToken: (): string | null => {
    return localStorage.getItem('erp_token');
  },

  getUser: (): User | null => {
    const data = localStorage.getItem('erp_user');
    if (!data) return null;
    try {
      return JSON.parse(data) as User;
    } catch {
      return null;
    }
  },

  setAuthSession: (token: string, user: User) => {
    localStorage.setItem('erp_token', token);
    localStorage.setItem('erp_user', JSON.stringify(user));
  },

  clearSession: () => {
    localStorage.removeItem('erp_token');
    localStorage.removeItem('erp_user');
  },

  isAuthenticated: (): boolean => {
    return !!localStorage.getItem('erp_token');
  },

  hasRole: (...allowedRoles: string[]): boolean => {
    const user = auth.getUser();
    if (!user) return false;
    return allowedRoles.includes(user.role);
  },

  fetchCurrentUser: async (): Promise<User | null> => {
    try {
      const res = await api.get('/auth/me');
      const user = res.data.user;
      localStorage.setItem('erp_user', JSON.stringify(user));
      return user;
    } catch (err) {
      auth.clearSession();
      return null;
    }
  },
};
