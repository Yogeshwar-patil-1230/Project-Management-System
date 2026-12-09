import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { useStore } from '../../lib/store';
import { isValidEmail } from '../../lib/utils';
import { AlertBanner, Button, TextInput } from '../../components/ui';

export default function ResetPassword() {
  const { resetPassword, notify } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const errs: typeof errors = {};
    if (!email.trim()) errs.email = 'Email address is required.';
    else if (!isValidEmail(email)) errs.email = 'Enter a valid email address.';
    if (!password) errs.password = 'New password is required.';
    else if (password.length < 6) errs.password = 'Password must be at least 6 characters.';
    if (!confirm) errs.confirm = 'Please confirm your new password.';
    else if (confirm !== password) errs.confirm = 'Passwords do not match.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const result = await resetPassword(email, password);
      setSubmitting(false);
      if (!result.ok) {
        setFormError(result.error ?? 'Reset failed. Please try again.');
        return;
      }
      notify('success', 'Password reset successfully. You can now sign in with your new password.');
      navigate('/login');
    } catch (err: any) {
      setSubmitting(false);
      setFormError(err.message || 'Reset failed. Please try again.');
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Choose a strong new password for your account."
      footer={
        <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:text-brand-700 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <AlertBanner tone="error" onClose={() => setFormError('')}>{formError}</AlertBanner>}
        <TextInput
          label="Email Address"
          required
          type="email"
          placeholder="you@company.com"
          value={email}
          error={errors.email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErrors((p) => ({ ...p, email: undefined }));
          }}
        />
        <TextInput
          label="New Password"
          required
          showPasswordToggle
          autoComplete="new-password"
          placeholder="Min. 6 characters"
          value={password}
          error={errors.password}
          onChange={(e) => {
            setPassword(e.target.value);
            setErrors((p) => ({ ...p, password: undefined }));
          }}
        />
        <TextInput
          label="Confirm New Password"
          required
          showPasswordToggle
          autoComplete="new-password"
          placeholder="Re-enter new password"
          value={confirm}
          error={errors.confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            setErrors((p) => ({ ...p, confirm: undefined }));
          }}
        />
        <Button type="submit" className="w-full" disabled={submitting} icon={<ShieldCheck className="h-4 w-4" />}>
          {submitting ? 'Resetting…' : 'Reset Password'}
        </Button>
      </form>
    </AuthLayout>
  );
}
