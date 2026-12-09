import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Activity, Member, Project, Task, User } from './types';
import { seedActivities, seedMembers, seedProjects, seedTasks, seedUsers } from './data';
import { uid } from './utils';
import {
  authApi,
  projectsApi,
  tasksApi,
  teamApi,
  activitiesApi,
  getToken,
  setToken,
} from './api';

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
}

interface StoreValue {
  projects: Project[];
  tasks: Task[];
  members: Member[];
  activities: Activity[];
  users: User[];
  user: User | null;
  loading: boolean;
  toasts: Toast[];
  notify: (type: Toast['type'], message: string) => void;
  dismissToast: (id: string) => void;
  // auth
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (data: { name: string; email: string; password: string }) => Promise<AuthResult>;
  logout: () => void;
  forgotPassword: (email: string) => Promise<AuthResult>;
  resetPassword: (email: string, newPassword: string) => Promise<AuthResult>;
  updateProfile: (patch: Partial<Pick<User, 'name' | 'email' | 'phone' | 'role'>>) => Promise<AuthResult>;
  changePassword: (current: string, next: string) => Promise<AuthResult>;
  // projects
  addProject: (data: Omit<Project, 'id' | 'createdAt'>) => Promise<void>;
  updateProject: (id: string, patch: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  // tasks
  addTask: (data: Omit<Task, 'id' | 'createdAt'>) => Promise<void>;
  updateTask: (id: string, patch: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  // members
  addMember: (data: Omit<Member, 'id'>) => Promise<string>;
  updateMember: (id: string, patch: Partial<Member>) => Promise<void>;
  deleteMember: (id: string) => Promise<void>;
  setMemberProjects: (memberId: string, projectIds: string[]) => Promise<void>;
  // misc
  resetDemoData: () => void;
  refreshData: () => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

export const useStore = (): StoreValue => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>(seedProjects);
  const [tasks, setTasks] = useState<Task[]>(seedTasks);
  const [members, setMembers] = useState<Member[]>(seedMembers);
  const [activities, setActivities] = useState<Activity[]>(seedActivities);
  const [users, setUsers] = useState<User[]>(seedUsers);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: Toast['type'], message: string) => {
      const id = uid();
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      window.setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast],
  );

  // Refresh all application data from the PostgreSQL REST API
  const refreshData = useCallback(async () => {
    try {
      const [projData, taskData, memberData, actData] = await Promise.all([
        projectsApi.getAll(),
        tasksApi.getAll(),
        teamApi.getAll(),
        activitiesApi.getAll(),
      ]);
      setProjects(projData);
      setTasks(taskData);
      setMembers(memberData);
      setActivities(actData);
    } catch (err: any) {
      console.warn('[Store] Could not refresh remote data:', err.message);
    }
  }, []);

  // Initial authentication check & data hydration
  useEffect(() => {
    let isMounted = true;
    async function initAuth() {
      const token = getToken();
      if (!token) {
        if (isMounted) setLoading(false);
        return;
      }
      try {
        const currentUser = await authApi.me();
        if (isMounted && currentUser) {
          setUser(currentUser);
          await refreshData();
        }
      } catch (err) {
        console.warn('[Store] Token invalid or expired, resetting session.');
        setToken(null);
        if (isMounted) setUser(null);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    initAuth();
    return () => {
      isMounted = false;
    };
  }, [refreshData]);

  // ---------------- auth ----------------
  const login = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      try {
        const res = await authApi.login(email, password);
        setUser(res.user);
        await refreshData();
        return { ok: true };
      } catch (err: any) {
        return { ok: false, error: err.message || 'Login failed.' };
      }
    },
    [refreshData],
  );

  const register = useCallback(
    async (data: { name: string; email: string; password: string }): Promise<AuthResult> => {
      try {
        const res = await authApi.register(data);
        setUser(res.user);
        await refreshData();
        return { ok: true };
      } catch (err: any) {
        return { ok: false, error: err.message || 'Registration failed.' };
      }
    },
    [refreshData],
  );

  const logout = useCallback(() => {
    authApi.logout();
    setUser(null);
  }, []);

