import React, { useState } from 'react';
import { Eye, EyeOff, ShieldAlert, Mail, Phone, GraduationCap } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { calculateSkillMatch } from '../lib/matching';
import { getCandidateViewForRole } from '../lib/privacy';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Dialog } from '../components/ui/dialog';
import { MediaFallback } from '../components/shared/MediaFallback';

export const ShortlistManagementPage: React.FC = () => {
  const { state, revealCandidateIdentity, updateApplicationStatus, pushToast } = useAppStore();
  const [confirmAppId, setConfirmAppId] = useState<string | null>(null);

  const shortlisted = state.applications
    .filter((a) => a.status === 'shortlisted' || a.status === 'interview')
    .map((app) => {
      const stu = state.students.find((s) => s.id === app.studentId);
      const job = state.jobs.find((j) => j.id === app.jobId);
      if (!stu || !job) return null;
      const viewerRole = state.currentUser?.role === 'admin' ? 'recruiter' : state.currentUser?.role || 'recruiter';
      const view = getCandidateViewForRole(stu, viewerRole, app);
      const match = calculateSkillMatch(stu, job);
      return { app, job, view, match };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .sort((a, b) => b.match.overallScore - a.match.overallScore);

  const pendingReveal = shortlisted.find((s) => s.app.id === confirmAppId);

  const handleConfirmReveal = async () => {
    if (!confirmAppId) return;
    const res = await revealCandidateIdentity(confirmAppId);
    if (!res.ok) {
      pushToast('Reveal denied', res.error, 'error');
    }
    setConfirmAppId(null);
  };

  return (
    <DashboardShell
      pageTitle="Shortlist & Authorized Identity Reveal"
      subtitle="Only shortlisted candidates are eligible for identity reveal. Every reveal requires confirmation and writes a permanent audit log entry."
    >
      {shortlisted.length === 0 ? (
        <Card className="p-10 text-center text-slate-400">
          No candidates have been shortlisted yet. Review anonymous profiles in Blind Candidates first.
        </Card>
      ) : (
        <div className="space-y-4">
          {shortlisted.map(({ app, job, view, match }) => (
            <Card key={app.id} className="p-5 sm:p-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-start gap-4 min-w-0">
                  {view.isRevealed && view.revealedIdentity ? (
                    <div className="h-14 w-14 rounded-xl overflow-hidden border border-white/15 shrink-0">
                      <MediaFallback
                        src={view.revealedIdentity.photoUrl}
                        alt={view.revealedIdentity.fullName}
                        className="h-full w-full object-cover"
                        fallbackLabel={view.anonymousId}
                      />
                    </div>
                  ) : (
                    <div className="h-14 w-14 rounded-xl bg-[#080F20] border border-cyan-400/25 flex items-center justify-center shrink-0">
                      <EyeOff className="h-5 w-5 text-cyan-300" />
                    </div>
                  )}

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg font-semibold text-white">
                        {view.isRevealed && view.revealedIdentity
                          ? view.revealedIdentity.fullName
                          : view.anonymousId}
                      </h3>
                      <span className="font-mono text-xs text-slate-400">
                        {view.isRevealed ? `(${view.anonymousId})` : '· Blind Mode Active'}
                      </span>
                    </div>
                    <p className="text-xs text-cyan-300">
                      {job.title} <span aria-hidden="true">·</span> {job.companyName}
                    </p>
                    <p className="text-xs text-slate-400">
                      Match: <span className="font-mono text-white tabular-nums">{match.overallScore}%</span> ·
                      Verified Skills: <span className="font-mono text-white tabular-nums">{view.verifiedSkillsCount}</span> ·
                      Assessments: <span className="font-mono text-white tabular-nums">{view.averageAssessmentScore}%</span>
                    </p>

                    {view.isRevealed && view.revealedIdentity ? (
                      <div className="pt-3 mt-3 border-t border-white/10 grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-300">
                        <p className="flex items-center gap-2">
                          <Mail className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                          {view.revealedIdentity.email}
                        </p>
                        <p className="flex items-center gap-2">
                          <Phone className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                          {view.revealedIdentity.phone || 'Not provided'}
                        </p>
                        <p className="flex items-center gap-2 sm:col-span-2">
                          <GraduationCap className="h-3.5 w-3.5 text-violet-300 shrink-0" />
                          {view.revealedIdentity.degree} ({view.revealedIdentity.branch}) —{' '}
                          {view.revealedIdentity.college}, {view.revealedIdentity.university} (
                          {view.revealedIdentity.graduationYear})
                        </p>
                        <p className="text-slate-400">
                          Location: {view.revealedIdentity.city}, {view.revealedIdentity.state}
                        </p>
                        {view.revealedIdentity.githubUrl && (
                          <p className="text-cyan-300 truncate">{view.revealedIdentity.githubUrl}</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 pt-1">
                        Name, photo, college, university, gender, and contact details are hidden.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {!view.isRevealed ? (
                    <Button onClick={() => setConfirmAppId(app.id)}>
                      <Eye className="h-4 w-4" />
                      Reveal Identity
                    </Button>
                  ) : (
                    <span className="text-xs font-medium text-emerald-300 px-2">
                      Revealed &amp; Audited
                    </span>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      updateApplicationStatus(
                        app.id,
                        app.status === 'interview' ? 'shortlisted' : 'interview'
                      )
                    }
                  >
                    {app.status === 'interview' ? 'Scheduled' : 'Move to Interview'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="hover:text-rose-300"
                    onClick={() => updateApplicationStatus(app.id, 'rejected')}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(pendingReveal)}
        onClose={() => setConfirmAppId(null)}
        title="Confirm Authorized Identity Reveal"
        description="This action is logged permanently for blind-recruitment compliance."
      >
        {pendingReveal && (
          <div className="space-y-4">
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 flex gap-3 text-sm text-amber-100">
              <ShieldAlert className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
              <p className="text-xs leading-relaxed">
                Revealing <span className="font-mono font-semibold">{pendingReveal.view.anonymousId}</span>{' '}
                for <strong>{pendingReveal.job.title}</strong> will unlock personal identity, college,
                and contact details, notify the candidate, and write an immutable entry to the Admin Audit Log.
              </p>
            </div>
            <div className="flex justify-end gap-2.5">
              <Button variant="ghost" onClick={() => setConfirmAppId(null)}>
                Cancel
              </Button>
              <Button onClick={handleConfirmReveal}>
                Confirm &amp; Log Reveal
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </DashboardShell>
  );
};
