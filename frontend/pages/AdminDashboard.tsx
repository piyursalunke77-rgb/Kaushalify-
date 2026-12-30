import React, { useMemo, useState } from 'react';
import {
  Clock,
  Crown,
  Download,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import { MAX_ADMIN_ACCOUNTS, useAppStore } from '../store/useAppStore';
import { ResetScope } from '../../src/types';
import { formatRelativeDate, cn } from '../lib/utils';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input, Label, Select } from '../components/ui/input';
import { Dialog } from '../components/ui/dialog';

type TimeSlot = '12h' | '24h' | '48h' | '7d' | 'all';

const TIME_SLOTS: Array<{ id: TimeSlot; label: string; hours: number }> = [
  { id: '12h', label: '12 hr', hours: 12 },
  { id: '24h', label: '24 hr', hours: 24 },
  { id: '48h', label: '48 hr', hours: 48 },
  { id: '7d', label: '7 days', hours: 168 },
  { id: 'all', label: 'All', hours: 0 },
];

const RETENTION_OPTIONS = [
  { value: 6, label: '6 hours' },
  { value: 12, label: '12 hours' },
  { value: 24, label: '24 hours (Default)' },
  { value: 48, label: '48 hours' },
  { value: 168, label: '7 days' },
  { value: 720, label: '30 days' },
  { value: 0, label: 'Keep Forever (No auto-expiry)' },
];

const SESSION_OPTIONS = [
  { value: 12, label: '12 hours' },
  { value: 24, label: '24 hours (Default)' },
  { value: 48, label: '48 hours' },
  { value: 168, label: '7 days' },
];