  const forgotPassword = useCallback(async (email: string): Promise<AuthResult> => {
    try {
      await authApi.forgotPassword(email);
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err.message || 'Failed to request password reset.' };
    }
  }, []);

  const resetPassword = useCallback(async (email: string, newPassword: string): Promise<AuthResult> => {
    try {
      await authApi.resetPassword(email, newPassword);
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err.message || 'Failed to reset password.' };
    }
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Pick<User, 'name' | 'email' | 'phone' | 'role'>>): Promise<AuthResult> => {
      try {
        const res = await authApi.updateProfile(patch);
        setUser(res.user);
        return { ok: true };
      } catch (err: any) {
        return { ok: false, error: err.message || 'Failed to update profile.' };
      }
    },
    [],
  );

  const changePassword = useCallback(async (current: string, next: string): Promise<AuthResult> => {
    try {
      await authApi.changePassword(current, next);
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err.message || 'Failed to change password.' };
    }
  }, []);

  // ---------------- projects ----------------
  const addProject = useCallback(
    async (data: Omit<Project, 'id' | 'createdAt'>) => {
      try {
        const created = await projectsApi.create(data);
        setProjects((prev) => [created, ...prev]);
        notify('success', `Project “${created.name}” created successfully.`);
        // Refresh activities in background
        activitiesApi.getAll().then(setActivities).catch(() => {});
      } catch (err: any) {
        notify('error', err.message || 'Failed to create project.');
      }
    },
    [notify],
  );

  const updateProject = useCallback(
    async (id: string, patch: Partial<Project>) => {
      try {
        const updated = await projectsApi.update(id, patch);
        setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
        notify('success', 'Project updated successfully.');
        activitiesApi.getAll().then(setActivities).catch(() => {});
      } catch (err: any) {
        notify('error', err.message || 'Failed to update project.');
      }
    },
    [notify],
  );

  const deleteProject = useCallback(
    async (id: string) => {
      try {
        const proj = projects.find((p) => p.id === id);
        await projectsApi.delete(id);
        setProjects((prev) => prev.filter((p) => p.id !== id));
        setTasks((prev) => prev.filter((t) => t.projectId !== id));
        notify('success', `Project${proj ? ` “${proj.name}”` : ''} and its tasks were deleted.`);
        activitiesApi.getAll().then(setActivities).catch(() => {});
      } catch (err: any) {
        notify('error', err.message || 'Failed to delete project.');
      }
    },
    [projects, notify],
  );

  // ---------------- tasks ----------------
  const addTask = useCallback(
    async (data: Omit<Task, 'id' | 'createdAt'>) => {
      try {
        const created = await tasksApi.create(data);
        setTasks((prev) => [created, ...prev]);
        notify('success', `Task “${created.title}” added successfully.`);
        activitiesApi.getAll().then(setActivities).catch(() => {});
      } catch (err: any) {
        notify('error', err.message || 'Failed to add task.');
      }
    },
    [notify],
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<Task>) => {
      try {
        // Optimistic update
        setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
        const updated = await tasksApi.update(id, patch);
        setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
        notify('success', 'Task updated successfully.');
        activitiesApi.getAll().then(setActivities).catch(() => {});
      } catch (err: any) {
        notify('error', err.message || 'Failed to update task.');
        // Re-sync with server on error
        tasksApi.getAll().then(setTasks).catch(() => {});
      }
    },
    [notify],
  );

  const deleteTask = useCallback(
    async (id: string) => {
      try {
        const t = tasks.find((item) => item.id === id);
        await tasksApi.delete(id);
        setTasks((prev) => prev.filter((item) => item.id !== id));
        notify('success', `Task${t ? ` “${t.title}”` : ''} was deleted.`);
        activitiesApi.getAll().then(setActivities).catch(() => {});
      } catch (err: any) {
        notify('error', err.message || 'Failed to delete task.');
      }
    },
    [tasks, notify],
  );

  // ---------------- members ----------------
  const addMember = useCallback(
    async (data: Omit<Member, 'id'>): Promise<string> => {
      try {
        const created = await teamApi.create(data);
        setMembers((prev) => [...prev, created]);
        notify('success', `${created.name} was added to the team.`);
        activitiesApi.getAll().then(setActivities).catch(() => {});
        return created.id;
      } catch (err: any) {
        notify('error', err.message || 'Failed to add team member.');
        return '';
      }
    },
    [notify],
  );

  const updateMember = useCallback(
    async (id: string, patch: Partial<Member>) => {
      try {
        const updated = await teamApi.update(id, patch);
        setMembers((prev) => prev.map((m) => (m.id === id ? updated : m)));
        notify('success', 'Team member updated successfully.');
        activitiesApi.getAll().then(setActivities).catch(() => {});
      } catch (err: any) {
        notify('error', err.message || 'Failed to update team member.');
      }
    },
    [notify],
  );

  const deleteMember = useCallback(
    async (id: string) => {
      try {
        const member = members.find((m) => m.id === id);
        await teamApi.delete(id);
        setMembers((prev) => prev.filter((m) => m.id !== id));
        setProjects((prev) =>
          prev.map((p) => ({
            ...p,
            memberIds: p.memberIds.filter((mid) => mid !== id),
          })),
        );
        setTasks((prev) => prev.map((t) => (t.assigneeId === id ? { ...t, assigneeId: null } : t)));
        notify('success', `${member?.name ?? 'Member'} was removed from the team.`);
        activitiesApi.getAll().then(setActivities).catch(() => {});
      } catch (err: any) {
        notify('error', err.message || 'Failed to remove team member.');
      }
    },
    [members, notify],
  );

  const setMemberProjects = useCallback(async (memberId: string, projectIds: string[]) => {
    try {
      await teamApi.setProjects(memberId, projectIds);
      setProjects((prev) =>
        prev.map((p) => {
          const shouldBe = projectIds.includes(p.id);
          const isIn = p.memberIds.includes(memberId);
          if (shouldBe === isIn) return p;
          return {
            ...p,
            memberIds: shouldBe ? [...p.memberIds, memberId] : p.memberIds.filter((id) => id !== memberId),
          };
        }),
      );
    } catch (err: any) {
      console.error('Failed to set member projects:', err);
    }
  }, []);

  const resetDemoData = useCallback(async () => {
    try {
      await refreshData();
      notify('info', 'Data reloaded from PostgreSQL database.');
    } catch {
      notify('error', 'Failed to refresh data from server.');
    }
  }, [refreshData, notify]);

  const value: StoreValue = {
    projects,
    tasks,
    members,
    activities,
    users,
    user,
    loading,
    toasts,
    notify,
    dismissToast,
    login,
    register,
    logout,
    forgotPassword,
    resetPassword,
    updateProfile,
    changePassword,
    addProject,
    updateProject,
    deleteProject,
    addTask,
    updateTask,
    deleteTask,
    addMember,
    updateMember,
    deleteMember,
    setMemberProjects,
    resetDemoData,
    refreshData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
