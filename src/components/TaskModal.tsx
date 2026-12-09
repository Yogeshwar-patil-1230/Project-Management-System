import { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import type { Priority, Task, TaskStatus } from '../lib/types';
import { PRIORITIES, TASK_STATUSES } from '../lib/types';
import { todayISO } from '../lib/utils';
import { AlertBanner, Button, Field, Modal, SelectInput, TextArea, TextInput } from './ui';

interface TaskFormState {
  title: string;
  description: string;
  projectId: string;
  assigneeId: string;
  startDate: string;
  dueDate: string;
  priority: Priority;
  status: TaskStatus;
}

const emptyForm = (projectId?: string): TaskFormState => ({
  title: '',
  description: '',
  projectId: projectId ?? '',
  assigneeId: '',
  startDate: todayISO(),
  dueDate: '',
  priority: 'Medium',
  status: 'To Do',
});

export default function TaskModal({
  open,
  onClose,
  task,
  defaultProjectId,
}: {
  open: boolean;
  onClose: () => void;
  task: Task | null; // null = create mode
  defaultProjectId?: string;
}) {
  const { projects, members, addTask, updateTask } = useStore();
  const [form, setForm] = useState<TaskFormState>(emptyForm(defaultProjectId));
  const [errors, setErrors] = useState<Partial<Record<keyof TaskFormState, string>>>({});

  useEffect(() => {
    if (open) {
      setErrors({});
      setForm(
        task
          ? {
              title: task.title,
              description: task.description,
              projectId: task.projectId,
              assigneeId: task.assigneeId ?? '',
              startDate: task.startDate,
              dueDate: task.dueDate,
              priority: task.priority,
              status: task.status,
            }
          : emptyForm(defaultProjectId),
      );
    }
  }, [open, task, defaultProjectId]);

  const set = <K extends keyof TaskFormState>(key: K, value: TaskFormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = (): boolean => {
    const errs: Partial<Record<keyof TaskFormState, string>> = {};
    if (!form.title.trim()) errs.title = 'Task title is required.';
    else if (form.title.trim().length < 3) errs.title = 'Title must be at least 3 characters.';
    if (!form.projectId) errs.projectId = 'Please assign the task to a project.';
    if (!form.startDate) errs.startDate = 'Start date is required.';
    if (!form.dueDate) errs.dueDate = 'Due date is required.';
    if (form.startDate && form.dueDate && form.dueDate < form.startDate)
      errs.dueDate = 'Due date cannot be before the start date.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    const payload = {
      title: form.title.trim(),
      description: form.description,
      projectId: form.projectId,
      assigneeId: form.assigneeId || null,
      startDate: form.startDate,
      dueDate: form.dueDate,
      priority: form.priority,
      status: form.status,
    };
    if (task) updateTask(task.id, payload);
    else addTask(payload);
    onClose();
  };

  const dateInput = (value: string, onChange: (v: string) => void, error?: string, min?: string) => (
    <input
      type="date"
      value={value}
      min={min}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
        error
          ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
          : 'border-slate-300 focus:border-brand-500 focus:ring-brand-100'
      }`}
    />
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? 'Edit Task' : 'Add Task'}
      subtitle={task ? `Update details for “${task.title}”` : 'Fill in the details to create a new task.'}
    >
      <div className="space-y-4">
        <TextInput
          id="task-title"
          data-testid="task-title-input"
          label="Task Title"
          required
          placeholder="e.g. Implement login API"
          value={form.title}
          error={errors.title}
          onChange={(e) => set('title', e.target.value)}
        />
        <TextArea
          id="task-desc"
          data-testid="task-desc-input"
          label="Description"
          placeholder="Describe what needs to be done…"
          rows={3}
          value={form.description}
          onChange={(e) => set('description', e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectInput
            id="task-project"
            data-testid="task-project-select"
            label="Project"
            required
            placeholder="Select a project…"
            value={form.projectId}
            error={errors.projectId}
            onChange={(e) => set('projectId', e.target.value)}
            options={projects.map((p) => ({ value: p.id, label: p.name }))}
          />
          <SelectInput
            id="task-assignee"
            data-testid="task-assignee-select"
            label="Assign Team Member"
            placeholder="Unassigned"
            value={form.assigneeId}
            onChange={(e) => set('assigneeId', e.target.value)}
            options={members.map((m) => ({ value: m.id, label: `${m.name} — ${m.role}` }))}
          />
        </div>
        {projects.length === 0 && (
          <AlertBanner tone="info">No projects exist yet — create a project first so tasks can be assigned.</AlertBanner>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Start Date" required error={errors.startDate}>
            {dateInput(form.startDate, (v) => set('startDate', v), errors.startDate)}
          </Field>
          <Field label="Due Date" required error={errors.dueDate}>
            {dateInput(form.dueDate, (v) => set('dueDate', v), errors.dueDate, form.startDate)}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectInput
            id="task-priority"
            data-testid="task-priority-select"
            label="Priority"
            required
            value={form.priority}
            onChange={(e) => set('priority', e.target.value as Priority)}
            options={PRIORITIES.map((p) => ({ value: p, label: p }))}
          />
          <SelectInput
            id="task-status"
            data-testid="task-status-select"
            label="Status"
            required
            value={form.status}
            onChange={(e) => set('status', e.target.value as TaskStatus)}
            options={TASK_STATUSES.map((s) => ({ value: s, label: s }))}
          />
        </div>
        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button id="task-submit-btn" data-testid="task-submit-button" onClick={handleSubmit}>{task ? 'Save Changes' : 'Add Task'}</Button>
        </div>
      </div>
    </Modal>
  );
}
