export type Priority = 'Low' | 'Medium' | 'High';

export type ProjectStatus = 'Not Started' | 'In Progress' | 'Completed' | 'On Hold';

export type TaskStatus = 'To Do' | 'In Progress' | 'In Review' | 'Done';

export interface Project {
  id: string;
  name: string;
  description: string;
  startDate: string; // ISO yyyy-mm-dd
  dueDate: string;
  priority: Priority;
  status: ProjectStatus;
  memberIds: string[];
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  projectId: string;
  assigneeId: string | null;
  startDate: string;
  dueDate: string;
  priority: Priority;
  status: TaskStatus;
  createdAt: string;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  phone: string;
  color: string; // avatar color
  joinedDate: string;
}

export interface Activity {
  id: string;
  message: string;
  actor: string;
  timestamp: string; // ISO datetime
  type: 'project' | 'task' | 'member' | 'auth';
}

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: string;
  phone: string;
}

export const PROJECT_STATUSES: ProjectStatus[] = ['Not Started', 'In Progress', 'Completed', 'On Hold'];
export const TASK_STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'In Review', 'Done'];
export const PRIORITIES: Priority[] = ['Low', 'Medium', 'High'];
