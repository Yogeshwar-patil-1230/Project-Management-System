import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, Mail, Pencil, Phone, Plus, Search, Trash2, UserRound, Users } from 'lucide-react';
import { useStore } from '../lib/store';
import type { Member } from '../lib/types';
import { fmtDate, isTaskOverdue } from '../lib/utils';
import MemberModal from '../components/MemberModal';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  FadeIn,
  IconButton,
  PageHeader,
} from '../components/ui';

export default function Team() {
  const { members, projects, tasks, deleteMember } = useStore();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [deleting, setDeleting] = useState<Member | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q),
    );
  }, [members, search]);

  const statsFor = (memberId: string) => {
    const memberTasks = tasks.filter((t) => t.assigneeId === memberId);
    const memberProjects = projects.filter((p) => p.memberIds.includes(memberId));
    return {
      assigned: memberTasks.length,
      completed: memberTasks.filter((t) => t.status === 'Done').length,
      overdue: memberTasks.filter(isTaskOverdue).length,
      projects: memberProjects,
    };
  };

  return (
    <div>
      <PageHeader
        title="Team"
        subtitle={`${members.length} member${members.length === 1 ? '' : 's'} · assign people to projects and track their workload`}
        actions={
          <Button
            id="add-member-btn"
            data-testid="add-member-button"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            Add Team Member
          </Button>
        }
      />

      {members.length > 0 && (
        <Card className="mb-6 p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="team-search"
              data-testid="team-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search members by name, role, department or email…"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>
        </Card>
      )}

      {members.length === 0 ? (
        <EmptyState
          icon={<Users className="h-7 w-7" />}
          title="No team members yet"
          description="Build your team by adding members. You’ll be able to assign them to projects and tasks."
          action={
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setModalOpen(true); }}>
              Add Team Member
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-7 w-7" />}
          title="No matching members"
          description={`No members match “${search}”. Try a different search term.`}
          action={<Button variant="outline" onClick={() => setSearch('')}>Clear Search</Button>}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((m, i) => {
            const stats = statsFor(m.id);
            return (
              <FadeIn key={m.id} delay={Math.min(i, 9) * 0.05} y={14}>
              <Card className="group flex flex-col p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_4px_8px_rgba(15,23,42,0.05),0_16px_32px_-12px_rgba(37,99,235,0.18)]">
                <div className="flex items-start gap-4">
                  <Avatar name={m.name} color={m.color} size="lg" />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-bold text-slate-900">{m.name}</h3>
                    <p className="text-sm font-medium text-brand-600">{m.role}</p>
                    <Badge className="mt-1.5 bg-slate-100 text-slate-500 ring-slate-200">{m.department}</Badge>
                  </div>
                  <div className="flex shrink-0 opacity-70 transition-opacity group-hover:opacity-100">
                    <IconButton label={`Edit ${m.name}`} onClick={() => { setEditing(m); setModalOpen(true); }}>
                      <Pencil className="h-4 w-4" />
                    </IconButton>
                    <IconButton label={`Remove ${m.name}`} tone="danger" onClick={() => setDeleting(m)}>
                      <Trash2 className="h-4 w-4" />
                    </IconButton>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-sm text-slate-500">
                  <p className="flex items-center gap-2 truncate">
                    <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                    <a href={`mailto:${m.email}`} className="truncate hover:text-brand-600 hover:underline">{m.email}</a>
                  </p>
                  {m.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 shrink-0 text-slate-400" /> {m.phone}
                    </p>
                  )}
                  <p className="flex items-center gap-2">
                    <UserRound className="h-4 w-4 shrink-0 text-slate-400" /> Joined {fmtDate(m.joinedDate)}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                  <div>
                    <p className="text-lg font-extrabold text-slate-900">{stats.assigned}</p>
                    <p className="text-[11px] font-medium text-slate-400">Tasks</p>
                  </div>
                  <div>
                    <p className="text-lg font-extrabold text-emerald-600">{stats.completed}</p>
                    <p className="text-[11px] font-medium text-slate-400">Done</p>
                  </div>
                  <div>
                    <p className={`text-lg font-extrabold ${stats.overdue > 0 ? 'text-red-600' : 'text-slate-900'}`}>
                      {stats.overdue}
                    </p>
                    <p className="text-[11px] font-medium text-slate-400">Overdue</p>
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    <FolderKanban className="h-3.5 w-3.5" /> Projects ({stats.projects.length})
                  </p>
                  {stats.projects.length === 0 ? (
                    <p className="text-xs italic text-slate-400">Not assigned to any project.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {stats.projects.map((p) => (
                        <Link key={p.id} to={`/projects/${p.id}`}>
                          <Badge className="bg-brand-50 text-brand-700 ring-brand-200 transition-colors hover:bg-brand-100">
                            {p.name}
                          </Badge>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
              </FadeIn>
            );
          })}
        </div>
      )}

      <MemberModal open={modalOpen} onClose={() => setModalOpen(false)} member={editing} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMember(deleting.id)}
        title="Remove Team Member"
        confirmLabel="Remove"
        message={
          <>
            Are you sure you want to remove <strong>{deleting?.name}</strong> from the team? They will be
            unassigned from all projects and their tasks will become unassigned. This action cannot be undone.
          </>
        }
      />
    </div>
  );
}
