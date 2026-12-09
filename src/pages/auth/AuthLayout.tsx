import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BarChart3, CheckCircle2, FolderKanban, PanelsTopLeft, Users } from 'lucide-react';

const highlights = [
  { icon: FolderKanban, text: 'Manage projects & tasks end-to-end' },
  { icon: Users, text: 'Collaborate with your whole team' },
  { icon: BarChart3, text: 'Track progress with live analytics' },
];

export default function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-[#f3f5f9]">
      {/* Brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-brand-800 p-10 text-white lg:flex xl:w-[55%]">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage: 'url(/images/auth-team.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-brand-900/95 via-brand-800/85 to-brand-600/70" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <PanelsTopLeft className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-extrabold tracking-tight">ProjectHub</p>
            <p className="text-xs text-brand-200">Project Management System</p>
          </div>
        </div>
        <div className="relative z-10 max-w-md">
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight xl:text-4xl">
            Plan, track and deliver your projects with confidence.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-brand-100">
            A professional SaaS platform for managing projects, tasks, teams and deadlines —
            built as a final-year Software Testing & Quality Assurance project.
          </p>
          <ul className="mt-8 space-y-3">
            {highlights.map((h) => (
              <li key={h.text} className="flex items-center gap-3 text-sm font-medium text-brand-50">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 backdrop-blur">
                  <h.icon className="h-4 w-4" />
                </span>
                {h.text}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative z-10 flex items-center gap-2 text-xs text-brand-200">
          <CheckCircle2 className="h-4 w-4" />
          STQA Final-Year Project · Ready for Supabase integration
        </div>
      </div>

      {/* Form panel */}
      <div className="flex w-full flex-col items-center justify-center px-4 py-10 sm:px-8 lg:w-1/2 xl:w-[45%]">
        <motion.div
          className="w-full max-w-md"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.21, 0.47, 0.32, 0.98] }}
        >
          <Link to="/login" className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-lg shadow-brand-600/30">
              <PanelsTopLeft className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">ProjectHub</span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>}
        </motion.div>
      </div>
    </div>
  );
}
