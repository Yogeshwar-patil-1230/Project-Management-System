import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListTodo,
  PlayCircle,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { isTaskOverdue, projectProgress, timeAgo } from '../lib/utils';
import { TASK_STATUSES } from '../lib/types';
import { Avatar, Card, EmptyState, PageHeader, PriorityBadge, ProgressBar, ProjectStatusBadge, Button, FadeIn, AnimatedNumber } from '../components/ui';

const STATUS_COLORS: Record<string, string> = {
  'To Do': '#94a3b8',
  'In Progress': '#2563eb',
  'In Review': '#7c3aed',
  Done: '#10b981',
};

function StatCard({
  label,
  value,
  icon,
  tone,
  to,
  index = 0,
  testId,
}: {
  label: string;
  value: number;
  icon: ReactNode;
  tone: 'blue' | 'emerald' | 'amber' | 'red' | 'violet';
  to: string;
  index?: number;
  testId?: string;
}) {
  const tones = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
    violet: 'bg-violet-50 text-violet-600',
  }[tone];
  return (
    <FadeIn delay={index * 0.07} y={14}>
      <Link
        to={to}
        data-testid={testId}
        className="group block rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-16px_rgba(15,23,42,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_4px_8px_rgba(15,23,42,0.05),0_16px_32px_-12px_rgba(37,99,235,0.18)]"
      >
        <div className="flex items-center justify-between">
          <span className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 ${tones}`}>{icon}</span>
          <ArrowRight className="h-4 w-4 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-brand-500" />
        </div>
        <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
          <AnimatedNumber value={value} />
        </p>
        <p className="mt-1 text-sm font-medium text-slate-500">{label}</p>
      </Link>
    </FadeIn>
  );
}

export default function Dashboard() {
  const { projects, tasks, members, activities, user } = useStore();

  const stats = useMemo(() => {
    const totalProjects = projects.length;
    const activeProjects = projects.filter((p) => p.status === 'In Progress').length;
    const completedProjects = projects.filter((p) => p.status === 'Completed').length;
    const pendingTasks = tasks.filter((t) => t.status !== 'Done').length;
    const overdueTasks = tasks.filter(isTaskOverdue).length;
    return { totalProjects, activeProjects, completedProjects, pendingTasks, overdueTasks };
  }, [projects, tasks]);

  const recentProjects = useMemo(
    () => [...projects].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
    [projects],
  );

  const progressData = useMemo(
    () =>
      projects
        .filter((p) => p.status !== 'Completed')
        .slice(0, 6)
        .map((p) => ({
          name: p.name.length > 12 ? p.name.slice(0, 11) + '…' : p.name,
          progress: projectProgress(p, tasks),
        })),
    [projects, tasks],
  );

  const statusData = useMemo(
    () =>
      TASK_STATUSES.map((s) => ({
        name: s,
        value: tasks.filter((t) => t.status === s).length,
      })).filter((d) => d.value > 0),
    [tasks],
  );

  const memberById = (id: string | null) => members.find((m) => m.id === id);

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.name.split(' ')[0] ?? 'there'} 👋`}
        subtitle="Here’s what’s happening across your projects today."
        actions={
          <Link to="/projects">
            <Button icon={<FolderKanban className="h-4 w-4" />}>View All Projects</Button>
          </Link>
        }
      />

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard testId="stat-total-projects" label="Total Projects" value={stats.totalProjects} tone="blue" to="/projects" icon={<FolderKanban className="h-5 w-5" />} index={0} />
        <StatCard testId="stat-active-projects" label="Active Projects" value={stats.activeProjects} tone="violet" to="/projects?status=In%20Progress" icon={<PlayCircle className="h-5 w-5" />} index={1} />
        <StatCard testId="stat-completed-projects" label="Completed Projects" value={stats.completedProjects} tone="emerald" to="/projects?status=Completed" icon={<CheckCircle2 className="h-5 w-5" />} index={2} />
        <StatCard testId="stat-pending-tasks" label="Pending Tasks" value={stats.pendingTasks} tone="amber" to="/tasks" icon={<ListTodo className="h-5 w-5" />} index={3} />
        <StatCard testId="stat-overdue-tasks" label="Overdue Tasks" value={stats.overdueTasks} tone="red" to="/tasks?filter=overdue" icon={<CalendarClock className="h-5 w-5" />} index={4} />
      </div>

      {/* Charts */}
      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Project Progress</h2>
              <p className="text-xs text-slate-500">Completion % of active projects (weighted by tasks)</p>
            </div>
          </div>
          {progressData.length === 0 ? (
            <EmptyState icon={<FolderKanban className="h-6 w-6" />} title="No active projects" description="Create a project to see progress analytics here." />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={progressData} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} interval={0} height={34} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} unit="%" />
                <Tooltip
                  cursor={{ fill: '#eff6ff' }}
                  formatter={(v) => [`${v}%`, 'Progress']}
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="progress" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900">Task Status</h2>
          <p className="text-xs text-slate-500">Distribution of all {tasks.length} tasks</p>
          {statusData.length === 0 ? (
            <div className="py-10">
              <EmptyState icon={<ListTodo className="h-6 w-6" />} title="No tasks yet" description="Add tasks to see their status distribution." />
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={190}>
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={3} strokeWidth={2}>
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[entry.name]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {statusData.map((s) => (
                  <div key={s.name} className="flex items-center gap-2 text-xs font-medium text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[s.name] }} />
                    {s.name}
                    <span className="ml-auto font-bold text-slate-800">{s.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Recent projects + activity */}
      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">Recent Projects</h2>
            <Link to="/projects" className="text-sm font-semibold text-brand-600 hover:text-brand-700 hover:underline">
              View all →
            </Link>
          </div>
          {recentProjects.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={<FolderKanban className="h-6 w-6" />} title="No projects yet" description="Create your first project to get started." action={<Link to="/projects"><Button size="sm">Go to Projects</Button></Link>} />
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {recentProjects.map((p) => {
                const progress = projectProgress(p, tasks);
                return (
                  <Link
                    key={p.id}
                    to={`/projects/${p.id}`}
                    className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-slate-50"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">{p.name}</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <ProgressBar value={progress} className="max-w-40" />
                        <span className="text-xs font-semibold text-slate-500">{progress}%</span>
                      </div>
                    </div>
                    <div className="hidden shrink-0 sm:block">
                      <PriorityBadge priority={p.priority} />
                    </div>
                    <div className="shrink-0">
                      <ProjectStatusBadge status={p.status} />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">Recent Activities</h2>
            <Clock className="h-4 w-4 text-slate-400" />
          </div>
          {activities.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={<Clock className="h-6 w-6" />} title="No activity yet" description="Actions you take will appear here." />
            </div>
          ) : (
            <ul className="max-h-96 divide-y divide-slate-50 overflow-y-auto scroll-thin">
              {activities.slice(0, 10).map((a) => {
                const member = members.find((m) => m.name === a.actor);
                return (
                  <li key={a.id} className="flex gap-3 px-5 py-3.5">
                    <Avatar name={a.actor} color={member?.color ?? '#2563eb'} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm leading-snug text-slate-700">
                        <span className="font-semibold text-slate-900">{a.actor}</span> {a.message}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">{timeAgo(a.timestamp)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
