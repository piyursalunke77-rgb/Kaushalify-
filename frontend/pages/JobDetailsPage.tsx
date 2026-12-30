import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { calculateSkillMatch } from '../lib/matching';
import { formatCurrencyINR } from '../lib/utils';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Label, Textarea } from '../components/ui/input';
import { CandidateScoreCard } from '../components/shared/CandidateScoreCard';

export const JobDetailsPage: React.FC = () => {
  const { state, selectedJobId, navigate, getCurrentStudent, applyForJob, pushToast } = useAppStore();
  const [coverNote, setCoverNote] = useState('');

  const job = state.jobs.find((j) => j.id === selectedJobId) || state.jobs[0];
  const student = getCurrentStudent();
  const existingApp =
    student && job
      ? state.applications.find((a) => a.jobId === job.id && a.studentId === student.id)
      : undefined;
  const match = student && job ? calculateSkillMatch(student, job) : null;

  const handleApply = async () => {
    if (!state.currentUser) {
      pushToast('Sign in required', 'Sign in as a student to submit an anonymous application.', 'error');
      navigate('login');
      return;
    }
    if (!job) return;
    const res = await applyForJob(job.id, coverNote);
    if (!res.ok) {
      pushToast('Unable to apply', res.error, 'error');
    } else {
      setCoverNote('');
    }
  };

  if (!job) {
    return (
      <div className="min-h-screen flex flex-col bg-[#060B18]">
        <PublicHeader />
        <main className="flex-1 flex flex-col items-center justify-center gap-4 px-4 text-center">
          <p className="font-display text-xl font-semibold text-white">No opportunity selected</p>
          <p className="text-sm text-slate-400">Browse available opportunities or publish a new role as a recruiter.</p>
          <Button variant="secondary" onClick={() => navigate('opportunities')}>
            Back to Opportunities
          </Button>
        </main>
        <PublicFooter />
      </div>
    );
  }

  const body = (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('opportunities')}
        className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Opportunities
      </button>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7">
          <CardHeader>
            <p className="text-xs text-cyan-300">
              {job.companyName} <span aria-hidden="true">·</span> {job.jobType}{' '}
              <span aria-hidden="true">·</span> {job.workMode}
            </p>
            <CardTitle className="text-2xl sm:text-3xl mt-1">{job.title}</CardTitle>
            <p className="text-sm text-slate-400 mt-1">
              {job.location} <span aria-hidden="true">·</span> {job.experienceLevel}{' '}
              <span aria-hidden="true">·</span> {job.vacancies} vacancies
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h4 className="text-sm font-semibold text-white mb-2">About the Role</h4>
              <p className="text-sm text-slate-300 leading-relaxed">{job.description}</p>
            </div>

            <div className="grid sm:grid-cols-3 gap-4 pt-4 border-t border-white/10 text-sm">
              <div>
                <p className="text-xs text-slate-400">Compensation</p>
                <p className="font-mono text-white font-semibold tabular-nums mt-1">
                  {formatCurrencyINR(job.salaryMin)}–{formatCurrencyINR(job.salaryMax)}
                </p>
                <p className="text-xs text-slate-500">per {job.salaryPeriod}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Application Deadline</p>
                <p className="font-mono text-white font-semibold tabular-nums mt-1">{job.deadline}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Minimum Proficiency</p>
                <p className="font-mono text-white font-semibold tabular-nums mt-1">{job.minProficiency}%</p>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10">
              <h4 className="text-sm font-semibold text-white mb-2">Required Skills &amp; Importance</h4>
              <div className="grid sm:grid-cols-2 gap-2.5 text-sm">
                {job.requiredSkills.map((sk) => (
                  <div
                    key={sk}
                    className="flex items-center justify-between rounded-lg bg-[#080F20] border border-white/10 px-3 py-2"
                  >
                    <span className="text-slate-100">{sk}</span>
                    <span className="text-xs text-cyan-300 capitalize">
                      {job.skillImportance[sk] || 'medium'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {job.requiredEducation && (
              <div className="pt-4 border-t border-white/10 text-xs text-slate-400">
                Education preference (optional): {job.requiredEducation}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-white">
              Blind Application
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Your name, college, photo, and contact details are hidden from {job.companyName} until
              they shortlist your anonymous profile and log an authorized identity reveal.
            </p>

            {existingApp ? (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-white">Application Submitted</p>
                  <p className="text-xs text-slate-300 mt-1">
                    Current status: <span className="capitalize">{existingApp.status.replace('-', ' ')}</span>
                    {existingApp.identityRevealed ? ' · Identity revealed' : ' · Anonymous'}
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <Label htmlFor="cover-note">Optional Note (avoid personal identifiers)</Label>
                  <Textarea
                    id="cover-note"
                    placeholder="Highlight relevant projects or outcomes without sharing your name or college..."
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                  />
                </div>
                <Button className="w-full" size="lg" onClick={handleApply}>
                  {student ? `Apply Anonymously as ${student.anonymousId}` : 'Sign In as Student to Apply'}
                </Button>
              </>
            )}
          </Card>

          {match && (
            <Card className="p-6">
              <CandidateScoreCard match={match} />
            </Card>
          )}
        </div>
      </div>
    </div>
  );

  if (state.currentUser?.role === 'student') {
    return (
      <DashboardShell pageTitle="Opportunity Details" subtitle={`${job.companyName} · ${job.jobType}`}>
        {body}
      </DashboardShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#060B18]">
      <PublicHeader />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-12">{body}</main>
      <PublicFooter />
    </div>
  );
};
