import type { Activity, Member, Project, Task, User } from './types';

const TOKEN_KEY = 'projecthub_jwt_token';

// Use relative /api which Vite proxies to http://localhost:5000 in dev
const API_BASE = '/api';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

export async function request<T = any>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  let url = `${API_BASE}${endpoint}`;

  if (options.params) {
    const searchParams = new URLSearchParams();
    for (const [key, val] of Object.entries(options.params)) {
      if (val !== undefined && val !== '') {
        searchParams.append(key, String(val));
      }
    }
    const qs = searchParams.toString();
    if (qs) url += (url.includes('?') ? '&' : '?') + qs;
  }

  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string>),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.message || `Request failed with status ${response.status}`;
    const err = new Error(errorMsg);
    (err as any).status = response.status;
    (err as any).data = data;
    throw err;
  }

  return data;
}

export const authApi = {
  async register(data: { name: string; email: string; password: string }) {
    const res = await request<{ success: boolean; token: string; user: User; message: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.token) setToken(res.token);
    return res;
  },

  async login(email: string, password: string) {
    const res = await request<{ success: boolean; token: string; user: User; message: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.token) setToken(res.token);
    return res;
  },

  async me() {
    const res = await request<{ success: boolean; user: User }>('/auth/me');
    return res.user;
  },

  async forgotPassword(email: string) {
    return request<{ success: boolean; message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(email: string, newPassword: string) {
    return request<{ success: boolean; message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, newPassword }),
    });
  },

  async updateProfile(patch: Partial<Pick<User, 'name' | 'email' | 'phone' | 'role'>>) {
    return request<{ success: boolean; user: User; message: string }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  },

  async changePassword(currentPassword: string, newPassword: string) {
    return request<{ success: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  async logout() {
    try {
      await request('/auth/logout', { method: 'POST' });
    } catch {}
    setToken(null);
  },
};

export const projectsApi = {
  async getAll(params?: { search?: string; status?: string; priority?: string; sortBy?: string }) {
    const res = await request<{ success: boolean; data: Project[] }>('/projects', { params });
    return res.data;
  },

  async getById(id: string) {
    const res = await request<{ success: boolean; data: Project & { tasks: Task[] } }>(`/projects/${id}`);
    return res.data;
  },

  async create(data: Omit<Project, 'id' | 'createdAt'>) {
    const res = await request<{ success: boolean; data: Project; message: string }>('/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async update(id: string, patch: Partial<Project>) {
    const res = await request<{ success: boolean; data: Project; message: string }>(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    return res.data;
  },

  async delete(id: string) {
    return request<{ success: boolean; message: string }>(`/projects/${id}`, {
      method: 'DELETE',
    });
  },
};

export const tasksApi = {
  async getAll(params?: { search?: string; projectId?: string; assigneeId?: string; status?: string; priority?: string; overdueOnly?: boolean; sortBy?: string }) {
    const res = await request<{ success: boolean; data: Task[] }>('/tasks', { params });
    return res.data;
  },

  async getById(id: string) {
    const res = await request<{ success: boolean; data: Task }>(`/tasks/${id}`);
    return res.data;
  },

  async create(data: Omit<Task, 'id' | 'createdAt'>) {
    const res = await request<{ success: boolean; data: Task; message: string }>('/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async update(id: string, patch: Partial<Task>) {
    const res = await request<{ success: boolean; data: Task; message: string }>(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    return res.data;
  },

  async delete(id: string) {
    return request<{ success: boolean; message: string }>(`/tasks/${id}`, {
      method: 'DELETE',
    });
  },
};

export const teamApi = {
  async getAll(params?: { search?: string }) {
    const res = await request<{ success: boolean; data: Member[] }>('/team', { params });
    return res.data;
  },

  async getById(id: string) {
    const res = await request<{ success: boolean; data: Member }>(`/team/${id}`);
    return res.data;
  },

  async create(data: Omit<Member, 'id'> & { projectIds?: string[] }) {
    const res = await request<{ success: boolean; data: Member; message: string }>('/team', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async update(id: string, patch: Partial<Member> & { projectIds?: string[] }) {
    const res = await request<{ success: boolean; data: Member; message: string }>(`/team/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    return res.data;
  },

  async setProjects(memberId: string, projectIds: string[]) {
    return request<{ success: boolean; message: string }>(`/team/${memberId}/projects`, {
      method: 'PUT',
      body: JSON.stringify({ projectIds }),
    });
  },

  async delete(id: string) {
    return request<{ success: boolean; message: string }>(`/team/${id}`, {
      method: 'DELETE',
    });
  },
};

export const dashboardApi = {
  async getStats() {
    const res = await request<{ success: boolean; data: any }>('/dashboard/stats');
    return res.data;
  },
};

export const reportsApi = {
  async getReports() {
    const res = await request<{ success: boolean; data: any }>('/reports');
    return res.data;
  },
};

export const activitiesApi = {
  async getAll(limit = 50) {
    const res = await request<{ success: boolean; data: Activity[] }>('/activities', { params: { limit } });
    return res.data;
  },

  async create(actor: string, message: string, type: Activity['type'] = 'project') {
    const res = await request<{ success: boolean; data: Activity }>('/activities', {
      method: 'POST',
      body: JSON.stringify({ actor, message, type }),
    });
    return res.data;
  },
};
