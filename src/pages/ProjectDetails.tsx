import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Flag,
  ListTodo,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useStore } from '../lib/store';
import type { Task } from '../lib/types';
import { fmtDate, isProjectOverdue, isTaskOverdue, projectProgress } from '../lib/utils';
import ProjectModal from '../components/ProjectModal';
import TaskModal from '../components/TaskModal';
import {
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  IconButton,
  OverdueBadge,
  PriorityBadge,
  ProgressBar,
  ProjectStatusBadge,
  TaskStatusBadge,
} from '../components/ui';

export default function ProjectDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { projects, tasks, members, deleteProject, deleteTask, updateTask, setMemberProjects } = useStore();

  const project = projects.find((p) => p.id === id);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);

  const projectTasks = useMemo(
    () => (project ? tasks.filter((t) => t.projectId === project.id) : []),
    [tasks, project],
  );
  const team = useMemo(
    () => (project ? project.memberIds.map((mid) => members.find((m) => m.id === mid)).filter(Boolean) : []),
    [project, members],
  );
  const unassignedMembers = members.filter((m) => !project?.memberIds.includes(m.id));

  if (!project) {
    return (
      <EmptyState
        icon={<Flag className="h-7 w-7" />}
        title="Project not found"
        description="The project you are looking for doesn’t exist or has been deleted."
        action={
          <Link to="/projects">
            <Button variant="outline" icon={<ArrowLeft className="h-4 w-4" />}>
              Back to Projects
            </Button>
          </Link>
        }
      />
    );
  }

  const progress = projectProgress(project, tasks);
  const overdue = isProjectOverdue(project);
  const overdueTasks = projectTasks.filter(isTaskOverdue).length;

  const removeMember = (memberId: string) => {
    setMemberProjects(
      memberId,
      projects.filter((p) => p.id !== project.id && p.memberIds.includes(memberId)).map((p) => p.id),
    );
  };

  return (
    <div>
      <Link
        to="/projects"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition-colors hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Projects
      </Link>

      {/* Header card */}
      <Card className="mb-6 p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <ProjectStatusBadge status={project.status} />
              <PriorityBadge priority={project.priority} />
              {overdue && <OverdueBadge />}
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{project.name}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
              {project.description || 'No description provided.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-slate-400" />
                Start: <strong>{fmtDate(project.startDate)}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Flag className="h-4 w-4 text-slate-400" />
                Due: <strong>{fmtDate(project.dueDate)}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ListTodo className="h-4 w-4 text-slate-400" />
                Tasks: <strong>{projectTasks.length}</strong>
                {overdueTasks > 0 && <span className="font-semibold text-red-600">({overdueTasks} overdue)</span>}
              </span>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="outline" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditOpen(true)}>
              Edit
            </Button>
            <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDeleteOpen(true)}>
              Delete
            </Button>
          </div>
        </div>
        <div className="mt-6">
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="font-medium text-slate-600">Overall progress</span>
            <span className="font-bold text-slate-900">{progress}%</span>
          </div>
          <ProgressBar value={progress} className="h-2.5" />
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Tasks */}
        <Card className="xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">Project Tasks</h2>
            <Button
              size="sm"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingTask(null);
                setTaskModalOpen(true);
              }}
            >
              Add Task
            </Button>
          </div>
          {projectTasks.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<ListTodo className="h-7 w-7" />}
                title="No tasks in this project"
                description="Break the project down into tasks and assign them to your team."
                action={
                  <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => { setEditingTask(null); setTaskModalOpen(true); }}>
                    Add First Task
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                    <th className="px-5 py-3 font-semibold">Task</th>
                    <th className="px-4 py-3 font-semibold">Assignee</th>
                    <th className="px-4 py-3 font-semibold">Due</th>
                    <th className="px-4 py-3 font-semibold">Priority</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {projectTasks.map((t) => {
                    const assignee = members.find((m) => m.id === t.assigneeId);
                    const taskOverdue = isTaskOverdue(t);
                    return (
                      <tr key={t.id} className="transition-colors hover:bg-slate-50">
                        <td className="max-w-56 px-5 py-3">
                          <p className="truncate font-semibold text-slate-800">{t.title}</p>
                          {taskOverdue && <span className="text-xs font-semibold text-red-600">Overdue</span>}
                        </td>
                        <td className="px-4 py-3">
                          {assignee ? (
                            <span className="flex items-center gap-2">
                              <Avatar name={assignee.name} color={assignee.color} size="xs" />
                              <span className="truncate text-slate-600">{assignee.name}</span>
                            </span>
                          ) : (
                            <span className="text-xs italic text-slate-400">Unassigned</span>
                          )}
                        </td>
                        <td className={`whitespace-nowrap px-4 py-3 ${taskOverdue ? 'font-semibold text-red-600' : 'text-slate-600'}`}>
                          {fmtDate(t.dueDate)}
                        </td>
                        <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                        <td className="px-4 py-3">
                          <select
                            value={t.status}
                            onChange={(e) => updateTask(t.id, { status: e.target.value as Task['status'] })}
                            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none"
                            aria-label={`Change status of ${t.title}`}
                          >
                            {['To Do', 'In Progress', 'In Review', 'Done'].map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <IconButton label={`Edit ${t.title}`} onClick={() => { setEditingTask(t); setTaskModalOpen(true); }}>
                              <Pencil className="h-4 w-4" />
                            </IconButton>
                            <IconButton label={`Delete ${t.title}`} tone="danger" onClick={() => setDeletingTask(t)}>
                              <Trash2 className="h-4 w-4" />
                            </IconButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Team */}
        <Card className="h-fit">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Users className="h-4.5 w-4.5 text-slate-400" /> Team ({team.length})
            </h2>
            {unassignedMembers.length > 0 && (
              <Button size="sm" variant="outline" icon={<UserPlus className="h-4 w-4" />} onClick={() => setAssignOpen(true)}>
                Assign
              </Button>
            )}
          </div>
          {team.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<Users className="h-7 w-7" />}
                title="No team members"
                description="Assign team members to collaborate on this project."
              />
            </div>
          ) : (
            <ul className="divide-y divide-slate-50">
              {team.map((m) => (
                <li key={m!.id} className="group flex items-center gap-3 px-5 py-3">
                  <Avatar name={m!.name} color={m!.color} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">{m!.name}</p>
                    <p className="truncate text-xs text-slate-500">{m!.role}</p>
                  </div>
                  <IconButton
                    label={`Remove ${m!.name} from project`}
                    tone="danger"
                    className="opacity-0 transition-opacity group-hover:opacity-100"
                    onClick={() => removeMember(m!.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
          {assignOpen && (
            <div className="border-t border-slate-100 p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Select members to assign
              </p>
              <div className="space-y-2">
                {unassignedMembers.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      setMemberProjects(m.id, [...project.memberIds, m.id]);
                      setAssignOpen(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 text-left text-sm transition-colors hover:border-brand-300 hover:bg-brand-50"
                  >
                    <Avatar name={m.name} color={m.color} size="xs" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-slate-800">{m.name}</span>
                      <span className="block truncate text-xs text-slate-400">{m.role}</span>
                    </span>
                    <Plus className="ml-auto h-4 w-4 shrink-0 text-brand-500" />
                  </button>
                ))}
              </div>
              <Button variant="ghost" size="sm" className="mt-3 w-full" onClick={() => setAssignOpen(false)}>
                Cancel
              </Button>
            </div>
          )}
        </Card>
      </div>

      <ProjectModal open={editOpen} onClose={() => setEditOpen(false)} project={project} />
      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        task={editingTask}
        defaultProjectId={project.id}
      />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          deleteProject(project.id);
          navigate('/projects');
        }}
        title="Delete Project"
        message={
          <>
            Are you sure you want to delete <strong>“{project.name}”</strong>? Its{' '}
            <strong>{projectTasks.length} task{projectTasks.length === 1 ? '' : 's'}</strong> will also be
            permanently removed. This action cannot be undone.
          </>
        }
      />
      <ConfirmDialog
        open={!!deletingTask}
        onClose={() => setDeletingTask(null)}
        onConfirm={() => deletingTask && deleteTask(deletingTask.id)}
        title="Delete Task"
        message={
          <>
            Are you sure you want to delete <strong>“{deletingTask?.title}”</strong>? This action cannot be
            undone.
          </>
        }
      />
    </div>
  );
}
