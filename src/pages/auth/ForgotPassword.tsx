import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, MailCheck } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { useStore } from '../../lib/store';
import { isValidEmail } from '../../lib/utils';
import { AlertBanner, Button, TextInput } from '../../components/ui';

export default function ForgotPassword() {
  const { forgotPassword } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Email address is required.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const result = await forgotPassword(email);
      setSubmitting(false);
      if (!result.ok) {
        setError(result.error ?? 'Something went wrong. Please try again.');
        return;
      }
      setSent(true);
    } catch (err: any) {
      setSubmitting(false);
      setError(err.message || 'Something went wrong. Please try again.');
    }
  };

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email and we’ll send you a link to reset your password."
      footer={
        <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:text-brand-700 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-5">
          <AlertBanner tone="success">
            <span className="flex items-start gap-2">
              <MailCheck className="mt-0.5 h-4.5 w-4.5 shrink-0" />
              <span>
                Reset link sent! If an account exists for <strong>{email}</strong>, you will receive an
                email with instructions shortly.
              </span>
            </span>
          </AlertBanner>
          <p className="text-sm text-slate-500">
            In this demo build the email step is simulated. Continue directly to the reset page:
          </p>
          <Button
            className="w-full"
            icon={<KeyRound className="h-4 w-4" />}
            onClick={() => navigate(`/reset-password?email=${encodeURIComponent(email)}`)}
          >
            Open Reset Password Page
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && <AlertBanner tone="error" onClose={() => setError('')}>{error}</AlertBanner>}
          <TextInput
            label="Email Address"
            required
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            error={undefined}
            onChange={(e) => {
              setEmail(e.target.value);
              setError('');
            }}
          />
          <Button type="submit" className="w-full" disabled={submitting} icon={<MailCheck className="h-4 w-4" />}>
            {submitting ? 'Sending…' : 'Send Reset Link'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
