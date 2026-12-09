import { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import type { Priority, Project, ProjectStatus } from '../lib/types';
import { PRIORITIES, PROJECT_STATUSES } from '../lib/types';
import { todayISO } from '../lib/utils';
import { AlertBanner, Avatar, Button, Field, Modal, SelectInput, TextArea, TextInput } from './ui';

interface ProjectFormState {
  name: string;
  description: string;
  startDate: string;
  dueDate: string;
  priority: Priority;
  status: ProjectStatus;
  memberIds: string[];
}

const emptyForm = (): ProjectFormState => ({
  name: '',
  description: '',
  startDate: todayISO(),
  dueDate: '',
  priority: 'Medium',
  status: 'Not Started',
  memberIds: [],
});

export default function ProjectModal({
  open,
  onClose,
  project,
}: {
  open: boolean;
  onClose: () => void;
  project: Project | null; // null = create mode
}) {
  const { members, addProject, updateProject } = useStore();
  const [form, setForm] = useState<ProjectFormState>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof ProjectFormState, string>>>({});

  useEffect(() => {
    if (open) {
      setErrors({});
      setForm(
        project
          ? {
              name: project.name,
              description: project.description,
              startDate: project.startDate,
              dueDate: project.dueDate,
              priority: project.priority,
              status: project.status,
              memberIds: [...project.memberIds],
            }
          : emptyForm(),
      );
    }
  }, [open, project]);

  const set = <K extends keyof ProjectFormState>(key: K, value: ProjectFormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const toggleMember = (id: string) => {
    setForm((f) => ({
      ...f,
      memberIds: f.memberIds.includes(id)
        ? f.memberIds.filter((m) => m !== id)
        : [...f.memberIds, id],
    }));
  };

  const validate = (): boolean => {
    const errs: Partial<Record<keyof ProjectFormState, string>> = {};
    if (!form.name.trim()) errs.name = 'Project name is required.';
    else if (form.name.trim().length < 3) errs.name = 'Name must be at least 3 characters.';
    if (!form.startDate) errs.startDate = 'Start date is required.';
    if (!form.dueDate) errs.dueDate = 'Due date is required.';
    if (form.startDate && form.dueDate && form.dueDate < form.startDate)
      errs.dueDate = 'Due date cannot be before the start date.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    if (project) {
      updateProject(project.id, { ...form, name: form.name.trim() });
    } else {
      addProject({ ...form, name: form.name.trim() });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={project ? 'Edit Project' : 'Add New Project'}
      subtitle={project ? `Update details for “${project.name}”` : 'Fill in the details to create a new project.'}
    >
      <div className="space-y-4">
        <TextInput
          id="project-name"
          data-testid="project-name-input"
          label="Project Name"
          required
          placeholder="e.g. E-Commerce Platform Redesign"
          value={form.name}
          error={errors.name}
          onChange={(e) => set('name', e.target.value)}
        />
        <TextArea
          id="project-desc"
          data-testid="project-desc-input"
          label="Description"
          placeholder="Briefly describe the project goals and scope…"
          rows={3}
          value={form.description}
          onChange={(e) => set('description', e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Start Date" required error={errors.startDate}>
            <input
              id="project-start-date"
              data-testid="project-start-date-input"
              type="date"
              value={form.startDate}
              onChange={(e) => set('startDate', e.target.value)}
              className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                errors.startDate
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                  : 'border-slate-300 focus:border-brand-500 focus:ring-brand-100'
              }`}
            />
          </Field>
          <Field label="Due Date" required error={errors.dueDate}>
            <input
              id="project-due-date"
              data-testid="project-due-date-input"
              type="date"
              value={form.dueDate}
              min={form.startDate}
              onChange={(e) => set('dueDate', e.target.value)}
              className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                errors.dueDate
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                  : 'border-slate-300 focus:border-brand-500 focus:ring-brand-100'
              }`}
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectInput
            id="project-priority"
            data-testid="project-priority-select"
            label="Priority"
            required
            value={form.priority}
            onChange={(e) => set('priority', e.target.value as Priority)}
            options={PRIORITIES.map((p) => ({ value: p, label: p }))}
          />
          <SelectInput
            id="project-status"
            data-testid="project-status-select"
            label="Status"
            required
            value={form.status}
            onChange={(e) => set('status', e.target.value as ProjectStatus)}
            options={PROJECT_STATUSES.map((s) => ({ value: s, label: s }))}
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">Assign Team Members</p>
          {members.length === 0 ? (
            <AlertBanner tone="info">No team members yet. Add members from the Team page first.</AlertBanner>
          ) : (
            <div className="grid max-h-44 gap-2 overflow-y-auto rounded-lg border border-slate-200 p-3 sm:grid-cols-2 scroll-thin">
              {members.map((m) => (
                <label
                  key={m.id}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                    form.memberIds.includes(m.id)
                      ? 'border-brand-300 bg-brand-50 text-brand-800'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={form.memberIds.includes(m.id)}
                    onChange={() => toggleMember(m.id)}
                    className="h-4 w-4 rounded border-slate-300 accent-brand-600"
                  />
                  <Avatar name={m.name} color={m.color} size="xs" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{m.name}</span>
                    <span className="block truncate text-xs text-slate-400">{m.role}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button id="project-submit-btn" data-testid="project-submit-button" onClick={handleSubmit}>{project ? 'Save Changes' : 'Create Project'}</Button>
        </div>
      </div>
    </Modal>
  );
}