function formatLoginDate(iso?: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRemainingWindow(iso: string | undefined, retentionHours: number): string {
  if (!iso) return '—';
  if (retentionHours === 0) return 'No expiry';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '—';
  const remainingMs = ts + retentionHours * 3600 * 1000 - Date.now();
  if (remainingMs <= 0) return 'Expired';
  const totalMins = Math.floor(remainingMs / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs >= 48) return `${Math.floor(hrs / 24)}d ${hrs % 24}h left`;
  return `${hrs}h ${mins}m left`;
}

function withinTimeSlot(iso: string | undefined, slot: TimeSlot): boolean {
  if (slot === 'all') return true;
  if (!iso) return false;
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return false;
  const match = TIME_SLOTS.find((t) => t.id === slot);
  if (!match || match.hours === 0) return true;
  return Date.now() - ts <= match.hours * 3600 * 1000;
}

function csvCell(val: unknown): string {
  const s = String(val ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

export const AdminDashboard: React.FC = () => {
  const {
    state,
    isSyncing,
    refreshState,
    toggleUserStatus,
    deleteUser,
    deleteJob,
    updatePlatformSettings,
    pruneExpiredData,
    resetDemoData,
    navigate,
  } = useAppStore();

  const isOwner = state.currentUser?.role === 'owner';
  const [tab, setTab] = useState<'overview' | 'logins' | 'users' | 'jobs' | 'controls' | 'audit'>('overview');
  const [timeSlot, setTimeSlot] = useState<TimeSlot>('24h');
  const [query, setQuery] = useState('');
  const [retentionDraft, setRetentionDraft] = useState<number>(state.settings.retentionHours);
  const [sessionDraft, setSessionDraft] = useState<number>(state.settings.sessionTtlHours);
  const [pendingReset, setPendingReset] = useState<{ scope: ResetScope; label: string } | null>(null);
  const [pendingDeleteUser, setPendingDeleteUser] = useState<{
    role: 'student' | 'recruiter' | 'admin';
    id: string;
    label: string;
  } | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const adminUsers = useMemo(
    () => state.registeredUsers.filter((u) => u.role === 'admin'),
    [state.registeredUsers]
  );
  const ownerUser = useMemo(
    () => state.registeredUsers.find((u) => u.role === 'owner'),
    [state.registeredUsers]
  );

  const filteredStudents = useMemo(
    () =>
      state.students.filter((s) => {
        if (!withinTimeSlot(s.lastLoginAt || s.joinedAt, timeSlot)) return false;
        if (!normalizedQuery) return true;
        return (
          s.fullName.toLowerCase().includes(normalizedQuery) ||
          s.email.toLowerCase().includes(normalizedQuery) ||
          s.anonymousId.toLowerCase().includes(normalizedQuery) ||
          (s.college || '').toLowerCase().includes(normalizedQuery)
        );
      }),
    [state.students, timeSlot, normalizedQuery]
  );

  const filteredRecruiters = useMemo(
    () =>
      state.recruiters.filter((r) => {
        if (!withinTimeSlot(r.lastLoginAt || r.joinedAt, timeSlot)) return false;
        if (!normalizedQuery) return true;
        return (
          r.fullName.toLowerCase().includes(normalizedQuery) ||
          r.email.toLowerCase().includes(normalizedQuery) ||
          r.companyName.toLowerCase().includes(normalizedQuery) ||
          r.designation.toLowerCase().includes(normalizedQuery)
        );
      }),
    [state.recruiters, timeSlot, normalizedQuery]
  );

  const filteredAdmins = useMemo(
    () =>
      adminUsers.filter((a) => {
        if (!withinTimeSlot(a.lastLoginAt || a.joinedAt, timeSlot)) return false;
        if (!normalizedQuery) return true;
        return (
          a.name.toLowerCase().includes(normalizedQuery) ||
          a.email.toLowerCase().includes(normalizedQuery)
        );
      }),
    [adminUsers, timeSlot, normalizedQuery]
  );

  const filteredLoginEvents = useMemo(
    () =>
      state.loginEvents.filter((ev) => {
        if (!withinTimeSlot(ev.timestamp, timeSlot)) return false;
        if (!normalizedQuery) return true;
        return (
          ev.name.toLowerCase().includes(normalizedQuery) ||
          ev.email.toLowerCase().includes(normalizedQuery) ||
          ev.detail.toLowerCase().includes(normalizedQuery)
        );
      }),
    [state.loginEvents, timeSlot, normalizedQuery]
  );

  const studentLoginEvents = filteredLoginEvents.filter((e) => e.role === 'student');
  const recruiterLoginEvents = filteredLoginEvents.filter((e) => e.role === 'recruiter');
  const adminLoginEvents = filteredLoginEvents.filter((e) => e.role === 'admin' || e.role === 'owner');

  const companiesCount = new Set(state.recruiters.map((r) => r.companyName)).size;
  const shortlistedCount = state.applications.filter(
    (a) => a.status === 'shortlisted' || a.status === 'interview'
  ).length;
  const revealCount = state.applications.filter((a) => a.identityRevealed).length;

  const handleExportCsv = () => {
    const header = ['Role', 'Timestamp', 'Name', 'Email', 'Detail', 'RemainingWindow'];
    const rows = filteredLoginEvents.map((ev) => [
      csvCell(ev.role),
      csvCell(formatLoginDate(ev.timestamp)),
      csvCell(ev.name),
      csvCell(ev.email),
      csvCell(ev.detail),
      csvCell(formatRemainingWindow(ev.timestamp, state.settings.retentionHours)),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kaushlify-logins-${timeSlot}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveSettings = async () => {
    await updatePlatformSettings({
      retentionHours: retentionDraft,
      sessionTtlHours: sessionDraft,
    });
  };

  const handleConfirmReset = async () => {
    if (!pendingReset) return;
    const scope = pendingReset.scope;
    setPendingReset(null);
    await resetDemoData(scope);
  };

  const handleConfirmDeleteUser = async () => {
    if (!pendingDeleteUser) return;
    const { role, id } = pendingDeleteUser;
    setPendingDeleteUser(null);
    await deleteUser(role, id);
  };

  const retentionLabel =
    state.settings.retentionHours === 0
      ? 'Keep Forever'
      : `${state.settings.retentionHours} hr`;

  return (
    <DashboardShell
      pageTitle={isOwner ? 'Owner Master Console' : 'Administrator Console'}
      subtitle={`${
        isOwner
          ? 'Single Owner master access · Remove/control Students, Recruiters, Admins & manage retention.'
          : 'Live shared server data · Synced across all devices.'
      } Retention: ${retentionLabel} · Session: ${state.settings.sessionTtlHours} hr · Admin slots: ${adminUsers.length}/${MAX_ADMIN_ACCOUNTS}.`}
      actions={
        <>
          <Button variant="secondary" onClick={() => void refreshState()} disabled={isSyncing}>
            <RefreshCw className={cn('h-4 w-4', isSyncing && 'animate-spin')} />
            {isSyncing ? 'Syncing...' : 'Refresh'}
          </Button>
          <Button variant="secondary" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="secondary" onClick={() => navigate('analytics-reports')}>
            Analytics
          </Button>
          <Button
            variant="destructive"
            onClick={() => setPendingReset({ scope: 'all', label: 'Full Platform Reset' })}
          >
            <RotateCcw className="h-4 w-4" />
            Reset Data
          </Button>
        </>
      }
    >
      {/* KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
        <Card className="p-4">
          <p className="text-xs text-slate-400">Students</p>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {state.students.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-400">Recruiters</p>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {state.recruiters.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-400">Admin Slots</p>
          <p className="font-mono text-2xl font-semibold text-cyan-300 tabular-nums mt-1">
            {adminUsers.length}/{MAX_ADMIN_ACCOUNTS}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-400">Data Window</p>
          <p className="font-mono text-xl font-semibold text-emerald-300 tabular-nums mt-1">
            {retentionLabel}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-400">Companies</p>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {companiesCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-400">Shortlisted</p>
          <p className="font-mono text-2xl font-semibold text-violet-300 tabular-nums mt-1">
            {shortlistedCount}
          </p>
        </Card>
      </div>

      {/* Time slot filter + Search bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B1224] border border-white/10">
          <Clock className="h-3.5 w-3.5 text-cyan-300 ml-2 mr-1 shrink-0" />
          {TIME_SLOTS.map((slot) => (
            <button
              key={slot.id}
              type="button"
              onClick={() => setTimeSlot(slot.id)}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap',
                timeSlot === slot.id
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35'
                  : 'text-slate-300 hover:text-white border border-transparent'
              )}
            >
              {slot.label}
            </button>
          ))}
        </div>

        <div className="relative md:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search name, ANS ID, email, device..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>
      </div>

      {/* Segmented tabs */}
      <div className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-[#0B1224] border border-white/10 mb-6">
        {(
          [
            ['overview', 'Activity & Logins'],
            ['logins', 'Login History'],
            ['users', 'User Management'],
            ['controls', 'Retention & Controls'],
            ['jobs', 'Job Management'],
            ['audit', 'Audit Logs'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              if (id === 'controls') {
                setRetentionDraft(state.settings.retentionHours);
                setSessionDraft(state.settings.sessionTtlHours);
              }
            }}
            className={cn(
              'px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap',
              tab === id ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          {/* Student Logins — Horizontal Single-Line Rows */}
          <Card>
            <CardHeader>
              <CardTitle>
                Students Login List ({filteredStudents.length}/{state.students.length})
              </CardTitle>
              <CardDescription>
                Showing logins within the last <strong>{TIME_SLOTS.find((t) => t.id === timeSlot)?.label}</strong> slot.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {filteredStudents.length === 0 ? (
                <p className="text-sm text-slate-400">No students match this time slot or search.</p>
              ) : (
                <div className="divide-y divide-white/8 min-w-[900px]">
                  {filteredStudents.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs whitespace-nowrap"
                    >
                      <span className="font-mono text-cyan-300 tabular-nums w-36 shrink-0">
                        {formatLoginDate(s.lastLoginAt || s.joinedAt)}
                      </span>
                      <span className="font-mono text-emerald-300 tabular-nums w-24 shrink-0">
                        {formatRemainingWindow(s.lastLoginAt || s.joinedAt, state.settings.retentionHours)}
                      </span>
                      <span className="font-medium text-white w-32 truncate shrink-0">{s.fullName}</span>
                      <span className="font-mono text-slate-400 w-20 shrink-0">{s.anonymousId}</span>
                      <span className="text-slate-300 flex-1 truncate">{s.email}</span>
                      <span className="font-mono text-slate-300 tabular-nums w-16 text-right shrink-0">
                        {s.loginCount ?? 1}x
                      </span>
                      <span
                        className={`w-16 text-right capitalize shrink-0 ${
                          s.accountStatus === 'active' ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {s.accountStatus}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-[11px]"
                          onClick={() => void toggleUserStatus('student', s.id)}
                          title={s.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                        >
                          {s.accountStatus === 'active' ? (
                            <UserX className="h-3.5 w-3.5 text-amber-300" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5 text-emerald-300" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-[11px]"
                          onClick={() =>
                            setPendingDeleteUser({
                              role: 'student',
                              id: s.id,
                              label: `${s.fullName} (${s.anonymousId})`,
                            })
                          }
                          title="Remove student"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recruiter Logins — Horizontal Single-Line Rows */}
          <Card>
            <CardHeader>
              <CardTitle>
                Recruiters Login List ({filteredRecruiters.length}/{state.recruiters.length})
              </CardTitle>
              <CardDescription>
                Showing logins within the last <strong>{TIME_SLOTS.find((t) => t.id === timeSlot)?.label}</strong> slot.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {filteredRecruiters.length === 0 ? (
                <p className="text-sm text-slate-400">No recruiters match this time slot or search.</p>
              ) : (
                <div className="divide-y divide-white/8 min-w-[900px]">
                  {filteredRecruiters.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs whitespace-nowrap"
                    >
                      <span className="font-mono text-cyan-300 tabular-nums w-36 shrink-0">
                        {formatLoginDate(r.lastLoginAt || r.joinedAt)}
                      </span>
                      <span className="font-mono text-emerald-300 tabular-nums w-24 shrink-0">
                        {formatRemainingWindow(r.lastLoginAt || r.joinedAt, state.settings.retentionHours)}
                      </span>
                      <span className="font-medium text-white w-32 truncate shrink-0">{r.fullName}</span>
                      <span className="text-violet-300 w-36 truncate shrink-0">{r.companyName}</span>
                      <span className="text-slate-300 flex-1 truncate">{r.email}</span>
                      <span className="font-mono text-slate-300 tabular-nums w-16 text-right shrink-0">
                        {r.loginCount ?? 1}x
                      </span>
                      <span
                        className={`w-16 text-right capitalize shrink-0 ${
                          r.accountStatus === 'active' ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {r.accountStatus}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-[11px]"
                          onClick={() => void toggleUserStatus('recruiter', r.id)}
                          title={r.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                        >
                          {r.accountStatus === 'active' ? (
                            <UserX className="h-3.5 w-3.5 text-amber-300" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5 text-emerald-300" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-[11px]"
                          onClick={() =>
                            setPendingDeleteUser({
                              role: 'recruiter',
                              id: r.id,
                              label: `${r.fullName} (${r.companyName})`,
                            })
                          }
                          title="Remove recruiter"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Platform Activity</CardTitle>
                <CardDescription>{revealCount} authorized identity reveals recorded.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {state.auditLogs.length === 0 ? (
                  <p className="text-sm text-slate-400">No platform actions recorded yet.</p>
                ) : (
                  state.auditLogs.slice(0, 8).map((log) => (
                    <div key={log.id} className="pb-3 border-b border-white/8 last:border-0">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-cyan-300">{log.action.replace(/_/g, ' ')}</span>
                        <span className="text-slate-500">{formatRelativeDate(log.timestamp)}</span>
                      </div>
                      <p className="text-sm text-white mt-1">
                        {log.actorName} → <span className="font-mono text-slate-300">{log.targetLabel}</span>
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">{log.details}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  Administrator Accounts ({adminUsers.length}/{MAX_ADMIN_ACCOUNTS})
                </CardTitle>
                <CardDescription>
                  {isOwner
                    ? 'As Owner, you can suspend or permanently remove any Admin account.'
                    : 'Maximum 5 administrator logins permitted on this platform.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="divide-y divide-white/8">
                {ownerUser && (
                  <div className="py-2.5 flex items-center justify-between gap-3 text-xs whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 font-medium text-cyan-300 truncate">
                      <Crown className="h-3.5 w-3.5" />
                      {ownerUser.name}
                    </span>
                    <span className="text-slate-400 truncate flex-1">{ownerUser.email}</span>
                    <span className="font-mono text-cyan-300 shrink-0">Owner</span>
                  </div>
                )}
                {filteredAdmins.length === 0 ? (
                  <p className="py-3 text-xs text-slate-400">No admin logins match this time slot.</p>
                ) : (
                  filteredAdmins.map((adm) => (
                    <div key={adm.id} className="py-2.5 flex items-center justify-between gap-2 text-xs whitespace-nowrap">
                      <span className="font-medium text-white truncate max-w-[110px]">{adm.name}</span>
                      <span className="text-slate-400 truncate flex-1">{adm.email}</span>
                      <span
                        className={`capitalize shrink-0 ${
                          adm.accountStatus === 'suspended' ? 'text-rose-300' : 'text-emerald-300'
                        }`}
                      >
                        {adm.accountStatus || 'active'}
                      </span>
                      <span className="font-mono text-cyan-300 tabular-nums shrink-0">
                        {formatRemainingWindow(adm.lastLoginAt || adm.joinedAt, state.settings.retentionHours)}
                      </span>
                      {isOwner && (
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-1.5"
                            onClick={() => void toggleUserStatus('admin', adm.id)}
                            title={adm.accountStatus === 'suspended' ? 'Activate admin' : 'Suspend admin'}
                          >
                            {adm.accountStatus === 'suspended' ? (
                              <UserCheck className="h-3.5 w-3.5 text-emerald-300" />
                            ) : (
                              <UserX className="h-3.5 w-3.5 text-amber-300" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-1.5"
                            onClick={() =>
                              setPendingDeleteUser({
                                role: 'admin',
                                id: adm.id,
                                label: `${adm.name} (${adm.email})`,
                              })
                            }
                            title="Remove admin"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {tab === 'logins' && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPendingReset({ scope: 'logins', label: 'Clear Login History' })}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Login History
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Student Login Events ({studentLoginEvents.length})</CardTitle>
              <CardDescription>Filtered to {TIME_SLOTS.find((t) => t.id === timeSlot)?.label} slot.</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {studentLoginEvents.length === 0 ? (
                <p className="text-sm text-slate-400">No student login events in this window.</p>
              ) : (
                <div className="divide-y divide-white/8 min-w-[820px]">
                  {studentLoginEvents.map((ev) => (
                    <div key={ev.id} className="flex items-center gap-4 py-2.5 text-xs whitespace-nowrap">
                      <span className="font-mono text-cyan-300 tabular-nums w-36 shrink-0">
                        {formatLoginDate(ev.timestamp)}
                      </span>
                      <span className="font-mono text-emerald-300 tabular-nums w-24 shrink-0">
                        {formatRemainingWindow(ev.timestamp, state.settings.retentionHours)}
                      </span>
                      <span className="font-medium text-white w-32 truncate shrink-0">{ev.name}</span>
                      <span className="text-slate-300 w-44 truncate shrink-0">{ev.email}</span>
                      <span className="text-slate-400 flex-1 truncate">{ev.detail}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recruiter Login Events ({recruiterLoginEvents.length})</CardTitle>
              <CardDescription>Filtered to {TIME_SLOTS.find((t) => t.id === timeSlot)?.label} slot.</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {recruiterLoginEvents.length === 0 ? (
                <p className="text-sm text-slate-400">No recruiter login events in this window.</p>
              ) : (
                <div className="divide-y divide-white/8 min-w-[820px]">
                  {recruiterLoginEvents.map((ev) => (
                    <div key={ev.id} className="flex items-center gap-4 py-2.5 text-xs whitespace-nowrap">
                      <span className="font-mono text-cyan-300 tabular-nums w-36 shrink-0">
                        {formatLoginDate(ev.timestamp)}
                      </span>
                      <span className="font-mono text-emerald-300 tabular-nums w-24 shrink-0">
                        {formatRemainingWindow(ev.timestamp, state.settings.retentionHours)}
                      </span>
                      <span className="font-medium text-white w-32 truncate shrink-0">{ev.name}</span>
                      <span className="text-slate-300 w-44 truncate shrink-0">{ev.email}</span>
                      <span className="text-slate-400 flex-1 truncate">{ev.detail}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Admin &amp; Owner Login Events ({adminLoginEvents.length})</CardTitle>
              <CardDescription>Filtered to {TIME_SLOTS.find((t) => t.id === timeSlot)?.label} slot.</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {adminLoginEvents.length === 0 ? (
                <p className="text-sm text-slate-400">No admin login events in this window.</p>
              ) : (
                <div className="divide-y divide-white/8 min-w-[820px]">
                  {adminLoginEvents.map((ev) => (
                    <div key={ev.id} className="flex items-center gap-4 py-2.5 text-xs whitespace-nowrap">
                      <span className="font-mono text-cyan-300 tabular-nums w-36 shrink-0">
                        {formatLoginDate(ev.timestamp)}
                      </span>
                      <span className="font-mono text-emerald-300 tabular-nums w-24 shrink-0">
                        {formatRemainingWindow(ev.timestamp, state.settings.retentionHours)}
                      </span>
                      <span className="font-medium text-white w-32 truncate shrink-0">{ev.name}</span>
                      <span className="text-slate-300 w-44 truncate shrink-0">{ev.email}</span>
                      <span className="text-slate-400 flex-1 truncate">{ev.detail}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-6">
          <Card className="overflow-x-auto">
            <CardHeader>
              <CardTitle>Registered Students ({state.students.length})</CardTitle>
              <CardDescription>Suspend, reactivate, or permanently remove student accounts.</CardDescription>
            </CardHeader>
            <CardContent>
              {state.students.length === 0 ? (
                <p className="text-sm text-slate-400">No students registered yet.</p>
              ) : (
                <table className="w-full text-sm text-left min-w-[740px]">
                  <thead className="border-b border-white/10 text-xs text-slate-400">
                    <tr>
                      <th className="py-2.5 pr-4">Candidate</th>
                      <th className="py-2.5 pr-4">Last Login</th>
                      <th className="py-2.5 pr-4">College</th>
                      <th className="py-2.5 pr-4 text-right">Status</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {state.students.map((s) => (
                      <tr key={s.id}>
                        <td className="py-3 pr-4">
                          <span className="font-medium text-white">{s.fullName}</span>
                          <span className="font-mono text-xs text-slate-400 ml-2">
                            {s.anonymousId} · {s.email}
                          </span>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-cyan-300 whitespace-nowrap tabular-nums">
                          {formatLoginDate(s.lastLoginAt || s.joinedAt)}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-300">{s.college || '—'}</td>
                        <td className="py-3 pr-4 text-right text-xs capitalize">
                          <span className={s.accountStatus === 'active' ? 'text-emerald-300' : 'text-rose-300'}>
                            {s.accountStatus}
                          </span>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => void toggleUserStatus('student', s.id)}
                            >
                              {s.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() =>
                                setPendingDeleteUser({
                                  role: 'student',
                                  id: s.id,
                                  label: `${s.fullName} (${s.anonymousId})`,
                                })
                              }
                            >
                              Remove
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>

          <Card className="overflow-x-auto">
            <CardHeader>
              <CardTitle>Registered Recruiters ({state.recruiters.length})</CardTitle>
              <CardDescription>Suspend, reactivate, or permanently remove recruiter accounts and their jobs.</CardDescription>
            </CardHeader>
            <CardContent>
              {state.recruiters.length === 0 ? (
                <p className="text-sm text-slate-400">No recruiters registered yet.</p>
              ) : (
                <table className="w-full text-sm text-left min-w-[740px]">
                  <thead className="border-b border-white/10 text-xs text-slate-400">
                    <tr>
                      <th className="py-2.5 pr-4">Recruiter</th>
                      <th className="py-2.5 pr-4">Last Login</th>
                      <th className="py-2.5 pr-4">Company</th>
                      <th className="py-2.5 pr-4 text-right">Status</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {state.recruiters.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 pr-4">
                          <span className="font-medium text-white">{r.fullName}</span>
                          <span className="text-xs text-slate-400 ml-2">{r.email}</span>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-cyan-300 whitespace-nowrap tabular-nums">
                          {formatLoginDate(r.lastLoginAt || r.joinedAt)}
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-300">{r.companyName}</td>
                        <td className="py-3 pr-4 text-right text-xs capitalize">
                          <span className={r.accountStatus === 'active' ? 'text-emerald-300' : 'text-rose-300'}>
                            {r.accountStatus}
                          </span>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => void toggleUserStatus('recruiter', r.id)}
                            >
                              {r.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() =>
                                setPendingDeleteUser({
                                  role: 'recruiter',
                                  id: r.id,
                                  label: `${r.fullName} (${r.companyName})`,
                                })
                              }
                            >
                              Remove
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>

          <Card className="overflow-x-auto">
            <CardHeader>
              <CardTitle>Administrators ({adminUsers.length}/{MAX_ADMIN_ACCOUNTS})</CardTitle>
              <CardDescription>
                {isOwner
                  ? 'Owner-only control: suspend or remove any Administrator account (frees up that admin slot).'
                  : 'Read-only for Admins. Only the single Owner account can suspend or remove Admins.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {adminUsers.length === 0 ? (
                <p className="text-sm text-slate-400">No administrator accounts registered yet.</p>
              ) : (
                <table className="w-full text-sm text-left min-w-[680px]">
                  <thead className="border-b border-white/10 text-xs text-slate-400">
                    <tr>
                      <th className="py-2.5 pr-4">Administrator</th>
                      <th className="py-2.5 pr-4">Last Login</th>
                      <th className="py-2.5 pr-4 text-right">Status</th>
                      {isOwner && <th className="py-2.5 text-right">Owner Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {adminUsers.map((adm) => (
                      <tr key={adm.id}>
                        <td className="py-3 pr-4">
                          <span className="font-medium text-white">{adm.name}</span>
                          <span className="text-xs text-slate-400 ml-2">{adm.email}</span>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-cyan-300 whitespace-nowrap tabular-nums">
                          {formatLoginDate(adm.lastLoginAt || adm.joinedAt)}
                        </td>
                        <td className="py-3 pr-4 text-right text-xs capitalize">
                          <span className={adm.accountStatus === 'suspended' ? 'text-rose-300' : 'text-emerald-300'}>
                            {adm.accountStatus || 'active'}
                          </span>
                        </td>
                        {isOwner && (
                          <td className="py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => void toggleUserStatus('admin', adm.id)}
                              >
                                {adm.accountStatus === 'suspended' ? 'Activate' : 'Suspend'}
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() =>
                                  setPendingDeleteUser({
                                    role: 'admin',
                                    id: adm.id,
                                    label: `${adm.name} (${adm.email})`,
                                  })
                                }
                              >
                                Remove
                              </Button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'controls' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Data Retention &amp; Session Time</CardTitle>
              <CardDescription>
                Default retention is <strong>24 hours</strong> after each login event. Sessions stay active for the selected duration.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="retention-select">Login History &amp; Log Retention</Label>
                <Select
                  id="retention-select"
                  value={String(retentionDraft)}
                  onChange={(e) => setRetentionDraft(Number(e.target.value))}
                >
                  {RETENTION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-[#0B1224]">
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="session-select">User Login Session Duration</Label>
                <Select
                  id="session-select"
                  value={String(sessionDraft)}
                  onChange={(e) => setSessionDraft(Number(e.target.value))}
                >
                  {SESSION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-[#0B1224]">
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <Button onClick={() => void handleSaveSettings()}>Save Timing Settings</Button>
                <Button variant="secondary" onClick={() => void pruneExpiredData()}>
                  Run Cleanup Now
                </Button>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed pt-2 border-t border-white/10">
                User accounts stay registered until removed or reset. Automatic expiry applies to login logs, notifications, audit entries, and inactive sessions past your selected time window.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {isOwner && <Crown className="h-4 w-4 text-cyan-300" />}
                {isOwner ? 'Owner Master Reset Controls' : 'Admin Reset Controls'}
              </CardTitle>
              <CardDescription>
                {isOwner
                  ? 'Reset individual groups or wipe the entire platform while keeping your single Owner login intact.'
                  : 'Admins can clear login history or perform a full reset. Role-specific resets require the Owner account.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="secondary"
                className="w-full justify-between"
                onClick={() => setPendingReset({ scope: 'logins', label: 'Clear Login History' })}
              >
                <span>Clear Login History Only</span>
                <Trash2 className="h-4 w-4 text-slate-400" />
              </Button>

              {isOwner && (
                <>
                  <Button
                    variant="secondary"
                    className="w-full justify-between"
                    onClick={() =>
                      setPendingReset({ scope: 'students', label: 'Remove All Students (Reset to ANS000)' })
                    }
                  >
                    <span>Remove All Students (resets ANS000)</span>
                    <Trash2 className="h-4 w-4 text-amber-300" />
                  </Button>
                  <Button
                    variant="secondary"
                    className="w-full justify-between"
                    onClick={() =>
                      setPendingReset({ scope: 'recruiters', label: 'Remove All Recruiters & Their Jobs' })
                    }
                  >
                    <span>Remove All Recruiters &amp; Jobs</span>
                    <Trash2 className="h-4 w-4 text-amber-300" />
                  </Button>
                  <Button
                    variant="secondary"
                    className="w-full justify-between"
                    onClick={() =>
                      setPendingReset({ scope: 'admins', label: 'Remove All Admins (Free All 5 Slots)' })
                    }
                  >
                    <span>Remove All Admins (free 5 slots)</span>
                    <Trash2 className="h-4 w-4 text-amber-300" />
                  </Button>
                  <Button
                    variant="secondary"
                    className="w-full justify-between"
                    onClick={() =>
                      setPendingReset({ scope: 'jobs', label: 'Clear All Jobs & Applications' })
                    }
                  >
                    <span>Clear All Jobs &amp; Applications</span>
                    <Trash2 className="h-4 w-4 text-amber-300" />
                  </Button>
                </>
              )}

              <div className="pt-2 border-t border-white/10">
                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={() => setPendingReset({ scope: 'all', label: 'Full Platform Reset' })}
                >
                  <RotateCcw className="h-4 w-4" />
                  {isOwner ? 'Full Reset (Keep Owner Login)' : 'Reset All Platform Data'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'jobs' && (
        <Card className="overflow-x-auto">
          <CardHeader>
            <CardTitle>All Job Postings ({state.jobs.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {state.jobs.length === 0 ? (
              <p className="text-sm text-slate-400">No job postings published yet.</p>
            ) : (
              <table className="w-full text-sm text-left min-w-[600px]">
                <thead className="border-b border-white/10 text-xs text-slate-400">
                  <tr>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">Company</th>
                    <th className="py-2.5 pr-4">Type</th>
                    <th className="py-2.5 pr-4 text-right">Applicants</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {state.jobs.map((job) => (
                    <tr key={job.id}>
                      <td className="py-3 pr-4 font-medium text-white">{job.title}</td>
                      <td className="py-3 pr-4 text-xs text-slate-300">{job.companyName}</td>
                      <td className="py-3 pr-4 text-xs text-cyan-300">{job.jobType}</td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-white">
                        {state.applications.filter((a) => a.jobId === job.id).length}
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Remove ${job.title}`}
                          onClick={() => void deleteJob(job.id)}
                        >
                          <Trash2 className="h-4 w-4 text-rose-400" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'audit' && (
        <Card className="overflow-x-auto">
          <CardHeader>
            <CardTitle>Platform Audit Logs ({state.auditLogs.length})</CardTitle>
            <CardDescription>Tracks reveals, shortlists, role status changes, removals, and timing updates.</CardDescription>
          </CardHeader>
          <CardContent>
            {state.auditLogs.length === 0 ? (
              <p className="text-sm text-slate-400">No audit entries recorded yet.</p>
            ) : (
              <table className="w-full text-sm text-left min-w-[680px]">
                <thead className="border-b border-white/10 text-xs text-slate-400">
                  <tr>
                    <th className="py-2.5 pr-4">Action</th>
                    <th className="py-2.5 pr-4">Actor</th>
                    <th className="py-2.5 pr-4">Target</th>
                    <th className="py-2.5 pr-4">Details</th>
                    <th className="py-2.5 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {state.auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-3 pr-4 font-mono text-xs text-cyan-300 whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="py-3 pr-4 text-xs text-white whitespace-nowrap">
                        {log.actorName} ({log.actorRole})
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-300 whitespace-nowrap">
                        {log.targetLabel}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-400">{log.details}</td>
                      <td className="py-3 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap tabular-nums">
                        {new Date(log.timestamp).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      )}

      {/* Confirm Reset Dialog */}
      <Dialog
        open={Boolean(pendingReset)}
        onClose={() => setPendingReset(null)}
        title={`Confirm: ${pendingReset?.label || 'Reset'}`}
        description="This action updates the shared server immediately across all phones and accounts."
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Are you sure you want to proceed with <strong>{pendingReset?.label}</strong>?
            {pendingReset?.scope === 'all' && isOwner
              ? ' Your single Owner account will remain active.'
              : ''}
          </p>
          <div className="flex justify-end gap-2.5">
            <Button variant="ghost" onClick={() => setPendingReset(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => void handleConfirmReset()}>
              <RotateCcw className="h-4 w-4" />
              Confirm
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Confirm Delete User Dialog */}
      <Dialog
        open={Boolean(pendingDeleteUser)}
        onClose={() => setPendingDeleteUser(null)}
        title={`Remove ${pendingDeleteUser?.role || 'user'}?`}
        description="This permanently removes the account and signs them out from all devices."
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Are you sure you want to permanently remove <strong>{pendingDeleteUser?.label}</strong>?
          </p>
          <div className="flex justify-end gap-2.5">
            <Button variant="ghost" onClick={() => setPendingDeleteUser(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => void handleConfirmDeleteUser()}>
              <Trash2 className="h-4 w-4" />
              Remove Account
            </Button>
          </div>
        </div>
      </Dialog>
    </DashboardShell>
  );
};
