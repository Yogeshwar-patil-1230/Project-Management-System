import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

export default function Layout() {
  const [collapsed, setCollapsed] = useState<boolean>(
    () => localStorage.getItem('projecthub_sidebar_collapsed') === '1',
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const toggleCollapse = () => {
    setCollapsed((c) => {
      localStorage.setItem('projecthub_sidebar_collapsed', c ? '0' : '1');
      return !c;
    });
  };

  return (
    <div className="min-h-screen bg-[#f3f5f9]">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onToggleCollapse={toggleCollapse}
      />
      <div
        className={`flex min-h-screen flex-col transition-all duration-200 ${
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'
        }`}
      >
        <Topbar onOpenMobileMenu={() => setMobileOpen(true)} onToggleCollapse={toggleCollapse} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.21, 0.47, 0.32, 0.98] }}
          >
            <Outlet />
          </motion.div>
        </main>
        <footer className="border-t border-slate-200 px-6 py-4 text-center text-xs text-slate-400">
          ProjectHub · Final-Year STQA Project · Software Testing & Quality Assurance Department
        </footer>
      </div>
    </div>
  );
}
