import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  Briefcase,
  CheckSquare,
  ClipboardCheck,
  Columns,
  EyeOff,
  FilePlus2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  UserCircle,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { AppRoute, UserRole } from '../../../src/types';
import { t } from '../../lib/i18n';
import { cn } from '../../lib/utils';
import { LanguageSelector } from './LanguageSelector';

interface NavEntry {
  labelKey: Parameters<typeof t>[1];
  route: AppRoute;
  icon: React.FC<{ className?: string }>;
}

const ROLE_NAV: Record<UserRole, NavEntry[]> = {
  student: [
    { labelKey: 'nav.dashboard', route: 'student-dashboard', icon: LayoutDashboard },
    { labelKey: 'nav.profile', route: 'student-profile', icon: UserCircle },
    { labelKey: 'nav.assessments', route: 'skill-assessment', icon: ClipboardCheck },
    { labelKey: 'nav.projects', route: 'projects-certs', icon: FolderKanban },
    { labelKey: 'nav.opportunities', route: 'opportunities', icon: Briefcase },
    { labelKey: 'nav.applications', route: 'student-applications', icon: CheckSquare },
    { labelKey: 'nav.notifications', route: 'notifications', icon: Bell },
    { labelKey: 'nav.settings', route: 'settings', icon: Settings },
  ],
  recruiter: [
    { labelKey: 'nav.dashboard', route: 'recruiter-dashboard', icon: LayoutDashboard },
    { labelKey: 'nav.manageJobs', route: 'manage-jobs', icon: FilePlus2 },
    { labelKey: 'nav.blindCandidates', route: 'blind-candidates', icon: EyeOff },
    { labelKey: 'nav.compare', route: 'candidate-comparison', icon: Columns },
    { labelKey: 'nav.shortlist', route: 'shortlist-management', icon: ShieldCheck },
    { labelKey: 'nav.analytics', route: 'analytics-reports', icon: BarChart3 },
    { labelKey: 'nav.notifications', route: 'notifications', icon: Bell },
    { labelKey: 'nav.settings', route: 'settings', icon: Settings },
  ],
  admin: [
    { labelKey: 'nav.dashboard', route: 'admin-dashboard', icon: LayoutDashboard },
    { labelKey: 'nav.analytics', route: 'analytics-reports', icon: BarChart3 },
    { labelKey: 'nav.manageJobs', route: 'manage-jobs', icon: FilePlus2 },
    { labelKey: 'nav.blindCandidates', route: 'blind-candidates', icon: EyeOff },
    { labelKey: 'nav.shortlist', route: 'shortlist-management', icon: ShieldCheck },
    { labelKey: 'nav.notifications', route: 'notifications', icon: Bell },
    { labelKey: 'nav.settings', route: 'settings', icon: Settings },
  ],
  owner: [
    { labelKey: 'nav.dashboard', route: 'admin-dashboard', icon: LayoutDashboard },
    { labelKey: 'nav.analytics', route: 'analytics-reports', icon: BarChart3 },
    { labelKey: 'nav.manageJobs', route: 'manage-jobs', icon: FilePlus2 },
    { labelKey: 'nav.blindCandidates', route: 'blind-candidates', icon: EyeOff },
    { labelKey: 'nav.shortlist', route: 'shortlist-management', icon: ShieldCheck },
    { labelKey: 'nav.notifications', route: 'notifications', icon: Bell },
    { labelKey: 'nav.settings', route: 'settings', icon: Settings },
  ],
};

interface DashboardShellProps {
  pageTitle: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  pageTitle,
  subtitle,
  actions,
  children,
}) => {
  const { state, route, navigate, logout } = useAppStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const user = state.currentUser;
  if (!user) return <>{children}</>;

  const navItems = ROLE_NAV[user.role];
  const unreadCount = state.notifications.filter(
    (n) =>
      !n.read &&
      (n.audienceRole === 'all' ||
        n.audienceRole === user.role ||
        (user.role === 'owner' && n.audienceRole === 'admin')) &&
      (!n.userId || n.userId === user.id || user.role === 'admin' || user.role === 'owner')
  ).length;

  const roleLabel =
    user.role === 'student'
      ? 'Candidate Workspace'
      : user.role === 'recruiter'
      ? 'Recruiter Workspace'
      : user.role === 'owner'
      ? 'Owner Master Console'
      : 'Admin Console';

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#080F20] border-r border-white/10">
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="font-display text-lg font-bold tracking-tight text-white hover:text-cyan-200 transition-colors cursor-pointer"
        >
          KAUSHLIFY
        </button>
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden h-9 w-9 rounded-lg flex items-center justify-center text-slate-400 hover:bg-white/10 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-white/10">
        <p className="text-xs font-medium text-cyan-300">{roleLabel}</p>
        <p className="text-sm font-medium text-white truncate mt-0.5">{user.name}</p>
        <p className="text-xs text-slate-400 truncate">{user.email}</p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Workspace navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                navigate(item.route);
              }}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer',
                active
                  ? 'bg-violet-600/20 text-white border border-violet-500/35'
                  : 'text-slate-300 hover:bg-white/6 hover:text-white border border-transparent'
              )}
            >
              <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-cyan-300' : 'text-slate-400')} />
              <span className="truncate">{t(state.language, item.labelKey)}</span>
              {item.route === 'notifications' && unreadCount > 0 && (
                <span className="ml-auto font-mono text-xs text-cyan-300 tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10">
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-rose-500/12 hover:text-rose-200 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>{t(state.language, 'nav.logout')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#060B18] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block lg:w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/70 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        >
          <aside className="w-64 max-w-[82vw] h-full" onClick={(e) => e.stopPropagation()}>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-white/10 bg-[#060B18]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden h-10 w-10 rounded-lg border border-white/12 flex items-center justify-center text-slate-200 hover:bg-white/10 shrink-0 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-400 truncate">
                {roleLabel} <span aria-hidden="true">/</span> {pageTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageSelector compact />
            <button
              type="button"
              onClick={() => navigate('notifications')}
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative h-9 w-9 rounded-lg border border-white/12 bg-[#0B1224] flex items-center justify-center text-slate-200 hover:border-white/25 transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-600 px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl w-full mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {pageTitle}
              </h1>
              {subtitle && <p className="text-sm text-slate-400 mt-1 max-w-2xl">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
          </div>

          {children}
        </main>
      </div>
    </div>
  );
};
