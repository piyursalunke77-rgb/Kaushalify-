import React, { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { MAX_ADMIN_ACCOUNTS, useAppStore } from '../store/useAppStore';
import { formatRelativeDate, cn } from '../lib/utils';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Dialog } from '../components/ui/dialog';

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

export const AdminDashboard: React.FC = () => {
  const { state, toggleUserStatus, deleteJob, resetDemoData, navigate } = useAppStore();
  const [tab, setTab] = useState<'overview' | 'logins' | 'users' | 'jobs' | 'audit'>('overview');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const companiesCount = new Set(state.recruiters.map((r) => r.companyName)).size;
  const shortlistedCount = state.applications.filter(
    (a) => a.status === 'shortlisted' || a.status === 'interview'
  ).length;
  const revealCount = state.applications.filter((a) => a.identityRevealed).length;
  const adminUsers = state.registeredUsers.filter((u) => u.role === 'admin');
  const studentLoginEvents = state.loginEvents.filter((e) => e.role === 'student');
  const recruiterLoginEvents = state.loginEvents.filter((e) => e.role === 'recruiter');

  const handleConfirmReset = () => {
    setConfirmResetOpen(false);
    resetDemoData();
  };

  return (
    <DashboardShell
      pageTitle="Administrator Console"
      subtitle={`Platform governance · ${adminUsers.length}/${MAX_ADMIN_ACCOUNTS} admin accounts used · Only administrators can reset platform data.`}
      actions={
        <>
          <Button variant="secondary" onClick={() => navigate('analytics-reports')}>
            Analytics &amp; Reports
          </Button>
          <Button variant="destructive" onClick={() => setConfirmResetOpen(true)}>
            <RotateCcw className="h-4 w-4" />
            Reset Data
          </Button>
        </>
      }
    >
      {/* KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-8">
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
          <p className="text-xs text-slate-400">Companies</p>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {companiesCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-400">Job Postings</p>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {state.jobs.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-400">Shortlisted</p>
          <p className="font-mono text-2xl font-semibold text-violet-300 tabular-nums mt-1">
            {shortlistedCount}
          </p>
        </Card>
      </div>

      {/* Segmented tabs */}
      <div className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-[#0B1224] border border-white/10 mb-6">
        {(
          [
            ['overview', 'Activity & Logins'],
            ['logins', 'Login History'],
            ['users', 'User Management'],
            ['jobs', 'Job Management'],
            ['audit', 'Audit Logs'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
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
              <CardTitle>Students Login List ({state.students.length})</CardTitle>
              <CardDescription>Horizontal overview of each student login date and account details.</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {state.students.length === 0 ? (
                <p className="text-sm text-slate-400">No students have registered or logged in yet.</p>
              ) : (
                <div className="divide-y divide-white/8 min-w-[760px]">
                  {state.students.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-4 py-2.5 text-xs whitespace-nowrap"
                    >
                      <span className="font-mono text-cyan-300 tabular-nums w-40 shrink-0">
                        {formatLoginDate(s.lastLoginAt || s.joinedAt)}
                      </span>
                      <span className="font-medium text-white w-36 truncate shrink-0">{s.fullName}</span>
                      <span className="font-mono text-slate-400 w-24 shrink-0">{s.anonymousId}</span>
                      <span className="text-slate-300 flex-1 truncate">{s.email}</span>
                      <span className="text-slate-400 w-44 truncate shrink-0">
                        {s.degree || '—'} · {s.branch || '—'}
                      </span>
                      <span className="font-mono text-slate-300 tabular-nums w-20 text-right shrink-0">
                        {s.loginCount ?? 1} login{(s.loginCount ?? 1) === 1 ? '' : 's'}
                      </span>
                      <span
                        className={`w-16 text-right capitalize shrink-0 ${
                          s.accountStatus === 'active' ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {s.accountStatus}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recruiter Logins — Horizontal Single-Line Rows */}
          <Card>
            <CardHeader>
              <CardTitle>Recruiters Login List ({state.recruiters.length})</CardTitle>
              <CardDescription>Horizontal overview of each recruiter login date, company, and designation.</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {state.recruiters.length === 0 ? (
                <p className="text-sm text-slate-400">No recruiters have registered or logged in yet.</p>
              ) : (
                <div className="divide-y divide-white/8 min-w-[760px]">
                  {state.recruiters.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-4 py-2.5 text-xs whitespace-nowrap"
                    >
                      <span className="font-mono text-cyan-300 tabular-nums w-40 shrink-0">
                        {formatLoginDate(r.lastLoginAt || r.joinedAt)}
                      </span>
                      <span className="font-medium text-white w-36 truncate shrink-0">{r.fullName}</span>
                      <span className="text-violet-300 w-40 truncate shrink-0">{r.companyName}</span>
                      <span className="text-slate-300 flex-1 truncate">{r.email}</span>
                      <span className="text-slate-400 w-40 truncate shrink-0">{r.designation}</span>
                      <span className="font-mono text-slate-300 tabular-nums w-20 text-right shrink-0">
                        {r.loginCount ?? 1} login{(r.loginCount ?? 1) === 1 ? '' : 's'}
                      </span>
                      <span
                        className={`w-16 text-right capitalize shrink-0 ${
                          r.accountStatus === 'active' ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {r.accountStatus}
                      </span>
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
                <CardDescription>{revealCount} authorized identity reveals recorded so far.</CardDescription>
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
                <CardTitle>Administrator Accounts ({adminUsers.length}/{MAX_ADMIN_ACCOUNTS})</CardTitle>
                <CardDescription>Maximum 5 administrator logins permitted on this platform.</CardDescription>
              </CardHeader>
              <CardContent className="divide-y divide-white/8">
                {adminUsers.map((adm) => (
                  <div key={adm.id} className="py-2.5 flex items-center justify-between gap-3 text-xs whitespace-nowrap">
                    <span className="font-medium text-white truncate">{adm.name}</span>
                    <span className="text-slate-400 truncate flex-1">{adm.email}</span>
                    <span className="font-mono text-cyan-300 tabular-nums shrink-0">
                      {formatLoginDate(adm.lastLoginAt || adm.joinedAt)}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {tab === 'logins' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Student Login Events ({studentLoginEvents.length})</CardTitle>
              <CardDescription>Chronological horizontal log of student sign-ins and registrations.</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {studentLoginEvents.length === 0 ? (
                <p className="text-sm text-slate-400">No student login events recorded yet.</p>
              ) : (
                <div className="divide-y divide-white/8 min-w-[720px]">
                  {studentLoginEvents.map((ev) => (
                    <div key={ev.id} className="flex items-center gap-4 py-2.5 text-xs whitespace-nowrap">
                      <span className="font-mono text-cyan-300 tabular-nums w-40 shrink-0">
                        {formatLoginDate(ev.timestamp)}
                      </span>
                      <span className="font-medium text-white w-36 truncate shrink-0">{ev.name}</span>
                      <span className="text-slate-300 w-48 truncate shrink-0">{ev.email}</span>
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
              <CardDescription>Chronological horizontal log of recruiter sign-ins and registrations.</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {recruiterLoginEvents.length === 0 ? (
                <p className="text-sm text-slate-400">No recruiter login events recorded yet.</p>
              ) : (
                <div className="divide-y divide-white/8 min-w-[720px]">
                  {recruiterLoginEvents.map((ev) => (
                    <div key={ev.id} className="flex items-center gap-4 py-2.5 text-xs whitespace-nowrap">
                      <span className="font-mono text-cyan-300 tabular-nums w-40 shrink-0">
                        {formatLoginDate(ev.timestamp)}
                      </span>
                      <span className="font-medium text-white w-36 truncate shrink-0">{ev.name}</span>
                      <span className="text-slate-300 w-48 truncate shrink-0">{ev.email}</span>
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
            </CardHeader>
            <CardContent>
              {state.students.length === 0 ? (
                <p className="text-sm text-slate-400">No students registered yet.</p>
              ) : (
                <table className="w-full text-sm text-left min-w-[720px]">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-slate-400 whitespace-nowrap">
                      <th className="py-2.5 pr-4 font-medium">Name / ID</th>
                      <th className="py-2.5 pr-4 font-medium">College (Admin View)</th>
                      <th className="py-2.5 pr-4 font-medium">Last Login</th>
                      <th className="py-2.5 pr-4 font-medium">Skills</th>
                      <th className="py-2.5 pr-4 font-medium">Status</th>
                      <th className="py-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {state.students.map((s) => (
                      <tr key={s.id} className="whitespace-nowrap">
                        <td className="py-3 pr-4">
                          <span className="font-medium text-white">{s.fullName}</span>
                          <span className="font-mono text-xs text-slate-400 ml-2">{s.anonymousId} · {s.email}</span>
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-300">{s.college || '—'}</td>
                        <td className="py-3 pr-4 font-mono text-xs text-cyan-300 tabular-nums">
                          {formatLoginDate(s.lastLoginAt || s.joinedAt)}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate-300 tabular-nums">
                          {s.technicalSkills.filter((sk) => sk.status === 'verified').length}/{s.technicalSkills.length} verified
                        </td>
                        <td className="py-3 pr-4 text-xs capitalize">
                          <span className={s.accountStatus === 'active' ? 'text-emerald-300' : 'text-rose-300'}>
                            {s.accountStatus}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => toggleUserStatus('student', s.id)}
                          >
                            {s.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                          </Button>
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
            </CardHeader>
            <CardContent>
              {state.recruiters.length === 0 ? (
                <p className="text-sm text-slate-400">No recruiters registered yet.</p>
              ) : (
                <table className="w-full text-sm text-left min-w-[720px]">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-slate-400 whitespace-nowrap">
                      <th className="py-2.5 pr-4 font-medium">Recruiter</th>
                      <th className="py-2.5 pr-4 font-medium">Company &amp; Role</th>
                      <th className="py-2.5 pr-4 font-medium">Last Login</th>
                      <th className="py-2.5 pr-4 font-medium">Status</th>
                      <th className="py-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {state.recruiters.map((r) => (
                      <tr key={r.id} className="whitespace-nowrap">
                        <td className="py-3 pr-4">
                          <span className="font-medium text-white">{r.fullName}</span>
                          <span className="text-xs text-slate-400 ml-2">{r.email}</span>
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-300">
                          {r.companyName} · {r.designation}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-cyan-300 tabular-nums">
                          {formatLoginDate(r.lastLoginAt || r.joinedAt)}
                        </td>
                        <td className="py-3 pr-4 text-xs capitalize">
                          <span className={r.accountStatus === 'active' ? 'text-emerald-300' : 'text-rose-300'}>
                            {r.accountStatus}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => toggleUserStatus('recruiter', r.id)}
                          >
                            {r.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                          </Button>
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
              <CardTitle>Administrator Accounts ({adminUsers.length}/{MAX_ADMIN_ACCOUNTS})</CardTitle>
              <CardDescription>Hard limit of {MAX_ADMIN_ACCOUNTS} administrators enforced on registration.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-white/8 min-w-[600px]">
                {adminUsers.map((adm) => (
                  <div key={adm.id} className="flex items-center justify-between gap-4 py-2.5 text-xs whitespace-nowrap">
                    <span className="font-medium text-white w-40 truncate">{adm.name}</span>
                    <span className="text-slate-300 flex-1 truncate">{adm.email}</span>
                    <span className="font-mono text-cyan-300 tabular-nums w-40 shrink-0">
                      {formatLoginDate(adm.lastLoginAt || adm.joinedAt)}
                    </span>
                    <span className="font-mono text-slate-400 tabular-nums w-20 text-right shrink-0">
                      {adm.loginCount ?? 1} login{(adm.loginCount ?? 1) === 1 ? '' : 's'}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'jobs' && (
        <Card className="overflow-x-auto">
          <CardHeader>
            <CardTitle>All Opportunities ({state.jobs.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {state.jobs.length === 0 ? (
              <p className="text-sm text-slate-400">No opportunities posted yet.</p>
            ) : (
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Title</th>
                    <th className="py-2.5 pr-4 font-medium">Company</th>
                    <th className="py-2.5 pr-4 font-medium">Type</th>
                    <th className="py-2.5 pr-4 font-medium">Applicants</th>
                    <th className="py-2.5 text-right font-medium">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {state.jobs.map((j) => (
                    <tr key={j.id}>
                      <td className="py-3 pr-4 font-medium text-white">{j.title}</td>
                      <td className="py-3 pr-4 text-xs text-slate-300">{j.companyName}</td>
                      <td className="py-3 pr-4 text-xs text-slate-400">{j.jobType}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-cyan-300 tabular-nums">
                        {state.applications.filter((a) => a.jobId === j.id).length}
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${j.title}`}
                          className="hover:text-rose-300"
                          onClick={() => deleteJob(j.id)}
                        >
                          <Trash2 className="h-4 w-4" />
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
            <CardTitle>Compliance Audit Logs ({state.auditLogs.length})</CardTitle>
            <CardDescription>Audit trail capturing reveals, shortlists, job changes, and assessments.</CardDescription>
          </CardHeader>
          <CardContent>
            {state.auditLogs.length === 0 ? (
              <p className="text-sm text-slate-400">No audit logs recorded yet.</p>
            ) : (
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Event</th>
                    <th className="py-2.5 pr-4 font-medium">Actor</th>
                    <th className="py-2.5 pr-4 font-medium">Target</th>
                    <th className="py-2.5 pr-4 font-medium">Details</th>
                    <th className="py-2.5 text-right font-medium">Timestamp</th>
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

      <Dialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Confirm Platform Data Reset"
        description="This admin-only action clears all locally stored student, recruiter, admin, job, application, and log records."
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Are you sure you want to permanently clear all local data in this browser and return to the landing page?
          </p>
          <div className="flex justify-end gap-2.5">
            <Button variant="ghost" onClick={() => setConfirmResetOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmReset}>
              <RotateCcw className="h-4 w-4" />
              Confirm Reset
            </Button>
          </div>
        </div>
      </Dialog>
    </DashboardShell>
  );
};
