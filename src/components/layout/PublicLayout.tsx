import React, { useState, useEffect } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { SunIcon, MoonIcon, RocketIcon, MenuIcon, XMarkIcon } from '../ui/icons';

const isClerkConfigured = !!import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

function AuthButtons() {
  if (!isClerkConfigured) {
    return (
      <>
        <Link to="/sign-in" className="btn-ghost text-sm">
          Sign In
        </Link>
        <Link to="/sign-up" className="btn-primary text-sm">
          Sign Up
        </Link>
      </>
    );
  }

  // Dynamically import Clerk components only when configured
  try {
    const { useAuth, UserButton } = require('@clerk/clerk-react');
    const { isSignedIn, isLoaded } = useAuth();

    if (!isLoaded) {
      return <div className="w-8 h-8 rounded-full skeleton" />;
    }

    if (isSignedIn) {
      return (
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard/workspace"
            className="btn-primary text-sm"
          >
            Dashboard
          </Link>
          <UserButton
            afterSignOutUrl="/"
            appearance={{
              elements: {
                avatarBox: 'w-8 h-8',
              },
            }}
          />
        </div>
      );
    }

    return (
      <>
        <Link to="/sign-in" className="btn-ghost text-sm">
          Sign In
        </Link>
        <Link to="/sign-up" className="btn-primary text-sm">
          Sign Up
        </Link>
      </>
    );
  } catch {
    return (
      <>
        <Link to="/sign-in" className="btn-ghost text-sm">
          Sign In
        </Link>
        <Link to="/sign-up" className="btn-primary text-sm">
          Sign Up
        </Link>
      </>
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

const navLinks = [
  { to: '/launches', label: 'Launches' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/categories', label: 'Categories' },
];

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Navbar */}
      <nav className="nav-premium">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Logo */}
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center gap-2 shrink-0">
                <RocketIcon width={22} height={22} className="text-foreground" />
                <span className="text-lg font-bold gradient-text-primary">
                  UltimateShipMode
                </span>
              </Link>

              {/* Desktop nav links */}
              <div className="hidden md:flex items-center gap-1">
                {navLinks.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    className={({ isActive }) =>
                      `nav-link ${isActive ? 'nav-link-active' : ''}`
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
              </div>
            </div>

            {/* Right: Auth + Theme */}
            <div className="flex items-center gap-2">
              <div className="hidden md:flex items-center gap-2">
                <AuthButtons />
              </div>
              <ThemeToggle />

              {/* Mobile hamburger */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden btn-ghost p-2"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? (
                  <XMarkIcon width={20} height={20} />
                ) : (
                  <MenuIcon width={20} height={20} />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border/50 animate-slide-down">
            <div className="px-4 py-3 space-y-1">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `block nav-link ${isActive ? 'nav-link-active' : ''}`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <div className="pt-3 border-t border-border/50 flex items-center gap-2">
                <AuthButtons />
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Main content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 bg-card/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <RocketIcon width={16} height={16} className="text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                UltimateShipMode
              </span>
            </div>
            <div className="flex items-center gap-6">
              <Link to="/launches" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Launches
              </Link>
              <Link to="/leaderboard" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Leaderboard
              </Link>
              <Link to="/categories" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Categories
              </Link>
            </div>
            <p className="text-xs text-muted-foreground">
              &copy; {new Date().getFullYear()} UltimateShipMode. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
