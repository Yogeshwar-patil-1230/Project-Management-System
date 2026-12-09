import type { Task, Project, Priority, ProjectStatus, TaskStatus } from './types';

export const uid = (): string =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const todayISO = (): string => new Date().toISOString().slice(0, 10);

export const addDaysISO = (offset: number, from?: Date): string => {
  const d = from ? new Date(from) : new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

export const hoursAgoISO = (hours: number): string =>
  new Date(Date.now() - hours * 3600 * 1000).toISOString();

export const fmtDate = (iso: string): string => {
  if (!iso) return '—';
  return new Date(iso + (iso.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const fmtDateTime = (iso: string): string => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const timeAgo = (iso: string): string => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return fmtDate(iso.slice(0, 10));
};

export const isTaskOverdue = (t: Task): boolean =>
  t.status !== 'Done' && t.dueDate < todayISO();

export const isProjectOverdue = (p: Project): boolean =>
  p.status !== 'Completed' && p.dueDate < todayISO();

export const daysUntil = (iso: string): number => {
  const today = new Date(todayISO() + 'T00:00:00').getTime();
  const target = new Date(iso + 'T00:00:00').getTime();
  return Math.round((target - today) / 86400000);
};

export const projectProgress = (project: Project, tasks: Task[]): number => {
  const projectTasks = tasks.filter((t) => t.projectId === project.id);
  if (projectTasks.length === 0) return project.status === 'Completed' ? 100 : 0;
  const weights: Record<TaskStatus, number> = { 'To Do': 0, 'In Progress': 0.4, 'In Review': 0.75, Done: 1 };
  const total = projectTasks.reduce((sum, t) => sum + weights[t.status], 0);
  return Math.round((total / projectTasks.length) * 100);
};

export const initials = (name: string): string =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]!.toUpperCase())
    .join('');

export const isValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const priorityWeight: Record<Priority, number> = { High: 3, Medium: 2, Low: 1 };

export const statusWeight: Record<ProjectStatus, number> = {
  'In Progress': 4,
  'On Hold': 3,
  'Not Started': 2,
  Completed: 1,
};

export const AVATAR_COLORS = [
  '#2563eb', '#7c3aed', '#db2777', '#ea580c', '#059669',
  '#0891b2', '#4f46e5', '#c026d3', '#16a34a', '#dc2626',
];
