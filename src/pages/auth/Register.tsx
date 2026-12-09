import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { useStore } from '../../lib/store';
import { isValidEmail } from '../../lib/utils';
import { AlertBanner, Button, TextInput } from '../../components/ui';

interface FormErrors {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
  terms?: string;
}

export default function Register() {
  const { register, notify } = useStore();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const errs: FormErrors = {};
    if (!name.trim()) errs.name = 'Full name is required.';
    else if (name.trim().length < 3) errs.name = 'Name must be at least 3 characters.';
    if (!email.trim()) errs.email = 'Email address is required.';
    else if (!isValidEmail(email)) errs.email = 'Enter a valid email address.';
    if (!password) errs.password = 'Password is required.';
    else if (password.length < 6) errs.password = 'Password must be at least 6 characters.';
    if (!confirm) errs.confirm = 'Please confirm your password.';
    else if (confirm !== password) errs.confirm = 'Passwords do not match.';
    if (!terms) errs.terms = 'You must accept the terms to continue.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const result = await register({ name, email, password });
      setSubmitting(false);
      if (!result.ok) {
        setFormError(result.error ?? 'Registration failed. Please try again.');
        return;
      }
      notify('success', `Account created. Welcome to ProjectHub, ${name.trim().split(' ')[0]}!`);
      navigate('/dashboard');
    } catch (err: any) {
      setSubmitting(false);
      setFormError(err.message || 'Registration failed. Please try again.');
    }
  };

  const clear = (key: keyof FormErrors) => setErrors((p) => ({ ...p, [key]: undefined }));

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start managing your projects in minutes — it’s free."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <AlertBanner tone="error" onClose={() => setFormError('')}>{formError}</AlertBanner>}
        <TextInput
          id="register-name"
          data-testid="register-name-input"
          label="Full Name"
          required
          placeholder="e.g. Jane Cooper"
          value={name}
          error={errors.name}
          onChange={(e) => {
            setName(e.target.value);
            clear('name');
          }}
        />
        <TextInput
          id="register-email"
          data-testid="register-email-input"
          label="Email Address"
          required
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          error={errors.email}
          onChange={(e) => {
            setEmail(e.target.value);
            clear('email');
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            id="register-password"
            data-testid="register-password-input"
            label="Password"
            required
            showPasswordToggle
            autoComplete="new-password"
            placeholder="Min. 6 characters"
            value={password}
            error={errors.password}
            onChange={(e) => {
              setPassword(e.target.value);
              clear('password');
            }}
          />
          <TextInput
            id="register-confirm"
            data-testid="register-confirm-input"
            label="Confirm Password"
            required
            showPasswordToggle
            autoComplete="new-password"
            placeholder="Re-enter password"
            value={confirm}
            error={errors.confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              clear('confirm');
            }}
          />
        </div>
        <div>
          <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-600">
            <input
              id="register-terms"
              data-testid="register-terms-checkbox"
              type="checkbox"
              checked={terms}
              onChange={(e) => {
                setTerms(e.target.checked);
                clear('terms');
              }}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-600"
            />
            <span>
              I agree to the <span className="font-semibold text-brand-600">Terms of Service</span> and{' '}
              <span className="font-semibold text-brand-600">Privacy Policy</span>.
            </span>
          </label>
          {errors.terms && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.terms}</p>}
        </div>
        <Button id="register-submit" data-testid="register-submit-button" type="submit" className="w-full" disabled={submitting} icon={<UserPlus className="h-4 w-4" />}>
          {submitting ? 'Creating account…' : 'Create Account'}
        </Button>
      </form>
    </AuthLayout>
  );
}
