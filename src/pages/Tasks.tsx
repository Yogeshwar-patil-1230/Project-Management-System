import { useMemo, useState, type DragEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CalendarDays,
  Columns3,
  Eye,
  FolderKanban,
  GripVertical,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import { useStore } from '../lib/store';
import type { Priority, Task, TaskStatus } from '../lib/types';
import { PRIORITIES, TASK_STATUSES } from '../lib/types';
import { fmtDate, isTaskOverdue, priorityWeight } from '../lib/utils';
import TaskModal from '../components/TaskModal';
import {
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  IconButton,
  Modal,
  OverdueBadge,
  PageHeader,
  PriorityBadge,
  ProjectStatusBadge,
  TaskStatusBadge,
} from '../components/ui';

const COLUMN_ACCENT: Record<TaskStatus, string> = {
  'To Do': 'bg-slate-400',
  'In Progress': 'bg-blue-600',
  'In Review': 'bg-violet-500',
  Done: 'bg-emerald-500',
};

export default function Tasks() {
  const { tasks, projects, members, updateTask, deleteTask } = useStore();
  const [searchParams] = useSearchParams();

  const [view, setView] = useState<'list' | 'kanban'>('kanban');
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<Priority | ''>('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>('');
  const [overdueOnly, setOverdueOnly] = useState(searchParams.get('filter') === 'overdue');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [viewing, setViewing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (q && !t.title.toLowerCase().includes(q) && !t.description.toLowerCase().includes(q)) return false;
        if (projectFilter && t.projectId !== projectFilter) return false;
        if (assigneeFilter === 'unassigned' && t.assigneeId !== null) return false;
        if (assigneeFilter && assigneeFilter !== 'unassigned' && t.assigneeId !== assigneeFilter) return false;
        if (priorityFilter && t.priority !== priorityFilter) return false;
        if (statusFilter && t.status !== statusFilter) return false;
        if (overdueOnly && !isTaskOverdue(t)) return false;
        return true;
      })
      .sort((a, b) => priorityWeight[b.priority] - priorityWeight[a.priority] || a.dueDate.localeCompare(b.dueDate));
  }, [tasks, search, projectFilter, assigneeFilter, priorityFilter, statusFilter, overdueOnly]);

  const projectName = (id: string) => projects.find((p) => p.id === id)?.name ?? 'Unknown project';
  const memberOf = (id: string | null) => members.find((m) => m.id === id);
  const hasFilters = !!(search || projectFilter || assigneeFilter || priorityFilter || statusFilter || overdueOnly);

  const clearFilters = () => {
    setSearch('');
    setProjectFilter('');
    setAssigneeFilter('');
    setPriorityFilter('');
    setStatusFilter('');
    setOverdueOnly(false);
  };

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  /* ------------------------------ drag & drop ------------------------------ */
  const onDragStart = (e: DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
    setDraggingId(taskId);
  };
  const onDragOver = (e: DragEvent, status: TaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverCol(status);
  };
  const onDrop = (e: DragEvent, status: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    const task = tasks.find((t) => t.id === taskId);
    setDragOverCol(null);
    setDraggingId(null);
    if (task && task.status !== status) {
      updateTask(task.id, { status });
    }
  };

  const selectCls =
    'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 cursor-pointer';

  const filterBar = (
    <Card className="mb-6 p-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="tasks-search"
              data-testid="tasks-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks by title or description…"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <div className="flex rounded-lg border border-slate-300 bg-slate-50 p-0.5">
            <button
              id="tasks-view-kanban"
              data-testid="tasks-kanban-toggle"
              onClick={() => setView('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
                view === 'kanban' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Columns3 className="h-4 w-4" /> Kanban
            </button>
            <button
              id="tasks-view-list"
              data-testid="tasks-list-toggle"
              onClick={() => setView('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
                view === 'list' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <List className="h-4 w-4" /> List
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select id="tasks-project-filter" data-testid="tasks-project-filter" className={selectCls} value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} aria-label="Filter by project">
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <select id="tasks-assignee-filter" data-testid="tasks-assignee-filter" className={selectCls} value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)} aria-label="Filter by assignee">
            <option value="">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <select id="tasks-priority-filter" data-testid="tasks-priority-filter" className={selectCls} value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as Priority | '')} aria-label="Filter by priority">
            <option value="">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          {view === 'list' && (
            <select id="tasks-status-filter" data-testid="tasks-status-filter" className={selectCls} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as TaskStatus | '')} aria-label="Filter by status">
              <option value="">All Statuses</option>
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          )}
          <button
            onClick={() => setOverdueOnly((v) => !v)}
            className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
              overdueOnly
                ? 'border-red-300 bg-red-50 text-red-600'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Overdue only
          </button>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
          <span className="ml-auto text-sm font-medium text-slate-400">
            {filtered.length} of {tasks.length} tasks
          </span>
        </div>
      </div>
    </Card>
  );

  const noResults = (
    <EmptyState
      icon={<Search className="h-7 w-7" />}
      title="No tasks found"
      description={hasFilters ? 'No tasks match the current filters. Try adjusting or clearing them.' : 'Create your first task to start tracking work.'}
      action={
        hasFilters ? (
          <Button variant="outline" onClick={clearFilters}>Clear Filters</Button>
        ) : (
          <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>Add Task</Button>
        )
      }
    />
  );

  return (
    <div>
      <PageHeader
        title="Tasks"
        subtitle="Track and manage every task across your projects — drag cards between columns to update status."
        actions={
          <Button id="add-task-btn" data-testid="add-task-button" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Add Task
          </Button>
        }
      />

      {tasks.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-7 w-7" />}
          title="No tasks yet"
          description="Tasks are the building blocks of your projects. Add your first task to get started."
          action={<Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>Add Task</Button>}
        />
      ) : (
        <>
          {filterBar}

          {filtered.length === 0 ? (
            noResults
          ) : view === 'list' ? (
            /* ------------------------------- List view ------------------------------ */
            <Card>
              <div className="overflow-x-auto scroll-thin">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                      <th className="px-5 py-3 font-semibold">Task</th>
                      <th className="px-4 py-3 font-semibold">Project</th>
                      <th className="px-4 py-3 font-semibold">Assignee</th>
                      <th className="px-4 py-3 font-semibold">Due Date</th>
                      <th className="px-4 py-3 font-semibold">Priority</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filtered.map((t) => {
                      const assignee = memberOf(t.assigneeId);
                      const taskOverdue = isTaskOverdue(t);
                      return (
                        <tr key={t.id} className="transition-colors hover:bg-slate-50">
                          <td className="max-w-64 px-5 py-3">
                            <button
                              className="block max-w-full truncate text-left font-semibold text-slate-800 hover:text-brand-600"
                              onClick={() => setViewing(t)}
                            >
                              {t.title}
                            </button>
                            {taskOverdue && <span className="text-xs font-semibold text-red-600">Overdue</span>}
                          </td>
                          <td className="max-w-44 px-4 py-3">
                            <Link to={`/projects/${t.projectId}`} className="truncate text-slate-600 hover:text-brand-600 hover:underline">
                              {projectName(t.projectId)}
                            </Link>
                          </td>
                          <td className="px-4 py-3">
                            {assignee ? (
                              <span className="flex items-center gap-2">
                                <Avatar name={assignee.name} color={assignee.color} size="xs" />
                                <span className="max-w-32 truncate text-slate-600">{assignee.name}</span>
                              </span>
                            ) : (
                              <span className="text-xs italic text-slate-400">Unassigned</span>
                            )}
                          </td>
                          <td className={`whitespace-nowrap px-4 py-3 ${taskOverdue ? 'font-semibold text-red-600' : 'text-slate-600'}`}>
                            {fmtDate(t.dueDate)}
                          </td>
                          <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                          <td className="px-4 py-3"><TaskStatusBadge status={t.status} /></td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-1">
                              <IconButton label={`View ${t.title}`} onClick={() => setViewing(t)}>
                                <Eye className="h-4 w-4" />
                              </IconButton>
                              <IconButton label={`Edit ${t.title}`} onClick={() => { setEditing(t); setModalOpen(true); }}>
                                <Pencil className="h-4 w-4" />
                              </IconButton>
                              <IconButton label={`Delete ${t.title}`} tone="danger" onClick={() => setDeleting(t)}>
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
            </Card>
          ) : (
            /* ------------------------------ Kanban view ----------------------------- */
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {TASK_STATUSES.map((status) => {
                const colTasks = filtered.filter((t) => t.status === status);
                return (
                  <div
                    key={status}
                    onDragOver={(e) => onDragOver(e, status)}
                    onDragLeave={() => setDragOverCol((c) => (c === status ? null : c))}
                    onDrop={(e) => onDrop(e, status)}
                    className={`flex flex-col rounded-2xl border transition-colors ${
                      dragOverCol === status ? 'border-brand-400 bg-brand-50' : 'border-slate-200/70 bg-slate-100/60'
                    }`}
                  >
                    <div className="flex items-center gap-2 px-4 pb-2 pt-4">
                      <span className={`h-2.5 w-2.5 rounded-full ${COLUMN_ACCENT[status]}`} />
                      <h3 className="text-sm font-bold text-slate-700">{status}</h3>
                      <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs font-bold text-slate-500 shadow-sm">
                        {colTasks.length}
                      </span>
                    </div>
                    <div className="flex min-h-24 flex-1 flex-col gap-2.5 overflow-y-auto p-3 scroll-thin" style={{ maxHeight: 'calc(100vh - 320px)' }}>
                      {colTasks.length === 0 && (
                        <p className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-400">
                          Drop tasks here
                        </p>
                      )}
                      {colTasks.map((t) => {
                        const assignee = memberOf(t.assigneeId);
                        const taskOverdue = isTaskOverdue(t);
                        return (
                          <div
                            key={t.id}
                            draggable
                            onDragStart={(e) => onDragStart(e, t.id)}
                            onDragEnd={() => { setDraggingId(null); setDragOverCol(null); }}
                            className="group cursor-grab active:cursor-grabbing"
                          >
                          <motion.div
                            layout
                            initial={{ opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ duration: 0.22, ease: 'easeOut' }}
                            className={`rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.05)] transition-colors hover:border-brand-200 hover:shadow-[0_8px_20px_-8px_rgba(37,99,235,0.25)] ${
                              draggingId === t.id ? 'opacity-40' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <button
                                className="min-w-0 flex-1 text-left text-sm font-semibold leading-snug text-slate-800 hover:text-brand-600"
                                onClick={() => setViewing(t)}
                              >
                                {t.title}
                              </button>
                              <GripVertical className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-400" />
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                              {t.description || 'No description.'}
                            </p>
                            <div className="mt-3 flex flex-wrap items-center gap-1.5">
                              <PriorityBadge priority={t.priority} />
                              {taskOverdue && <OverdueBadge />}
                            </div>
                            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                              <span className="inline-flex min-w-0 items-center gap-1 text-xs text-slate-400">
                                <FolderKanban className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{projectName(t.projectId)}</span>
                              </span>
                              <span className="flex items-center gap-2">
                                <span className={`inline-flex items-center gap-1 text-xs ${taskOverdue ? 'font-semibold text-red-500' : 'text-slate-400'}`}>
                                  <CalendarDays className="h-3.5 w-3.5" />
                                  {fmtDate(t.dueDate).replace(/,\s\d{4}$/, '')}
                                </span>
                                {assignee ? (
                                  <Avatar name={assignee.name} color={assignee.color} size="xs" title={assignee.name} />
                                ) : (
                                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-400" title="Unassigned">
                                    <User className="h-3.5 w-3.5" />
                                  </span>
                                )}
                              </span>
                            </div>
                          </motion.div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Task details modal */}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.title ?? ''}
        subtitle={viewing ? projectName(viewing.projectId) : ''}
      >
        {viewing && (() => {
          const assignee = memberOf(viewing.assigneeId);
          const project = projects.find((p) => p.id === viewing.projectId);
          const taskOverdue = isTaskOverdue(viewing);
          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <TaskStatusBadge status={viewing.status} />
                <PriorityBadge priority={viewing.priority} />
                {taskOverdue && <OverdueBadge />}
                {project && <ProjectStatusBadge status={project.status} />}
              </div>
              <p className="text-sm leading-relaxed text-slate-600">
                {viewing.description || 'No description provided.'}
              </p>
              <div className="grid gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Assignee</p>
                  {assignee ? (
                    <span className="mt-1.5 flex items-center gap-2 font-medium text-slate-800">
                      <Avatar name={assignee.name} color={assignee.color} size="xs" />
                      {assignee.name} · {assignee.role}
                    </span>
                  ) : (
                    <p className="mt-1.5 italic text-slate-400">Unassigned</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Project</p>
                  <Link
                    to={`/projects/${viewing.projectId}`}
                    onClick={() => setViewing(null)}
                    className="mt-1.5 block font-medium text-brand-600 hover:underline"
                  >
                    {projectName(viewing.projectId)}
                  </Link>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Start Date</p>
                  <p className="mt-1.5 font-medium text-slate-800">{fmtDate(viewing.startDate)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Due Date</p>
                  <p className={`mt-1.5 font-medium ${taskOverdue ? 'text-red-600' : 'text-slate-800'}`}>
                    {fmtDate(viewing.dueDate)}
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => { setDeleting(viewing); setViewing(null); }}>
                  Delete
                </Button>
                <Button icon={<Pencil className="h-4 w-4" />} onClick={() => { setEditing(viewing); setViewing(null); setModalOpen(true); }}>
                  Edit Task
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>

      <TaskModal open={modalOpen} onClose={() => setModalOpen(false)} task={editing} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteTask(deleting.id)}
        title="Delete Task"
        message={
          <>
            Are you sure you want to delete <strong>“{deleting?.title}”</strong>? This action cannot be undone.
          </>
        }
      />
    </div>
  );
}
