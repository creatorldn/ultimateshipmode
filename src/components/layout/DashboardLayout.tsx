import React, { useState, useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  HomeIcon,
  RocketIcon,
  BarChartIcon,
  SunIcon,
  MoonIcon,
  MenuIcon,
  XMarkIcon,
} from '../ui/icons';

const isClerkConfigured = !!import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

function DashboardUserButton() {
  if (!isClerkConfigured) {
    return (
      <div className="avatar avatar-sm bg-primary text-primary-foreground">
        U
      </div>
    );
  }

  try {
    const { UserButton } = require('@clerk/clerk-react');
    return (
      <UserButton
        afterSignOutUrl="/"
        appearance={{
          elements: {
            avatarBox: 'w-8 h-8',
          },
        }}
      />
    );
  } catch {
    return (
      <div className="avatar avatar-sm bg-primary text-primary-foreground">
        U
      </div>
    );
  }
}

function ThemeToggle() {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved) return saved === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  return (
    <button
      onClick={() => setIsDark(!isDark)}
      className="btn-ghost p-2"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? <SunIcon width={18} height={18} /> : <MoonIcon width={18} height={18} />}
    </button>
  );
}

const sidebarItems = [
  {
    to: '/dashboard/workspace',
    label: 'Workspace',
    icon: HomeIcon,
  },
  {
    to: '/dashboard/launches',
    label: 'My Launches',
    icon: RocketIcon,
  },
  {
    to: '/dashboard/analytics',
    label: 'Analytics',
    icon: BarChartIcon,
  },
];

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Close sidebar on route change (mobile)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 z-50 h-full w-64 bg-card border-r border-border
          transform transition-transform duration-200 ease-in-out
          lg:translate-x-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="flex flex-col h-full">
          {/* Sidebar header */}
          <div className="flex items-center justify-between h-16 px-4 border-b border-border">
            <NavLink to="/" className="flex items-center gap-2">
              <RocketIcon width={20} height={20} className="text-foreground" />
              <span className="text-base font-bold gradient-text-primary">
                UltimateShipMode
              </span>
            </NavLink>
            <button
              onClick={() => setSidebarOpen(false)}
              className="btn-ghost p-1.5 lg:hidden"
              aria-label="Close sidebar"
            >
              <XMarkIcon width={18} height={18} />
            </button>
          </div>

          {/* Sidebar navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {sidebarItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/dashboard/workspace'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-secondary text-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                  }`
                }
              >
                <item.icon width={18} height={18} />
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Sidebar footer */}
          <div className="px-3 py-4 border-t border-border">
            <div className="flex items-center gap-3 px-3 py-2">
              <DashboardUserButton />
              <span className="text-sm text-muted-foreground truncate">
                Dashboard
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="lg:pl-64 min-h-screen flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 flex items-center justify-between px-4 sm:px-6 bg-background/85 backdrop-blur-xl border-b border-border/50">
          <div className="flex items-center gap-3">
            {/* Mobile hamburger */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="btn-ghost p-2 lg:hidden"
              aria-label="Open sidebar"
            >
              <MenuIcon width={20} height={20} />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <div className="hidden lg:block">
              <DashboardUserButton />
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
