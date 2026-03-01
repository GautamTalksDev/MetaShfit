import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Toasts } from './Toasts.jsx';
import { ReplayModal } from './ReplayModal.jsx';
import { useReplay } from '../hooks/index.js';

const navItems = [
  { to: '/', label: 'Overview' },
  { to: '/systems', label: 'Systems' },
  { to: '/incidents', label: 'Incidents' },
  { to: '/replay', label: 'Replay' },
  { to: '/settings', label: 'Settings' },
];

function DesktopSidebar() {
  return (
    <aside className="hidden md:flex md:flex-col w-60 border-r border-slate-800 bg-slate-950/90">
      <div className="px-4 py-4 border-b border-slate-800">
        <div className="text-lg font-bold tracking-tight text-white font-sans">
          <span className="text-cyan-400">Meta</span>
          <span className="text-fuchsia-400">Shift</span>
        </div>
        <p className="mt-1 text-xs text-slate-500 font-sans">
          Estate operations cockpit
        </p>
      </div>
      <nav className="flex-1 px-2 py-4 space-y-1" aria-label="Main">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              [
                'flex items-center px-3 py-2 rounded-md text-sm font-medium font-sans transition-colors',
                isActive
                  ? 'bg-slate-800 text-cyan-400'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70',
              ].join(' ')
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="px-4 py-3 border-t border-slate-800 text-xs text-slate-500 font-sans flex items-center gap-4">
        <div
          className="relative group flex items-center gap-1 cursor-default"
          aria-label="Mac keyboard shortcuts"
        >
          <span aria-hidden className="text-sm">
            
          </span>
          <span className="hidden group-hover:inline text-[11px] text-slate-400">
            ⌘K to jump, R to refresh
          </span>
          <span className="sr-only">On macOS: ⌘K to jump, R to refresh</span>
        </div>
        <div
          className="relative group flex items-center gap-1 cursor-default"
          aria-label="Windows keyboard shortcuts"
        >
          <span aria-hidden className="text-base">
            ⊞
          </span>
          <span className="hidden group-hover:inline text-[11px] text-slate-400">
            Ctrl+K to jump, R to refresh
          </span>
          <span className="sr-only">On Windows: Ctrl+K to jump, R to refresh</span>
        </div>
      </div>
    </aside>
  );
}

function MobileTopNav() {
  return (
    <div className="md:hidden border-b border-slate-800 bg-slate-950/95 px-3 py-3 flex gap-2 overflow-x-auto">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          className={({ isActive }) =>
            [
              'whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium font-sans border',
              isActive
                ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-300'
                : 'border-slate-700 text-slate-400 hover:text-slate-100 hover:bg-slate-800/70',
            ].join(' ')
          }
        >
          {item.label}
        </NavLink>
      ))}
    </div>
  );
}

export function AppShell() {
  const replay = useReplay();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 antialiased flex">
      <DesktopSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <MobileTopNav />
        <div className="flex-1 min-w-0">
          <Outlet />
        </div>
      </div>

      <ReplayModal
        data={replay.replayData}
        loading={replay.replayLoading}
        error={replay.replayError}
        loadReplay={replay.loadReplay}
      />
      <Toasts />
    </div>
  );
}

