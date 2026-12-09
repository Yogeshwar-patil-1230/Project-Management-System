import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { KeyRound, LogOut, RotateCcw, Save, ShieldCheck, UserCircle } from 'lucide-react';
import { useStore } from '../lib/store';
import { isValidEmail } from '../lib/utils';
import {
  AlertBanner,
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  PageHeader,
  TextInput,
} from '../components/ui';

type Tab = 'profile' | 'password' | 'preferences';

export default function Settings() {
  const { user, updateProfile, changePassword, logout, notify, resetDemoData } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = (searchParams.get('tab') as Tab) || 'profile';

  // profile form
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [role, setRole] = useState(user?.role ?? '');
  const [profileErrors, setProfileErrors] = useState<{ name?: string; email?: string; phone?: string }>({});
  const [profileMsg, setProfileMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  // password form
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwErrors, setPwErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [pwMsg, setPwMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  // preferences
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(true);
  const [overdueAlerts, setOverdueAlerts] = useState(true);

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      setPhone(user.phone);
      setRole(user.role);
    }
  }, [user]);

  const setTab = (t: Tab) => setSearchParams({ tab: t });

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    const errs: typeof profileErrors = {};
    if (!name.trim()) errs.name = 'Full name is required.';
    else if (name.trim().length < 3) errs.name = 'Name must be at least 3 characters.';
    if (!email.trim()) errs.email = 'Email address is required.';
    else if (!isValidEmail(email)) errs.email = 'Enter a valid email address.';
    if (phone && !/^[+\d\s().-]{7,20}$/.test(phone)) errs.phone = 'Enter a valid phone number.';
    setProfileErrors(errs);
    if (Object.keys(errs).length > 0) {
      setProfileMsg({ tone: 'error', text: 'Please fix the highlighted fields and try again.' });
      return;
    }
    const result = await updateProfile({ name, email, phone, role });
    if (!result.ok) {
      setProfileMsg({ tone: 'error', text: result.error ?? 'Update failed.' });
      return;
    }
    setProfileMsg({ tone: 'success', text: 'Profile updated successfully.' });
    notify('success', 'Your profile information was updated.');
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    const errs: typeof pwErrors = {};
    if (!currentPw) errs.current = 'Current password is required.';
    if (!newPw) errs.next = 'New password is required.';
    else if (newPw.length < 6) errs.next = 'New password must be at least 6 characters.';
    else if (newPw === currentPw) errs.next = 'New password must differ from the current one.';
    if (!confirmPw) errs.confirm = 'Please confirm the new password.';
    else if (confirmPw !== newPw) errs.confirm = 'Passwords do not match.';
    setPwErrors(errs);
    if (Object.keys(errs).length > 0) {
      setPwMsg({ tone: 'error', text: 'Please fix the highlighted fields and try again.' });
      return;
    }
    const result = await changePassword(currentPw, newPw);
    if (!result.ok) {
      setPwErrors({ current: result.error });
      setPwMsg({ tone: 'error', text: result.error ?? 'Password change failed.' });
      return;
    }
    setCurrentPw('');
    newPw && setNewPw('');
    confirmPw && setConfirmPw('');
    setPwMsg({ tone: 'success', text: 'Password changed successfully.' });
    notify('success', 'Your password was changed successfully.');
  };

  const tabs: { id: Tab; label: string; icon: typeof UserCircle }[] = [
    { id: 'profile', label: 'Profile', icon: UserCircle },
    { id: 'password', label: 'Password', icon: KeyRound },
    { id: 'preferences', label: 'Preferences', icon: ShieldCheck },
  ];

  const Toggle = ({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description: string }) => (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div>
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        <p className="text-xs text-slate-500">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => {
          onChange(!checked);
          notify('success', `${label} ${!checked ? 'enabled' : 'disabled'}.`);
        }}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-brand-600' : 'bg-slate-300'}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
            checked ? 'left-[22px]' : 'left-0.5'
          }`}
        />
      </button>
    </div>
  );

  return (
    <div>
      <PageHeader title="Profile & Settings" subtitle="Manage your account information, security and preferences." />

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Profile summary card */}
        <Card className="h-fit p-6 text-center lg:col-span-1">
          {user && (
            <>
              <div className="flex justify-center">
                <Avatar name={user.name} color="#2563eb" size="lg" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">{user.name}</h2>
              <p className="text-sm font-medium text-brand-600">{user.role}</p>
              <p className="mt-1 text-xs text-slate-400">{user.email}</p>
              <div className="mt-5 space-y-2 border-t border-slate-100 pt-5">
                <Button variant="outline" className="w-full" icon={<LogOut className="h-4 w-4" />} onClick={() => setLogoutOpen(true)}>
                  Logout
                </Button>
                <Button variant="ghost" className="w-full text-red-600 hover:bg-red-50" icon={<RotateCcw className="h-4 w-4" />} onClick={() => setResetOpen(true)}>
                  Reset Demo Data
                </Button>
              </div>
            </>
          )}
        </Card>

        {/* Tabs + forms */}
        <div className="lg:col-span-3">
          <div className="mb-5 flex gap-1 rounded-xl border border-slate-200 bg-white p-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  tab === t.id ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                }`}
              >
                <t.icon className="h-4 w-4" />
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            ))}
          </div>

          {tab === 'profile' && (
            <Card className="p-6">
              <h2 className="text-base font-bold text-slate-900">Profile Information</h2>
              <p className="mb-5 text-xs text-slate-500">Update your personal details and contact information.</p>
              <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
                {profileMsg && (
                  <AlertBanner tone={profileMsg.tone} onClose={() => setProfileMsg(null)}>
                    {profileMsg.text}
                  </AlertBanner>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextInput label="Full Name" required value={name} error={profileErrors.name} onChange={(e) => { setName(e.target.value); setProfileErrors((p) => ({ ...p, name: undefined })); }} />
                  <TextInput label="Email Address" required type="email" value={email} error={profileErrors.email} onChange={(e) => { setEmail(e.target.value); setProfileErrors((p) => ({ ...p, email: undefined })); }} />
                  <TextInput label="Phone" value={phone} error={profileErrors.phone} placeholder="+1 (555) 000-0000" onChange={(e) => { setPhone(e.target.value); setProfileErrors((p) => ({ ...p, phone: undefined })); }} />
                  <TextInput label="Job Title / Role" value={role} onChange={(e) => setRole(e.target.value)} />
                </div>
                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <Button type="submit" icon={<Save className="h-4 w-4" />}>Save Changes</Button>
                </div>
              </form>
            </Card>
          )}

          {tab === 'password' && (
            <Card className="p-6">
              <h2 className="text-base font-bold text-slate-900">Change Password</h2>
              <p className="mb-5 text-xs text-slate-500">Choose a strong password with at least 6 characters.</p>
              <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
                {pwMsg && (
                  <AlertBanner tone={pwMsg.tone} onClose={() => setPwMsg(null)}>
                    {pwMsg.text}
                  </AlertBanner>
                )}
                <TextInput label="Current Password" required showPasswordToggle autoComplete="current-password" value={currentPw} error={pwErrors.current} onChange={(e) => { setCurrentPw(e.target.value); setPwErrors((p) => ({ ...p, current: undefined })); }} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextInput label="New Password" required showPasswordToggle autoComplete="new-password" value={newPw} error={pwErrors.next} onChange={(e) => { setNewPw(e.target.value); setPwErrors((p) => ({ ...p, next: undefined })); }} />
                  <TextInput label="Confirm New Password" required showPasswordToggle autoComplete="new-password" value={confirmPw} error={pwErrors.confirm} onChange={(e) => { setConfirmPw(e.target.value); setPwErrors((p) => ({ ...p, confirm: undefined })); }} />
                </div>
                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <Button type="submit" icon={<KeyRound className="h-4 w-4" />}>Update Password</Button>
                </div>
              </form>
            </Card>
          )}

          {tab === 'preferences' && (
            <Card className="p-6">
              <h2 className="text-base font-bold text-slate-900">Notification Preferences</h2>
              <p className="mb-3 text-xs text-slate-500">Control how ProjectHub keeps you informed.</p>
              <div className="divide-y divide-slate-100">
                <Toggle checked={emailNotifs} onChange={setEmailNotifs} label="Email notifications" description="Receive updates about project and task changes." />
                <Toggle checked={weeklyDigest} onChange={setWeeklyDigest} label="Weekly digest" description="A summary of your team’s progress every Monday." />
                <Toggle checked={overdueAlerts} onChange={setOverdueAlerts} label="Overdue alerts" description="Get alerted as soon as a task passes its due date." />
              </div>
            </Card>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={() => {
          logout();
          notify('info', 'You have been logged out. See you soon!');
        }}
        title="Logout"
        confirmLabel="Logout"
        message={<>Are you sure you want to logout of ProjectHub? Any unsaved changes will be lost.</>}
      />
      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={resetDemoData}
        title="Reset Demo Data"
        confirmLabel="Reset Data"
        message={
          <>
            This will restore all projects, tasks, team members and activities to the original sample data.
            Your account will not be affected. Continue?
          </>
        }
      />
    </div>
  );
}
