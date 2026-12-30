import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { t } from '../../lib/i18n';
import { AppRoute } from '../../../src/types';
import { Button } from '../ui/button';
import { LanguageSelector } from './LanguageSelector';
import { cn } from '../../lib/utils';

export const PublicHeader: React.FC = () => {
  const { route, navigate, state } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ label: string; target: AppRoute }> = [
    { label: t(state.language, 'nav.home'), target: 'landing' },
    { label: t(state.language, 'nav.about'), target: 'about' },
    { label: t(state.language, 'nav.howItWorks'), target: 'how-it-works' },
    { label: t(state.language, 'nav.opportunities'), target: 'opportunities' },
  ];

  const handleNav = (target: AppRoute) => {
    setMobileOpen(false);
    navigate(target);
  };

  const dashboardRoute: AppRoute =
    state.currentUser?.role === 'recruiter'
      ? 'recruiter-dashboard'
      : state.currentUser?.role === 'admin'
      ? 'admin-dashboard'
      : 'student-dashboard';

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060B18]/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer hover:text-cyan-200 transition-colors"
        >
          KAUSHLIFY
        </button>

        {/* Zone 2: Clean single-line text links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Primary navigation">
          {navItems.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => handleNav(item.target)}
              className={cn(
                'whitespace-nowrap shrink-0 cursor-pointer py-1 transition-colors border-b-2',
                route === item.target
                  ? 'text-white border-cyan-400'
                  : 'text-slate-300 border-transparent hover:text-white hover:border-white/30'
              )}
            >
              {item.label}
            </button>
          ))}
          {!state.currentUser && (
            <button
              type="button"
              onClick={() => handleNav('login')}
              className={cn(
                'whitespace-nowrap shrink-0 cursor-pointer py-1 transition-colors border-b-2',
                route === 'login'
                  ? 'text-white border-cyan-400'
                  : 'text-slate-300 border-transparent hover:text-white hover:border-white/30'
              )}
            >
              {t(state.language, 'nav.login')}
            </button>
          )}
        </nav>

        {/* Zone 3: Compact language control + primary action */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <LanguageSelector compact />
          {state.currentUser ? (
            <Button size="sm" onClick={() => handleNav(dashboardRoute)}>
              {t(state.language, 'nav.dashboard')}
            </Button>
          ) : (
            <Button size="sm" onClick={() => handleNav('register')}>
              {t(state.language, 'nav.getStarted')}
            </Button>
          )}
        </div>

        {/* Mobile menu toggle */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          <LanguageSelector compact />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="h-10 w-10 rounded-lg border border-white/12 flex items-center justify-center text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#080F20] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => handleNav(item.target)}
              className={cn(
                'block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer',
                route === item.target
                  ? 'bg-violet-600/20 text-white'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              )}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
            {state.currentUser ? (
              <Button className="w-full" onClick={() => handleNav(dashboardRoute)}>
                {t(state.language, 'nav.dashboard')}
              </Button>
            ) : (
              <>
                <Button variant="secondary" className="w-full" onClick={() => handleNav('login')}>
                  {t(state.language, 'nav.login')}
                </Button>
                <Button className="w-full" onClick={() => handleNav('register')}>
                  {t(state.language, 'nav.getStarted')}
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
