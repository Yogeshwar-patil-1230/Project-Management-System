import { useEffect, useState } from 'react';
import { useStore } from '../lib/store';
import type { Member } from '../lib/types';
import { AVATAR_COLORS, isValidEmail, todayISO } from '../lib/utils';
import { Button, Field, Modal, SelectInput, TextInput } from './ui';

const ROLES = [
  'Project Manager',
  'Frontend Developer',
  'Backend Developer',
  'Full-Stack Developer',
  'QA Engineer',
  'UI/UX Designer',
  'DevOps Engineer',
  'Business Analyst',
  'Scrum Master',
];

const DEPARTMENTS = ['Management', 'Engineering', 'Quality Assurance', 'Design', 'Operations', 'Product'];

interface MemberFormState {
  name: string;
  email: string;
  role: string;
  department: string;
  phone: string;
  joinedDate: string;
  projectIds: string[];
}

const emptyForm = (): MemberFormState => ({
  name: '',
  email: '',
  role: '',
  department: 'Engineering',
  phone: '',
  joinedDate: todayISO(),
  projectIds: [],
});

export default function MemberModal({
  open,
  onClose,
  member,
}: {
  open: boolean;
  onClose: () => void;
  member: Member | null;
}) {
  const { projects, members, addMember, updateMember, setMemberProjects, notify } = useStore();
  const [form, setForm] = useState<MemberFormState>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof MemberFormState, string>>>({});

  useEffect(() => {
    if (open) {
      setErrors({});
      setForm(
        member
          ? {
              name: member.name,
              email: member.email,
              role: member.role,
              department: member.department,
              phone: member.phone,
              joinedDate: member.joinedDate,
              projectIds: projects.filter((p) => p.memberIds.includes(member.id)).map((p) => p.id),
            }
          : emptyForm(),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, member]);

  const set = <K extends keyof MemberFormState>(key: K, value: MemberFormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const toggleProject = (id: string) => {
    setForm((f) => ({
      ...f,
      projectIds: f.projectIds.includes(id)
        ? f.projectIds.filter((p) => p !== id)
        : [...f.projectIds, id],
    }));
  };

  const validate = (): boolean => {
    const errs: Partial<Record<keyof MemberFormState, string>> = {};
    if (!form.name.trim()) errs.name = 'Full name is required.';
    else if (form.name.trim().length < 3) errs.name = 'Name must be at least 3 characters.';
    if (!form.email.trim()) errs.email = 'Email address is required.';
    else if (!isValidEmail(form.email)) errs.email = 'Enter a valid email address.';
    else if (
      members.some(
        (m) => m.email.toLowerCase() === form.email.trim().toLowerCase() && m.id !== member?.id,
      )
    )
      errs.email = 'Another team member already uses this email.';
    if (!form.role) errs.role = 'Please select a role.';
    if (form.phone && !/^[+\d\s().-]{7,20}$/.test(form.phone))
      errs.phone = 'Enter a valid phone number.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    if (member) {
      await updateMember(member.id, {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: form.role,
        department: form.department,
        phone: form.phone.trim(),
        joinedDate: form.joinedDate,
      });
      await setMemberProjects(member.id, form.projectIds);
    } else {
      const color = AVATAR_COLORS[members.length % AVATAR_COLORS.length]!;
      const newId = await addMember({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: form.role,
        department: form.department,
        phone: form.phone.trim(),
        color,
        joinedDate: form.joinedDate,
      });
      if (newId && form.projectIds.length > 0) {
        await setMemberProjects(newId, form.projectIds);
        notify('success', `${form.name.trim()} was assigned to ${form.projectIds.length} project${form.projectIds.length > 1 ? 's' : ''}.`);
      }
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={member ? 'Edit Team Member' : 'Add Team Member'}
      subtitle={member ? `Update details for ${member.name}` : 'Add a new member to your team.'}
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            id="member-name"
            data-testid="member-name-input"
            label="Full Name"
            required
            placeholder="e.g. Jane Cooper"
            value={form.name}
            error={errors.name}
            onChange={(e) => set('name', e.target.value)}
          />
          <TextInput
            id="member-email"
            data-testid="member-email-input"
            label="Email Address"
            required
            type="email"
            placeholder="jane@projecthub.com"
            value={form.email}
            error={errors.email}
            onChange={(e) => set('email', e.target.value)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectInput
            id="member-role"
            data-testid="member-role-select"
            label="Role"
            required
            placeholder="Select a role…"
            value={form.role}
            error={errors.role}
            onChange={(e) => set('role', e.target.value)}
            options={ROLES.map((r) => ({ value: r, label: r }))}
          />
          <SelectInput
            id="member-department"
            data-testid="member-department-select"
            label="Department"
            value={form.department}
            onChange={(e) => set('department', e.target.value)}
            options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            id="member-phone"
            data-testid="member-phone-input"
            label="Phone"
            placeholder="+1 (555) 000-0000"
            value={form.phone}
            error={errors.phone}
            onChange={(e) => set('phone', e.target.value)}
          />
          <Field label="Joined Date">
            <input
              id="member-joined-date"
              data-testid="member-joined-date-input"
              type="date"
              value={form.joinedDate}
              onChange={(e) => set('joinedDate', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </Field>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">Assign to Projects</p>
          <div className="grid max-h-40 gap-2 overflow-y-auto rounded-lg border border-slate-200 p-3 scroll-thin">
            {projects.length === 0 && (
              <p className="px-1 py-2 text-sm text-slate-400">No projects available yet.</p>
            )}
            {projects.map((p) => (
              <label
                key={p.id}
                className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                  form.projectIds.includes(p.id)
                    ? 'border-brand-300 bg-brand-50 text-brand-800'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={form.projectIds.includes(p.id)}
                  onChange={() => toggleProject(p.id)}
                  className="h-4 w-4 rounded border-slate-300 accent-brand-600"
                />
                <span className="truncate font-medium">{p.name}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button id="member-submit-btn" data-testid="member-submit-button" onClick={handleSubmit}>{member ? 'Save Changes' : 'Add Member'}</Button>
        </div>
      </div>
    </Modal>
  );
}
