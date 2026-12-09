import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Info, LogIn } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { useStore } from '../../lib/store';
import { isValidEmail } from '../../lib/utils';
import { AlertBanner, Button, TextInput } from '../../components/ui';

export default function Login() {
  const { login, notify } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const errs: { email?: string; password?: string } = {};
    if (!email.trim()) errs.email = 'Email address is required.';
    else if (!isValidEmail(email)) errs.email = 'Enter a valid email address.';
    if (!password) errs.password = 'Password is required.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const result = await login(email, password);
      setSubmitting(false);
      if (!result.ok) {
        setFormError(result.error ?? 'Login failed. Please try again.');
        return;
      }
      notify('success', 'Welcome back! You have signed in successfully.');
      navigate('/dashboard');
    } catch (err: any) {
      setSubmitting(false);
      setFormError(err.message || 'Login failed. Please try again.');
    }
  };

  const fillDemo = () => {
    setEmail('admin@projecthub.com');
    setPassword('demo1234');
    setErrors({});
    setFormError('');
  };

  return (
    <AuthLayout
      title="Sign in to your account"
      subtitle="Welcome back! Please enter your credentials to continue."
      footer={
        <>
          Don’t have an account?{' '}
          <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700 hover:underline">
            Create one free
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <AlertBanner tone="error" onClose={() => setFormError('')}>{formError}</AlertBanner>}
        <TextInput
          id="login-email"
          data-testid="login-email-input"
          label="Email Address"
          required
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          error={errors.email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErrors((p) => ({ ...p, email: undefined }));
          }}
        />
        <TextInput
          id="login-password"
          data-testid="login-password-input"
          label="Password"
          required
          showPasswordToggle
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          error={errors.password}
          onChange={(e) => {
            setPassword(e.target.value);
            setErrors((p) => ({ ...p, password: undefined }));
          }}
        />
        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input
              id="login-remember"
              data-testid="login-remember-checkbox"
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-brand-600"
            />
            Remember me
          </label>
          <Link to="/forgot-password" className="text-sm font-semibold text-brand-600 hover:text-brand-700 hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button id="login-submit" data-testid="login-submit-button" type="submit" className="w-full" disabled={submitting} icon={<LogIn className="h-4 w-4" />}>
          {submitting ? 'Signing in…' : 'Sign In'}
        </Button>
        <button
          type="button"
          id="login-fill-demo"
          data-testid="login-fill-demo-button"
          onClick={fillDemo}
          className="flex w-full items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-left text-xs text-blue-800 transition-colors hover:bg-blue-100"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Demo account:</strong> admin@projecthub.com / demo1234 — click to autofill.
          </span>
        </button>
      </form>
    </AuthLayout>
  );
}
