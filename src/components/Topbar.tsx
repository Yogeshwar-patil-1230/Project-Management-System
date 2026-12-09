import { useMemo, useRef, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, ChevronDown, LogOut, Menu, Search, Settings, UserCircle } from 'lucide-react';
import { useStore } from '../lib/store';
import { isTaskOverdue, timeAgo } from '../lib/utils';
import { Avatar } from './ui';

interface TopbarProps {
  onOpenMobileMenu: () => void;
  onToggleCollapse: () => void;
}

export default function Topbar({ onOpenMobileMenu, onToggleCollapse }: TopbarProps) {
  const { user, tasks, activities, logout, notify } = useStore();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [query, setQuery] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const overdueCount = useMemo(() => tasks.filter(isTaskOverdue).length, [tasks]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return tasks.filter((t) => t.title.toLowerCase().includes(q)).slice(0, 5);
  }, [query, tasks]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleLogout = () => {
    logout();
    notify('info', 'You have been logged out. See you soon!');
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/85 px-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] backdrop-blur-md sm:px-6">
      <button
        onClick={onOpenMobileMenu}
        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>
      <button
        onClick={onToggleCollapse}
        className="hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:block"
        aria-label="Toggle sidebar"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Search */}
      <div className="relative ml-auto hidden max-w-md flex-1 md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tasks…"
          className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
        {results.length > 0 && (
          <div className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            {results.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setQuery('');
                  navigate('/tasks');
                }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-brand-50"
              >
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="truncate">{t.title}</span>
              </button>
            ))}
            <button
              onClick={() => {
                setQuery('');
                navigate('/tasks');
              }}
              className="w-full border-t border-slate-100 px-4 py-2 text-xs font-semibold text-brand-600 hover:bg-brand-50"
            >
              View all tasks →
            </button>
          </div>
        )}
      </div>

      <div className="ml-auto flex items-center gap-1 md:ml-2">
        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotifOpen((v) => !v)}
            className="relative rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
            {overdueCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {overdueCount}
              </span>
            )}
          </button>
          {notifOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="absolute right-0 top-full z-40 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
            >
              <p className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-slate-800">
                Notifications
              </p>
              <div className="max-h-80 overflow-y-auto scroll-thin">
                {overdueCount > 0 && (
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="text-sm font-semibold text-red-600">
                      {overdueCount} overdue task{overdueCount > 1 ? 's' : ''}
                    </p>
                    <p className="text-xs text-slate-500">Tasks past their due date need attention.</p>
                  </div>
                )}
                {activities.slice(0, 5).map((a) => (
                  <div key={a.id} className="border-b border-slate-50 px-4 py-3 last:border-0">
                    <p className="text-sm text-slate-700">
                      <span className="font-semibold">{a.actor}</span> {a.message}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">{timeAgo(a.timestamp)}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>

        {/* User menu */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-slate-100"
            aria-label="Account menu"
          >
            {user && <Avatar name={user.name} color="#2563eb" size="sm" />}
            <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
          </button>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="absolute right-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
            >
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="truncate text-sm font-bold text-slate-900">{user?.name}</p>
                <p className="truncate text-xs text-slate-500">{user?.email}</p>
              </div>
              <Link
                to="/settings"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
              >
                <UserCircle className="h-4.5 w-4.5 text-slate-400" /> My Profile
              </Link>
              <Link
                to="/settings?tab=password"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
              >
                <Settings className="h-4.5 w-4.5 text-slate-400" /> Settings
              </Link>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 border-t border-slate-100 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4.5 w-4.5" /> Logout
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </header>
  );
}
