import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { EyeOff, FilePlus2, Columns, ShieldCheck } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { calculateSkillMatch } from '../lib/matching';
import { getCandidateViewForRole } from '../lib/privacy';
import { formatRelativeDate } from '../lib/utils';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';

export const RecruiterDashboard: React.FC = () => {
  const { state, getCurrentRecruiter, navigate } = useAppStore();
  const recruiter = getCurrentRecruiter();

  const companyName = recruiter?.companyName || 'All Companies';
  const myJobs =
    recruiter && state.currentUser?.role === 'recruiter'
      ? state.jobs.filter((j) => j.recruiterId === recruiter.id)
      : state.jobs;
  const myJobIds = new Set(myJobs.map((j) => j.id));
  const relevantApps = state.applications.filter((a) => myJobIds.has(a.jobId));
  const shortlistedApps = relevantApps.filter(
    (a) => a.status === 'shortlisted' || a.status === 'interview'
  );
  const revealedCount = relevantApps.filter((a) => a.identityRevealed).length;

  const matchScores = relevantApps.map((app) => {
    const stu = state.students.find((s) => s.id === app.studentId);
    const job = state.jobs.find((j) => j.id === app.jobId);
    return stu && job ? calculateSkillMatch(stu, job).overallScore : 0;
  });
  const avgMatch =
    matchScores.length > 0
      ? Math.round(matchScores.reduce((sum, v) => sum + v, 0) / matchScores.length)
      : 0;

  const jobChartData = myJobs.slice(0, 5).map((job) => {
    const apps = relevantApps.filter((a) => a.jobId === job.id);
    return {
      name: job.title.length > 18 ? `${job.title.slice(0, 18)}…` : job.title,
      applicants: apps.length,
      shortlisted: apps.filter((a) => a.status === 'shortlisted' || a.status === 'interview').length,
    };
  });

  const recentApps = relevantApps.slice(0, 5).map((app) => {
    const stu = state.students.find((s) => s.id === app.studentId);
    const job = state.jobs.find((j) => j.id === app.jobId);
    const view = stu ? getCandidateViewForRole(stu, state.currentUser?.role || 'recruiter', app) : null;
    const match = stu && job ? calculateSkillMatch(stu, job) : null;
    return { app, job, view, match };
  });

  return (
    <DashboardShell
      pageTitle="Recruiter Dashboard"
      subtitle={`${companyName} · All candidate personal identifiers remain redacted until shortlisted and revealed.`}
      actions={
        <>
          <Button variant="secondary" onClick={() => navigate('blind-candidates')}>
            <EyeOff className="h-4 w-4" />
            Evaluate Blindly
          </Button>
          <Button onClick={() => navigate('manage-jobs')}>
            <FilePlus2 className="h-4 w-4" />
            Create New Job
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className="p-5">
          <p className="text-xs text-slate-400">Active Opportunities</p>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {myJobs.filter((j) => j.status === 'active').length}
          </p>
          <p className="text-xs text-slate-500 mt-1">{myJobs.length} total posted</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-400">Total Applicants</p>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {relevantApps.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Screened anonymously</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-400">Shortlisted Candidates</p>
          <p className="font-mono text-2xl font-semibold text-cyan-300 tabular-nums mt-1">
            {shortlistedApps.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">{revealedCount} identity revealed</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-400">Average Skill Match</p>
          <p className="font-mono text-2xl font-semibold text-violet-300 tabular-nums mt-1">
            {avgMatch}%
          </p>
          <p className="text-xs text-slate-500 mt-1">Rule-based demo engine</p>
        </Card>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Pipeline by Role</CardTitle>
            <CardDescription>Applicants vs shortlisted counts across active job posts.</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            {jobChartData.length === 0 ? (
              <p className="text-sm text-slate-400">Post a job to see pipeline analytics.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={jobChartData} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D162C',
                      borderColor: 'rgba(255,255,255,0.14)',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="applicants" name="Applicants" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="shortlisted" name="Shortlisted" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Applications</CardTitle>
              <CardDescription>Anonymous until authorized reveal</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('shortlist-management')}>
              Shortlist
            </Button>
          </CardHeader>
          <CardContent className="divide-y divide-white/8">
            {recentApps.length === 0 ? (
              <p className="text-sm text-slate-400">No applications yet.</p>
            ) : (
              recentApps.map(({ app, job, view, match }) => (
                <div key={app.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-semibold text-white">
                      {view?.isRevealed && view.revealedIdentity
                        ? view.revealedIdentity.fullName
                        : view?.anonymousId}
                    </p>
                    <p className="text-xs text-slate-400 truncate">
                      {job?.title} · <span className="capitalize">{app.status.replace('-', ' ')}</span>
                    </p>
                    <p className="text-[11px] text-slate-500">{formatRelativeDate(app.appliedAt)}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-base font-semibold text-cyan-300 tabular-nums">
                      {match?.overallScore ?? 0}%
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {view?.isRevealed ? 'Revealed' : 'Blind'}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => navigate('blind-candidates')}
          className="text-left rounded-xl border border-white/10 bg-[#0D162C]/80 p-5 hover:border-violet-400/40 transition-colors cursor-pointer"
        >
          <EyeOff className="h-5 w-5 text-cyan-300 mb-2" />
          <p className="text-sm font-semibold text-white">Blind Candidate Listing</p>
          <p className="text-xs text-slate-400 mt-1">Zero PII exposed during merit screening</p>
        </button>
        <button
          type="button"
          onClick={() => navigate('candidate-comparison')}
          className="text-left rounded-xl border border-white/10 bg-[#0D162C]/80 p-5 hover:border-violet-400/40 transition-colors cursor-pointer"
        >
          <Columns className="h-5 w-5 text-violet-300 mb-2" />
          <p className="text-sm font-semibold text-white">Compare Candidates Side by Side</p>
          <p className="text-xs text-slate-400 mt-1">
            {state.compareStudentIds.length} queued for comparison
          </p>
        </button>
        <button
          type="button"
          onClick={() => navigate('shortlist-management')}
          className="text-left rounded-xl border border-white/10 bg-[#0D162C]/80 p-5 hover:border-violet-400/40 transition-colors cursor-pointer"
        >
          <ShieldCheck className="h-5 w-5 text-emerald-300 mb-2" />
          <p className="text-sm font-semibold text-white">Shortlist &amp; Identity Reveal</p>
          <p className="text-xs text-slate-400 mt-1">Authorized, logged reveal workflow</p>
        </button>
      </div>
    </DashboardShell>
  );
};
