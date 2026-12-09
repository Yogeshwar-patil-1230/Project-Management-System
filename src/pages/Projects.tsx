import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  FolderKanban,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useStore } from '../lib/store';
import type { Priority, Project, ProjectStatus } from '../lib/types';
import { PRIORITIES, PROJECT_STATUSES } from '../lib/types';
import { daysUntil, fmtDate, isProjectOverdue, priorityWeight, projectProgress, statusWeight } from '../lib/utils';
import ProjectModal from '../components/ProjectModal';
import {
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  FadeIn,
  IconButton,
  OverdueBadge,
  PageHeader,
  PriorityBadge,
  ProgressBar,
  ProjectStatusBadge,
} from '../components/ui';

type SortKey = 'newest' | 'name' | 'dueDate' | 'priority' | 'status';

export default function Projects() {
  const { projects, tasks, members, deleteProject } = useStore();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | ''>(
    (searchParams.get('status') as ProjectStatus) ?? '',
  );
  const [priorityFilter, setPriorityFilter] = useState<Priority | ''>('');
  const [sortBy, setSortBy] = useState<SortKey>('newest');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = projects.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) return false;
      if (statusFilter && p.status !== statusFilter) return false;
      if (priorityFilter && p.priority !== priorityFilter) return false;
      return true;
    });
    list = [...list].sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'dueDate':
          return a.dueDate.localeCompare(b.dueDate);
        case 'priority':
          return priorityWeight[b.priority] - priorityWeight[a.priority];
        case 'status':
          return statusWeight[b.status] - statusWeight[a.status];
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });
    return list;
  }, [projects, search, statusFilter, priorityFilter, sortBy]);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (p: Project) => {
    setEditing(p);
    setModalOpen(true);
  };

  const handleDelete = () => {
    if (!deleting) return;
    deleteProject(deleting.id);
  };

  const selectCls =
    'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 cursor-pointer';

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle={`${projects.length} project${projects.length === 1 ? '' : 's'} · ${projects.filter((p) => p.status === 'In Progress').length} in progress`}
        actions={
          <Button id="add-project-btn" data-testid="add-project-button" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Add New Project
          </Button>
        }
      />

      {/* Filters */}
      <Card className="mb-6 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="projects-search"
              data-testid="projects-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects by name or description…"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              id="projects-status-filter"
              data-testid="projects-status-filter"
              className={selectCls}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ProjectStatus | '')}
              aria-label="Filter by status"
            >
              <option value="">All Statuses</option>
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              id="projects-priority-filter"
              data-testid="projects-priority-filter"
              className={selectCls}
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as Priority | '')}
              aria-label="Filter by priority"
            >
              <option value="">All Priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <select
              id="projects-sort-by"
              data-testid="projects-sort-by"
              className={selectCls}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort projects"
            >
              <option value="newest">Newest First</option>
              <option value="name">Name (A–Z)</option>
              <option value="dueDate">Due Date</option>
              <option value="priority">Priority</option>
              <option value="status">Status</option>
            </select>
            {(search || statusFilter || priorityFilter) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('');
                  setPriorityFilter('');
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Project grid */}
      {filtered.length === 0 ? (
        projects.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-7 w-7" />}
            title="No projects yet"
            description="Get started by creating your first project. You can add tasks, assign team members and track progress."
            action={<Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>Add New Project</Button>}
          />
        ) : (
          <EmptyState
            icon={<Search className="h-7 w-7" />}
            title="No matching projects"
            description="Try adjusting your search terms or clearing the filters."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('');
                  setPriorityFilter('');
                }}
              >
                Clear Filters
              </Button>
            }
          />
        )
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p, i) => {
            const progress = projectProgress(p, tasks);
            const projectTasks = tasks.filter((t) => t.projectId === p.id);
            const overdue = isProjectOverdue(p);
            const due = daysUntil(p.dueDate);
            const team = p.memberIds.map((id) => members.find((m) => m.id === id)).filter(Boolean);
            return (
              <FadeIn key={p.id} delay={Math.min(i, 9) * 0.05} y={14}>
              <Card
                className="group flex flex-col p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_4px_8px_rgba(15,23,42,0.05),0_16px_32px_-12px_rgba(37,99,235,0.18)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <ProjectStatusBadge status={p.status} />
                    <PriorityBadge priority={p.priority} />
                    {overdue && <OverdueBadge />}
                  </div>
                  <div className="flex shrink-0 opacity-70 transition-opacity group-hover:opacity-100">
                    <IconButton label={`Edit ${p.name}`} onClick={() => openEdit(p)}>
                      <Pencil className="h-4 w-4" />
                    </IconButton>
                    <IconButton label={`Delete ${p.name}`} tone="danger" onClick={() => setDeleting(p)}>
                      <Trash2 className="h-4 w-4" />
                    </IconButton>
                  </div>
                </div>

                <Link to={`/projects/${p.id}`} className="mt-3">
                  <h3 className="text-base font-bold text-slate-900 transition-colors group-hover:text-brand-600">
                    {p.name}
                  </h3>
                </Link>
                <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-500">
                  {p.description || 'No description provided.'}
                </p>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Progress</span>
                    <span className="font-bold text-slate-700">{progress}%</span>
                  </div>
                  <ProgressBar value={progress} />
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {fmtDate(p.startDate)} → {fmtDate(p.dueDate)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                      <Users className="h-3.5 w-3.5" /> {projectTasks.length}
                    </span>
                    <div className="flex -space-x-2">
                      {team.slice(0, 3).map((m) => (
                        <span key={m!.id} className="ring-2 ring-white rounded-full">
                          <Avatar name={m!.name} color={m!.color} size="xs" />
                        </span>
                      ))}
                      {team.length > 3 && (
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-600 ring-2 ring-white">
                          +{team.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {p.status !== 'Completed' && due >= 0 && due <= 7 && (
                  <p className="mt-3 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                    ⏰ Due in {due === 0 ? 'today' : `${due} day${due > 1 ? 's' : ''}`}
                  </p>
                )}
              </Card>
              </FadeIn>
            );
          })}
        </div>
      )}

      <ProjectModal open={modalOpen} onClose={() => setModalOpen(false)} project={editing} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete Project"
        message={
          <>
            Are you sure you want to delete <strong>“{deleting?.name}”</strong>? All{' '}
            <strong>{deleting ? tasks.filter((t) => t.projectId === deleting.id).length : 0} tasks</strong>{' '}
            belonging to this project will also be permanently removed. This action cannot be undone.
          </>
        }
      />
      {projects.length > 0 && filtered.length === 0 && (
        <p className="sr-only" aria-live="polite">
          No projects match the current filters.
        </p>
      )}
    </div>
  );
}
