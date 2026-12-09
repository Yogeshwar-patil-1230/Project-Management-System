import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, ListTodo, TrendingUp } from 'lucide-react';
import { useStore } from '../lib/store';
import { TASK_STATUSES } from '../lib/types';
import { fmtDate, isProjectOverdue, isTaskOverdue, projectProgress } from '../lib/utils';
import { Avatar, Card, EmptyState, FadeIn, OverdueBadge, PageHeader, PriorityBadge, ProgressBar, ProjectStatusBadge, TaskStatusBadge } from '../components/ui';

const STATUS_COLORS: Record<string, string> = {
  'To Do': '#94a3b8',
  'In Progress': '#2563eb',
  'In Review': '#7c3aed',
  Done: '#10b981',
};

const tooltipStyle = { borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 };

export default function Reports() {
  const { projects, tasks, members } = useStore();

  const summary = useMemo(() => {
    const completedProjects = projects.filter((p) => p.status === 'Completed').length;
    const projectRate = projects.length ? Math.round((completedProjects / projects.length) * 100) : 0;
    const doneTasks = tasks.filter((t) => t.status === 'Done').length;
    const taskRate = tasks.length ? Math.round((doneTasks / tasks.length) * 100) : 0;
    const overdue = tasks.filter(isTaskOverdue).length;
    const avgProgress = projects.length
      ? Math.round(projects.reduce((s, p) => s + projectProgress(p, tasks), 0) / projects.length)
      : 0;
    return { completedProjects, projectRate, doneTasks, taskRate, overdue, avgProgress };
  }, [projects, tasks]);

  const projectCompletionData = useMemo(
    () =>
      projects.map((p) => ({
        name: p.name.length > 16 ? p.name.slice(0, 15) + '…' : p.name,
        completion: projectProgress(p, tasks),
      })),
    [projects, tasks],
  );

  const taskStatusData = useMemo(
    () =>
      TASK_STATUSES.map((s) => ({ name: s, value: tasks.filter((t) => t.status === s).length })).filter(
        (d) => d.value > 0,
      ),
    [tasks],
  );

  const teamData = useMemo(
    () =>
      members.map((m) => {
        const mt = tasks.filter((t) => t.assigneeId === m.id);
        const done = mt.filter((t) => t.status === 'Done').length;
        const inProgress = mt.filter((t) => t.status === 'In Progress' || t.status === 'In Review').length;
        const todo = mt.filter((t) => t.status === 'To Do').length;
        const overdue = mt.filter(isTaskOverdue).length;
        const rate = mt.length ? Math.round((done / mt.length) * 100) : 0;
        const shortName = m.name.split(' ')[0]!;
        return { ...m, total: mt.length, done, inProgress, todo, overdue, rate, shortName };
      }),
    [members, tasks],
  );

  const overdueTasks = useMemo(
    () => tasks.filter(isTaskOverdue).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [tasks],
  );

  const statCards = [
    { label: 'Project Completion Rate', value: `${summary.projectRate}%`, sub: `${summary.completedProjects} of ${projects.length} projects completed`, icon: <TrendingUp className="h-5 w-5" />, tone: 'bg-blue-50 text-blue-600' },
    { label: 'Task Completion Rate', value: `${summary.taskRate}%`, sub: `${summary.doneTasks} of ${tasks.length} tasks done`, icon: <CheckCircle2 className="h-5 w-5" />, tone: 'bg-emerald-50 text-emerald-600' },
    { label: 'Overdue Tasks', value: summary.overdue, sub: 'require immediate attention', icon: <AlertTriangle className="h-5 w-5" />, tone: 'bg-red-50 text-red-600' },
    { label: 'Avg. Project Progress', value: `${summary.avgProgress}%`, sub: 'across all projects', icon: <ListTodo className="h-5 w-5" />, tone: 'bg-violet-50 text-violet-600' },
  ];

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Project completion, task performance, overdue tracking and team productivity insights."
      />

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((c, i) => (
          <FadeIn key={c.label} delay={i * 0.07} y={14}>
            <Card className="p-5">
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${c.tone}`}>{c.icon}</span>
              <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">{c.value}</p>
              <p className="mt-1 text-sm font-semibold text-slate-600">{c.label}</p>
              <p className="text-xs text-slate-400">{c.sub}</p>
            </Card>
          </FadeIn>
        ))}
      </div>

      {/* Project completion report */}
      <Card className="mt-6 p-5">
        <h2 className="text-base font-bold text-slate-900">Project Completion Report</h2>
        <p className="mb-4 text-xs text-slate-500">Weighted completion percentage per project</p>
        {projectCompletionData.length === 0 ? (
          <EmptyState icon={<TrendingUp className="h-6 w-6" />} title="No projects to report" description="Create projects to generate completion analytics." />
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={projectCompletionData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} />
              <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: '#eff6ff' }} formatter={(v) => [`${v}%`, 'Completion']} contentStyle={tooltipStyle} />
              <Bar dataKey="completion" radius={[0, 6, 6, 0]} maxBarSize={22}>
                {projectCompletionData.map((entry, i) => (
                  <Cell key={i} fill={entry.completion >= 100 ? '#10b981' : entry.completion >= 50 ? '#2563eb' : '#f59e0b'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}

        {/* Project table */}
        {projects.length > 0 && (
          <div className="mt-6 overflow-x-auto scroll-thin">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-4 py-2.5 font-semibold">Project</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold">Due</th>
                  <th className="px-4 py-2.5 font-semibold w-48">Completion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {projects.map((p) => {
                  const prog = projectProgress(p, tasks);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <Link to={`/projects/${p.id}`} className="font-semibold text-slate-800 hover:text-brand-600 hover:underline">
                          {p.name}
                        </Link>
                        {isProjectOverdue(p) && <span className="ml-2 align-middle"><OverdueBadge /></span>}
                      </td>
                      <td className="px-4 py-3"><ProjectStatusBadge status={p.status} /></td>
                      <td className="px-4 py-3 text-slate-600">{fmtDate(p.dueDate)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <ProgressBar value={prog} />
                          <span className="w-9 text-right text-xs font-bold text-slate-600">{prog}%</span>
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

      {/* Task completion + team performance */}
      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900">Task Completion Report</h2>
          <p className="mb-2 text-xs text-slate-500">Status breakdown of all tasks</p>
          {taskStatusData.length === 0 ? (
            <EmptyState icon={<ListTodo className="h-6 w-6" />} title="No tasks to report" description="Add tasks to generate completion analytics." />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={taskStatusData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} strokeWidth={2}>
                    {taskStatusData.map((entry) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[entry.name]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-2 rounded-xl bg-slate-50 p-4 text-center">
                <p className="text-2xl font-extrabold text-slate-900">{summary.taskRate}%</p>
                <p className="text-xs font-medium text-slate-500">
                  {summary.doneTasks} of {tasks.length} tasks completed
                </p>
              </div>
            </>
          )}
        </Card>

        <Card className="p-5 lg:col-span-3">
          <h2 className="text-base font-bold text-slate-900">Team Performance Overview</h2>
          <p className="mb-4 text-xs text-slate-500">Task load and completion by team member</p>
          {teamData.length === 0 ? (
            <EmptyState icon={<CheckCircle2 className="h-6 w-6" />} title="No team data" description="Add team members to see performance analytics." />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={teamData}
                  margin={{ top: 4, right: 8, left: -18, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="shortName" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: '#eff6ff' }} contentStyle={tooltipStyle} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="done" name="Done" stackId="a" fill="#10b981" maxBarSize={34} />
                  <Bar dataKey="inProgress" name="In Progress / Review" stackId="a" fill="#2563eb" maxBarSize={34} />
                  <Bar dataKey="todo" name="To Do" stackId="a" fill="#cbd5e1" radius={[5, 5, 0, 0]} maxBarSize={34} />
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-3">
                {teamData.map((m) => (
                  <div key={m.id} className="flex items-center gap-3">
                    <Avatar name={m.name} color={m.color} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate font-semibold text-slate-700">
                          {m.name} <span className="font-normal text-slate-400">· {m.role}</span>
                        </span>
                        <span className="ml-2 shrink-0 font-bold text-slate-600">
                          {m.done}/{m.total} done ({m.rate}%)
                          {m.overdue > 0 && <span className="ml-1.5 font-semibold text-red-600">{m.overdue} overdue</span>}
                        </span>
                      </div>
                      <ProgressBar value={m.rate} className="mt-1.5" color={m.rate >= 70 ? 'bg-emerald-500' : m.rate >= 40 ? 'bg-brand-600' : 'bg-amber-500'} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Overdue task report */}
      <Card className="mt-6 p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <AlertTriangle className="h-4.5 w-4.5 text-red-500" /> Overdue Task Report
        </h2>
        <p className="mb-4 text-xs text-slate-500">
          {overdueTasks.length} task{overdueTasks.length === 1 ? '' : 's'} past due date and not completed
        </p>
        {overdueTasks.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="h-6 w-6" />}
            title="No overdue tasks 🎉"
            description="Every task is on schedule. Great job keeping things on track!"
          />
        ) : (
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-4 py-2.5 font-semibold">Task</th>
                  <th className="px-4 py-2.5 font-semibold">Project</th>
                  <th className="px-4 py-2.5 font-semibold">Assignee</th>
                  <th className="px-4 py-2.5 font-semibold">Due</th>
                  <th className="px-4 py-2.5 font-semibold">Priority</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {overdueTasks.map((t) => {
                  const project = projects.find((p) => p.id === t.projectId);
                  const assignee = members.find((m) => m.id === t.assigneeId);
                  return (
                    <tr key={t.id} className="hover:bg-red-50/40">
                      <td className="max-w-56 px-4 py-3">
                        <Link to="/tasks" className="block truncate font-semibold text-slate-800 hover:text-brand-600 hover:underline">
                          {t.title}
                        </Link>
                      </td>
                      <td className="max-w-44 px-4 py-3">
                        {project ? (
                          <Link to={`/projects/${project.id}`} className="truncate text-slate-600 hover:text-brand-600 hover:underline">
                            {project.name}
                          </Link>
                        ) : (
                          <span className="italic text-slate-400">Deleted</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {assignee ? (
                          <span className="flex items-center gap-2">
                            <Avatar name={assignee.name} color={assignee.color} size="xs" />
                            <span className="text-slate-600">{assignee.name}</span>
                          </span>
                        ) : (
                          <span className="text-xs italic text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-red-600">{fmtDate(t.dueDate)}</td>
                      <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                      <td className="px-4 py-3"><TaskStatusBadge status={t.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
