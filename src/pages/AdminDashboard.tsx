import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { formatRelativeDate } from '../lib/utils';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';

export const AdminDashboard: React.FC = () => {
  const { state, toggleUserStatus, deleteJob, navigate } = useAppStore();
  const [tab, setTab] = useState<'overview' | 'users' | 'jobs' | 'audit'>('overview');

  const companiesCount = new Set(state.recruiters.map((r) => r.companyName)).size;
  const shortlistedCount = state.applications.filter(
    (a) => a.status === 'shortlisted' || a.status === 'interview'
  ).length;
  const revealCount = state.applications.filter((a) => a.identityRevealed).length;

  return (
    <DashboardShell
      pageTitle="Administrator Console"
      subtitle="Platform governance, user management, job oversight, and blind-recruitment compliance audit logs."
      actions={
        <Button variant="secondary" onClick={() => navigate('analytics-reports')}>
          Open Analytics &amp; Reports
        </Button>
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
          <p className="text-xs text-slate-400">Companies</p>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {companiesCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-400">Job Postings</p>
          <p className="font-mono text-2xl font-semibold text-cyan-300 tabular-nums mt-1">
            {state.jobs.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-400">Applications</p>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {state.applications.length}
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
            ['overview', 'Activity Feed'],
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
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Platform Activity</CardTitle>
              <CardDescription>{revealCount} authorized identity reveals recorded so far.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {state.auditLogs.slice(0, 8).map((log) => (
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
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Partner Companies</CardTitle>
              <CardDescription>Active organizations using blind evaluation.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {state.recruiters.map((rec) => {
                const count = state.jobs.filter((j) => j.recruiterId === rec.id).length;
                return (
                  <div key={rec.id} className="flex items-center justify-between pb-3 border-b border-white/8 last:border-0">
                    <div>
                      <p className="font-medium text-white text-sm">{rec.companyName}</p>
                      <p className="text-xs text-slate-400">
                        {rec.fullName} · {rec.companyIndustry}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-cyan-300 tabular-nums">{count} roles</span>
                  </div>
                );
              })}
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
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Name / ID</th>
                    <th className="py-2.5 pr-4 font-medium">College (Admin View)</th>
                    <th className="py-2.5 pr-4 font-medium">Skills</th>
                    <th className="py-2.5 pr-4 font-medium">Status</th>
                    <th className="py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {state.students.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-white">{s.fullName}</p>
                        <p className="font-mono text-xs text-slate-400">{s.anonymousId} · {s.email}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-300">{s.college || '—'}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-cyan-300 tabular-nums">
                        {s.technicalSkills.filter((sk) => sk.status === 'verified').length} verified /{' '}
                        {s.technicalSkills.length} total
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
            </CardContent>
          </Card>

          <Card className="overflow-x-auto">
            <CardHeader>
              <CardTitle>Registered Recruiters ({state.recruiters.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Recruiter</th>
                    <th className="py-2.5 pr-4 font-medium">Company</th>
                    <th className="py-2.5 pr-4 font-medium">Status</th>
                    <th className="py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {state.recruiters.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-white">{r.fullName}</p>
                        <p className="text-xs text-slate-400">{r.email}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-300">
                        {r.companyName} · {r.designation}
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
          </CardContent>
        </Card>
      )}

      {tab === 'audit' && (
        <Card className="overflow-x-auto">
          <CardHeader>
            <CardTitle>Compliance Audit Logs ({state.auditLogs.length})</CardTitle>
            <CardDescription>Immutable demo trail capturing reveals, shortlists, job changes, and assessments.</CardDescription>
          </CardHeader>
          <CardContent>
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
          </CardContent>
        </Card>
      )}
    </DashboardShell>
  );
};
