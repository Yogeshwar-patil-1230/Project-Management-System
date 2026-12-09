import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flag,
  ListTodo,
} from 'lucide-react';
import { useStore } from '../lib/store';
import type { Project, Task } from '../lib/types';
import { fmtDate, isTaskOverdue, todayISO } from '../lib/utils';
import { Avatar, Button, Card, EmptyState, Modal, PageHeader, PriorityBadge, TaskStatusBadge } from '../components/ui';

type CalEvent =
  | { kind: 'project'; id: string; label: string; project: Project; overdue: boolean }
  | { kind: 'task'; id: string; label: string; task: Task; overdue: boolean };

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toISO = (d: Date) => {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

export default function CalendarPage() {
  const { projects, tasks, members } = useStore();
  const navigate = useNavigate();
  const [view, setView] = useState<'month' | 'week'>('month');
  const [cursor, setCursor] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<string>(todayISO());
  const [viewingTask, setViewingTask] = useState<Task | null>(null);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalEvent[]>();
    const push = (iso: string, ev: CalEvent) => {
      const list = map.get(iso) ?? [];
      list.push(ev);
      map.set(iso, list);
    };
    projects.forEach((p) => {
      if (p.status === 'Completed') return;
      push(p.dueDate, {
        kind: 'project',
        id: p.id,
        label: p.name,
        project: p,
        overdue: p.dueDate < todayISO(),
      });
    });
    tasks.forEach((t) => {
      push(t.dueDate, { kind: 'task', id: t.id, label: t.title, task: t, overdue: isTaskOverdue(t) });
    });
    return map;
  }, [projects, tasks]);

  const monthCells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = first.getDay();
    const cells: Date[] = [];
    for (let i = 0; i < 42; i++) {
      cells.push(new Date(year, month, i + 1 - startOffset));
    }
    return cells;
  }, [cursor]);

  const weekDays = useMemo(() => {
    const start = new Date(cursor);
    start.setDate(start.getDate() - start.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  const move = (delta: number) => {
    const d = new Date(cursor);
    if (view === 'month') d.setMonth(d.getMonth() + delta);
    else d.setDate(d.getDate() + delta * 7);
    setCursor(d);
  };

  const goToday = () => {
    setCursor(new Date());
    setSelectedDay(todayISO());
  };

  const title =
    view === 'month'
      ? `${MONTH_NAMES[cursor.getMonth()]} ${cursor.getFullYear()}`
      : (() => {
          const start = weekDays[0]!;
          const end = weekDays[6]!;
          const sameMonth = start.getMonth() === end.getMonth();
          return sameMonth
            ? `${MONTH_NAMES[start.getMonth()]} ${start.getDate()}–${end.getDate()}, ${start.getFullYear()}`
            : `${MONTH_NAMES[start.getMonth()].slice(0, 3)} ${start.getDate()} – ${MONTH_NAMES[end.getMonth()].slice(0, 3)} ${end.getDate()}, ${end.getFullYear()}`;
        })();

  const selectedEvents = eventsByDay.get(selectedDay) ?? [];

  const upcoming = useMemo(() => {
    const today = todayISO();
    const list: { iso: string; ev: CalEvent }[] = [];
    eventsByDay.forEach((evs, iso) => {
      if (iso >= today) evs.forEach((ev) => list.push({ iso, ev }));
    });
    return list.sort((a, b) => a.iso.localeCompare(b.iso)).slice(0, 8);
  }, [eventsByDay]);

  const EventChip = ({ ev, compact }: { ev: CalEvent; compact?: boolean }) => {
    const base = ev.overdue
      ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
      : ev.kind === 'project'
        ? 'bg-brand-50 text-brand-700 border-brand-200 hover:bg-brand-100'
        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100';
    return (
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (ev.kind === 'project') navigate(`/projects/${ev.project.id}`);
          else setViewingTask(ev.task);
        }}
        className={`flex w-full items-center gap-1 rounded-md border px-1.5 py-0.5 text-left text-[11px] font-medium leading-tight transition-colors ${base}`}
        title={`${ev.kind === 'project' ? 'Project deadline' : 'Task deadline'}: ${ev.label}`}
      >
        {ev.kind === 'project' ? (
          <Flag className="h-3 w-3 shrink-0" />
        ) : (
          <ListTodo className="h-3 w-3 shrink-0" />
        )}
        <span className={compact ? 'truncate' : 'truncate'}>{ev.label}</span>
      </button>
    );
  };

  const today = todayISO();

  return (
    <div>
      <PageHeader
        title="Calendar"
        subtitle="Project and task deadlines at a glance — overdue items are highlighted in red."
        actions={
          <div className="flex rounded-lg border border-slate-300 bg-slate-50 p-0.5">
            <button
              onClick={() => setView('month')}
              className={`rounded-md px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                view === 'month' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Month
            </button>
            <button
              onClick={() => setView('week')}
              className={`rounded-md px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                view === 'week' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Week
            </button>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-4">
        <Card className="p-4 xl:col-span-3">
          {/* Toolbar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={goToday}>
                Today
              </Button>
              <div className="flex items-center rounded-lg border border-slate-300 bg-white">
                <button onClick={() => move(-1)} className="rounded-l-lg p-2 text-slate-500 hover:bg-slate-50 hover:text-brand-600" aria-label="Previous">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="h-5 w-px bg-slate-200" />
                <button onClick={() => move(1)} className="rounded-r-lg p-2 text-slate-500 hover:bg-slate-50 hover:text-brand-600" aria-label="Next">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="mb-4 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-brand-200 bg-brand-50" /> Project deadline
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-slate-200 bg-slate-100" /> Task deadline
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-red-200 bg-red-50" /> Overdue
            </span>
          </div>

          <motion.div
            key={`${view}-${title}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
          >
          {view === 'month' ? (
            <div>
              <div className="grid grid-cols-7 border-b border-slate-100 pb-2 text-center text-xs font-bold uppercase tracking-wide text-slate-400">
                {WEEKDAYS.map((d) => (
                  <div key={d} className="py-1">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-px overflow-hidden rounded-b-lg bg-slate-100">
                {monthCells.map((d, i) => {
                  const iso = toISO(d);
                  const inMonth = d.getMonth() === cursor.getMonth();
                  const evs = eventsByDay.get(iso) ?? [];
                  const isToday = iso === today;
                  const isSelected = iso === selectedDay;
                  return (
                    <button
                      key={i}
                      onClick={() => setSelectedDay(iso)}
                      className={`flex min-h-20 flex-col gap-1 p-1.5 text-left transition-colors sm:min-h-24 ${
                        inMonth ? 'bg-white' : 'bg-slate-50'
                      } ${isSelected ? 'ring-2 ring-inset ring-brand-500' : 'hover:bg-slate-50'}`}
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                          isToday
                            ? 'bg-brand-600 text-white'
                            : inMonth
                              ? 'text-slate-700'
                              : 'text-slate-300'
                        }`}
                      >
                        {d.getDate()}
                      </span>
                      <span className="flex flex-col gap-0.5">
                        {evs.slice(0, 2).map((ev) => (
                          <EventChip key={`${ev.kind}-${ev.id}`} ev={ev} compact />
                        ))}
                        {evs.length > 2 && (
                          <span className="px-1 text-[10px] font-bold text-slate-400">+{evs.length - 2} more</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-7">
              {weekDays.map((d) => {
                const iso = toISO(d);
                const evs = eventsByDay.get(iso) ?? [];
                const isToday = iso === today;
                const isSelected = iso === selectedDay;
                return (
                  <button
                    key={iso}
                    onClick={() => setSelectedDay(iso)}
                    className={`flex min-h-40 flex-col rounded-xl border p-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-brand-400 bg-brand-50/60 ring-2 ring-brand-100'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wide text-slate-400">
                        {WEEKDAYS[d.getDay()]}
                      </span>
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          isToday ? 'bg-brand-600 text-white' : 'text-slate-700'
                        }`}
                      >
                        {d.getDate()}
                      </span>
                    </div>
                    <span className="flex flex-col gap-1">
                      {evs.length === 0 && (
                        <span className="rounded-md border border-dashed border-slate-200 px-1.5 py-2 text-center text-[10px] text-slate-300">
                          No deadlines
                        </span>
                      )}
                      {evs.map((ev) => (
                        <EventChip key={`${ev.kind}-${ev.id}`} ev={ev} />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          </motion.div>
        </Card>

        {/* Side panel */}
        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="text-sm font-bold text-slate-900">
              {fmtDate(selectedDay)}
            </h3>
            <p className="mb-3 text-xs text-slate-400">
              {selectedEvents.length} deadline{selectedEvents.length === 1 ? '' : 's'}
            </p>
            {selectedEvents.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 px-3 py-6 text-center text-xs text-slate-400">
                Nothing scheduled for this day.
              </p>
            ) : (
              <ul className="space-y-2">
                {selectedEvents.map((ev) => (
                  <li key={`${ev.kind}-${ev.id}`}>
                    <EventChip ev={ev} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <CalendarDays className="h-4 w-4 text-brand-500" /> Upcoming Deadlines
            </h3>
            {upcoming.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="h-6 w-6" />}
                title="All clear!"
                description="No upcoming deadlines scheduled."
              />
            ) : (
              <ul className="space-y-3">
                {upcoming.map(({ iso, ev }) => (
                  <li key={`${iso}-${ev.kind}-${ev.id}`} className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 flex-col items-center justify-center rounded-lg text-[10px] font-bold leading-none ${
                        ev.overdue ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-600'
                      }`}
                    >
                      {ev.kind === 'project' ? <Flag className="h-3.5 w-3.5" /> : <ListTodo className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <button
                        onClick={() =>
                          ev.kind === 'project'
                            ? navigate(`/projects/${ev.project.id}`)
                            : setViewingTask(ev.task)
                        }
                        className="block w-full truncate text-left text-xs font-semibold text-slate-700 hover:text-brand-600"
                      >
                        {ev.label}
                      </button>
                      <p className="text-[11px] text-slate-400">{fmtDate(iso)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* Task quick view */}
      <Modal
        open={!!viewingTask}
        onClose={() => setViewingTask(null)}
        title={viewingTask?.title ?? ''}
        subtitle={viewingTask ? `Due ${fmtDate(viewingTask.dueDate)}` : ''}
        size="sm"
      >
        {viewingTask && (() => {
          const project = projects.find((p) => p.id === viewingTask.projectId);
          const assignee = members.find((m) => m.id === viewingTask.assigneeId);
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <TaskStatusBadge status={viewingTask.status} />
                <PriorityBadge priority={viewingTask.priority} />
                {isTaskOverdue(viewingTask) && (
                  <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-semibold text-white">Overdue</span>
                )}
              </div>
              <p className="text-sm leading-relaxed text-slate-600">
                {viewingTask.description || 'No description provided.'}
              </p>
              <div className="rounded-xl bg-slate-50 p-4 text-sm">
                <p className="text-slate-600">
                  <strong>Project:</strong>{' '}
                  {project ? (
                    <Link
                      to={`/projects/${project.id}`}
                      onClick={() => setViewingTask(null)}
                      className="font-semibold text-brand-600 hover:underline"
                    >
                      {project.name}
                    </Link>
                  ) : (
                    '—'
                  )}
                </p>
                <p className="mt-2 flex items-center gap-2 text-slate-600">
                  <strong>Assignee:</strong>
                  {assignee ? (
                    <span className="flex items-center gap-1.5">
                      <Avatar name={assignee.name} color={assignee.color} size="xs" /> {assignee.name}
                    </span>
                  ) : (
                    <span className="italic text-slate-400">Unassigned</span>
                  )}
                </p>
              </div>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setViewingTask(null)}>
                  Close
                </Button>
                <Button onClick={() => { setViewingTask(null); navigate('/tasks'); }}>
                  Open Task Board
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
