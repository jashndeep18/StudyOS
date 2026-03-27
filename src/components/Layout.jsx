// src/components/Layout.jsx
import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const NAV = [
  { path: '/dashboard',    label: 'Dashboard',     icon: '🏠' },
  { path: '/chat',         label: 'AI Chatbot',     icon: '🤖' },
  { path: '/planner',      label: 'Study Planner',  icon: '📅' },
  { path: '/notes',        label: 'Notes',          icon: '📝' },
  { path: '/quiz',         label: 'Quiz',           icon: '🎯' },
  { path: '/performance',  label: 'Performance',    icon: '📊' },
  { path: '/focus',        label: 'Focus Mode',     icon: '⏱️' },
];

export default function Layout() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out. See you soon! 👋');
    navigate('/login');
  };

  const initials = profile?.name
    ? profile.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : 'S';

  return (
    <div className="flex min-h-screen bg-bg">
      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 bg-black/60 z-30 md:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 bottom-0 z-40 w-[220px] bg-surface border-r border-border flex flex-col transition-transform duration-200 ${open ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-border flex-shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-accent2 flex items-center justify-center text-lg flex-shrink-0">📚</div>
          <div>
            <div className="font-syne font-extrabold text-lg text-white leading-none">
              Study<span className="text-accent">OS</span>
            </div>
            <div className="text-[11px] text-muted mt-0.5">Smart Student System</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto">
          {NAV.map(item => (
            <NavLink key={item.path} to={item.path} onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all border
                ${isActive
                  ? 'bg-accent/10 text-accent border-accent/20'
                  : 'text-muted border-transparent hover:bg-surface2 hover:text-white'}`
              }>
              <span className="text-base w-5 text-center flex-shrink-0">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* User footer */}
        <div className="px-4 py-4 border-t border-border flex-shrink-0">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-accent text-xs font-bold font-mono flex-shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-white truncate">{profile?.name || 'Student'}</div>
              <div className="text-[11px] text-muted font-mono">#{profile?.roll_number || '—'}</div>
            </div>
          </div>
          <button onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-muted hover:text-accent2 hover:bg-accent2/10 transition-all">
            🚪 Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 md:ml-[220px] min-h-screen flex flex-col">
        {/* Mobile header */}
        <header className="md:hidden sticky top-0 z-20 bg-surface border-b border-border px-4 py-3 flex items-center justify-between flex-shrink-0">
          <button onClick={() => setOpen(true)}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-surface2 text-white text-lg">
            ☰
          </button>
          <div className="font-syne font-bold text-base text-white">
            Study<span className="text-accent">OS</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-accent text-xs font-bold">
            {initials}
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 p-5 md:p-8 page-enter">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
