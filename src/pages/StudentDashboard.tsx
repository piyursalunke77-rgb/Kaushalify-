import React from 'react';
import { ArrowRight, ClipboardCheck, UserCircle, Briefcase } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { calculateProfileCompletion, calculateSkillMatch } from '../lib/matching';
import { t } from '../lib/i18n';
import { formatCurrencyINR, formatRelativeDate } from '../lib/utils';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';

export const StudentDashboard: React.FC = () => {
  const { state, getCurrentStudent, navigate } = useAppStore();
  const student = getCurrentStudent();

  if (!student) {
    return (
      <DashboardShell pageTitle="Student Dashboard">
        <p className="text-slate-400">No student profile loaded.</p>
      </DashboardShell>
    );
  }

  const completion = calculateProfileCompletion(student);
  const myApps = state.applications.filter((a) => a.studentId === student.id);
  const shortlistedCount = myApps.filter(
    (a) => a.status === 'shortlisted' || a.status === 'interview'
  ).length;
  const avgAssessment =
    student.assessmentHistory.length > 0
      ? Math.round(
          student.assessmentHistory.reduce((sum, a) => sum + a.totalScore, 0) /
            student.assessmentHistory.length
        )
      : 0;
  const verifiedSkills = student.technicalSkills.filter((s) => s.status === 'verified');

  const recommendedJobs = state.jobs
    .filter((j) => j.status === 'active')
    .map((job) => ({ job, match: calculateSkillMatch(student, job) }))
    .sort((a, b) => b.match.overallScore - a.match.overallScore)
    .slice(0, 4);

  const myNotifs = state.notifications
    .filter((n) => n.audienceRole === 'student' && (!n.userId || n.userId === student.id))
    .slice(0, 4);

  return (
    <DashboardShell
      pageTitle={`${t(state.language, 'common.welcome')}, ${student.fullName.split(' ')[0]}`}
      subtitle={`Anonymous Evaluation ID: ${student.anonymousId} · Personal identity stays protected until shortlisting.`}
      actions={
        <>
          <Button variant="secondary" onClick={() => navigate('student-profile')}>
            <UserCircle className="h-4 w-4" />
            Edit Profile
          </Button>
          <Button onClick={() => navigate('skill-assessment')}>
            <ClipboardCheck className="h-4 w-4" />
            Verify a Skill
          </Button>
        </>
      }
    >
      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <Card className="p-5">
          <p className="text-xs text-slate-400">{t(state.language, 'common.profileCompletion')}</p>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {completion}%
          </p>
          <Progress value={completion} className="mt-3" label="Profile completion" />
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-400">{t(state.language, 'common.skillPoints')}</p>
          <p className="font-mono text-2xl font-semibold text-cyan-300 tabular-nums mt-1">
            {student.skillPoints.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-500 mt-2">{verifiedSkills.length} verified skills</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-400">{t(state.language, 'common.appliedJobs')}</p>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {myApps.length}
          </p>
          <button
            type="button"
            onClick={() => navigate('student-applications')}
            className="text-xs text-violet-300 hover:text-violet-200 mt-2 cursor-pointer"
          >
            View status →
          </button>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-400">{t(state.language, 'common.shortlistedApps')}</p>
          <p className="font-mono text-2xl font-semibold text-emerald-300 tabular-nums mt-1">
            {shortlistedCount}
          </p>
          <p className="text-xs text-slate-500 mt-2">Blind shortlist</p>
        </Card>
        <Card className="p-5 col-span-2 lg:col-span-1">
          <p className="text-xs text-slate-400">{t(state.language, 'common.assessmentScore')}</p>
          <p className="font-mono text-2xl font-semibold text-violet-300 tabular-nums mt-1">
            {avgAssessment}%
          </p>
          <p className="text-xs text-slate-500 mt-2">{student.assessmentHistory.length} taken</p>
        </Card>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Recommended opportunities */}
        <Card className="lg:col-span-8">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Recommended Opportunities</CardTitle>
              <CardDescription>
                Ranked using our rule-based demo scoring engine (40/25/20/10/5 weights).
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('opportunities')}>
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="divide-y divide-white/8">
            {recommendedJobs.map(({ job, match }) => {
              const applied = myApps.some((a) => a.jobId === job.id);
              return (
                <div
                  key={job.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">
                      {job.companyName} <span aria-hidden="true">·</span> {job.jobType}{' '}
                      <span aria-hidden="true">·</span> {job.workMode}
                    </p>
                    <h4 className="font-display text-base font-semibold text-white mt-0.5 truncate">
                      {job.title}
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      {formatCurrencyINR(job.salaryMin)}–{formatCurrencyINR(job.salaryMax)}/{job.salaryPeriod}{' '}
                      <span aria-hidden="true">·</span> Matched: {match.matchedSkills.length}/
                      {job.requiredSkills.length} skills
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <p className="font-mono text-lg font-semibold text-cyan-300 tabular-nums">
                        {match.overallScore}%
                      </p>
                      <p className="text-[11px] text-slate-500">Demo match</p>
                    </div>
                    <Button
                      size="sm"
                      variant={applied ? 'outline' : 'secondary'}
                      onClick={() => navigate('job-details', { jobId: job.id })}
                    >
                      {applied ? 'Applied' : 'Review'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Recent activity & notifications */}
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-base">Recent Notifications</CardTitle>
              <button
                type="button"
                onClick={() => navigate('notifications')}
                className="text-xs text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                All
              </button>
            </CardHeader>
            <CardContent className="space-y-3">
              {myNotifs.length === 0 ? (
                <p className="text-sm text-slate-400">No notifications yet.</p>
              ) : (
                myNotifs.map((n) => (
                  <div key={n.id} className="pb-3 last:pb-0 border-b last:border-0 border-white/8">
                    <p className="text-sm font-medium text-white leading-snug">{n.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                    <p className="text-[11px] text-slate-500 mt-1">{formatRelativeDate(n.createdAt)}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Assessment History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {student.assessmentHistory.length === 0 ? (
                <div className="space-y-3">
                  <p className="text-sm text-slate-400">
                    You have not taken an assessment yet. Verify your first skill to boost matches.
                  </p>
                  <Button size="sm" onClick={() => navigate('skill-assessment')}>
                    Start Assessment
                  </Button>
                </div>
              ) : (
                student.assessmentHistory.slice(0, 4).map((a) => (
                  <div key={a.id} className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium text-slate-100">{a.skill}</p>
                      <p className="text-xs text-slate-500">{a.badge || 'Attempt logged'}</p>
                    </div>
                    <span className="font-mono text-sm text-cyan-300 tabular-nums">
                      {a.totalScore}/100
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quick actions footer bar */}
      <div className="mt-6 grid sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => navigate('projects-certs')}
          className="text-left rounded-xl border border-white/10 bg-[#0D162C]/80 p-4 hover:border-violet-400/40 transition-colors cursor-pointer"
        >
          <p className="text-sm font-semibold text-white">Add Project Evidence</p>
          <p className="text-xs text-slate-400 mt-1">
            {student.projects.length} projects · 25% of matching weight
          </p>
        </button>
        <button
          type="button"
          onClick={() => navigate('opportunities')}
          className="text-left rounded-xl border border-white/10 bg-[#0D162C]/80 p-4 hover:border-violet-400/40 transition-colors cursor-pointer"
        >
          <p className="text-sm font-semibold text-white flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-cyan-300" />
            Explore {state.jobs.length} Opportunities
          </p>
          <p className="text-xs text-slate-400 mt-1">Filter by skill, salary, remote mode, or type</p>
        </button>
        <button
          type="button"
          onClick={() => navigate('settings')}
          className="text-left rounded-xl border border-white/10 bg-[#0D162C]/80 p-4 hover:border-violet-400/40 transition-colors cursor-pointer"
        >
          <p className="text-sm font-semibold text-white">Language &amp; Preferences</p>
          <p className="text-xs text-slate-400 mt-1">Switch across 12 supported Indian languages</p>
        </button>
      </div>
    </DashboardShell>
  );
};
