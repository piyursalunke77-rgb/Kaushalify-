import React, { useMemo, useState } from 'react';
import { Columns, EyeOff, Search, CheckSquare } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { calculateSkillMatch } from '../lib/matching';
import { getCandidateViewForRole } from '../lib/privacy';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input, Select } from '../components/ui/input';
import { Dialog } from '../components/ui/dialog';
import { CandidateScoreCard } from '../components/shared/CandidateScoreCard';

export const BlindCandidatesPage: React.FC = () => {
  const {
    state,
    updateApplicationStatus,
    toggleCompareStudent,
    navigate,
  } = useAppStore();

  const [selectedJobId, setSelectedJobId] = useState(state.jobs[0]?.id || '');
  const [skillQuery, setSkillQuery] = useState('');
  const [applicantsOnly, setApplicantsOnly] = useState(false);
  const [inspectStudentId, setInspectStudentId] = useState<string | null>(null);

  const selectedJob = state.jobs.find((j) => j.id === selectedJobId) || state.jobs[0];

  const rows = useMemo(() => {
    if (!selectedJob) return [];
    const viewerRole = state.currentUser?.role || 'recruiter';
    return state.students
      .map((stu) => {
        const app = state.applications.find(
          (a) => a.jobId === selectedJob.id && a.studentId === stu.id
        );
        // Strictly redacted object returned BEFORE authorized reveal
        const view = getCandidateViewForRole(stu, viewerRole === 'admin' ? 'recruiter' : viewerRole, app);
        const match = calculateSkillMatch(stu, selectedJob);
        return { stuId: stu.id, app, view, match };
      })
      .filter((row) => (!applicantsOnly || Boolean(row.app)))
      .filter((row) => {
        if (!skillQuery.trim()) return true;
        const q = skillQuery.toLowerCase();
        return (
          row.view.anonymousId.toLowerCase().includes(q) ||
          row.view.technicalSkills.some((s) => s.name.toLowerCase().includes(q)) ||
          row.view.programmingLanguages.some((l) => l.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.match.overallScore - a.match.overallScore);
  }, [selectedJob, state.students, state.applications, state.currentUser?.role, applicantsOnly, skillQuery]);

  const inspected = rows.find((r) => r.stuId === inspectStudentId);

  return (
    <DashboardShell
      pageTitle="Anonymous Candidate Evaluation"
      subtitle="Candidate name, photo, college, university, gender, contact details, and personal links are stripped in the data layer before shortlisting and authorized reveal."
      actions={
        <Button variant="secondary" onClick={() => navigate('candidate-comparison')}>
          <Columns className="h-4 w-4" />
          Compare Selected ({state.compareStudentIds.length})
        </Button>
      }
    >
      {/* Controls */}
      <Card className="p-4 sm:p-5 mb-6">
        <div className="grid md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5">
            <Select
              aria-label="Target job for skill matching"
              value={selectedJob?.id || ''}
              onChange={(e) => setSelectedJobId(e.target.value)}
            >
              {state.jobs.map((job) => (
                <option key={job.id} value={job.id} className="bg-[#0B1224]">
                  {job.title} — {job.companyName}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-4 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Filter by ANON-ID or skill..."
              value={skillQuery}
              onChange={(e) => setSkillQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="md:col-span-3 flex items-center justify-end">
            <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={applicantsOnly}
                onChange={(e) => setApplicantsOnly(e.target.checked)}
                className="h-4 w-4 accent-cyan-400"
              />
              Applicants only
            </label>
          </div>
        </div>
      </Card>

      {/* Candidate cards */}
      {rows.length === 0 ? (
        <Card className="p-10 text-center text-slate-400">
          No matching anonymous profiles found. Try disabling &quot;Applicants only&quot; or clearing your search.
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {rows.map(({ stuId, app, view, match }) => {
            const isCompared = state.compareStudentIds.includes(stuId);
            const isShortlisted = app?.status === 'shortlisted' || app?.status === 'interview';

            return (
              <Card key={stuId} className="p-5 sm:p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <EyeOff className="h-4 w-4 text-cyan-300 shrink-0" />
                        <h3 className="font-mono text-lg font-semibold text-white">
                          {view.isRevealed && view.revealedIdentity
                            ? view.revealedIdentity.fullName
                            : view.anonymousId}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {view.isRevealed
                          ? `Identity revealed after shortlist · ${view.anonymousId}`
                          : 'Identity, college & contact redacted'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-2xl font-semibold text-cyan-300 tabular-nums">
                        {match.overallScore}%
                      </p>
                      <p className="text-[11px] text-slate-500">Demo match</p>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-3 gap-3 text-center">
                    <div>
                      <p className="font-mono text-base font-semibold text-white tabular-nums">
                        {view.verifiedSkillsCount}
                      </p>
                      <p className="text-[11px] text-slate-400">Verified Skills</p>
                    </div>
                    <div>
                      <p className="font-mono text-base font-semibold text-white tabular-nums">
                        {view.averageAssessmentScore}%
                      </p>
                      <p className="text-[11px] text-slate-400">Assessment Avg</p>
                    </div>
                    <div>
                      <p className="font-mono text-base font-semibold text-white tabular-nums">
                        {view.projects.length}
                      </p>
                      <p className="text-[11px] text-slate-400">Projects</p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 text-xs">
                    <p className="text-slate-300">
                      <span className="text-slate-500">Skills:</span>{' '}
                      {view.technicalSkills
                        .map((s) => `${s.name}${s.status === 'verified' ? ' ✓' : ''}`)
                        .join(' · ')}
                    </p>
                    <p className="text-slate-400">
                      <span className="text-slate-500">Missing for role:</span>{' '}
                      <span className="text-amber-300">
                        {match.missingSkills.length > 0 ? match.missingSkills.join(', ') : 'None'}
                      </span>
                    </p>
                    {view.projects[0] && (
                      <p className="text-slate-400 line-clamp-2">
                        <span className="text-slate-500">Top project:</span>{' '}
                        <span className="text-slate-200">{view.projects[0].title}</span> —{' '}
                        {view.projects[0].description}
                      </p>
                    )}
                    <p className="text-slate-500">
                      Certificates: {view.certificates.length} (self-uploaded) · Internships:{' '}
                      {view.internshipsCount}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="secondary" onClick={() => setInspectStudentId(stuId)}>
                      Score Breakdown
                    </Button>
                    <Button
                      size="sm"
                      variant={isCompared ? 'cyan' : 'outline'}
                      onClick={() => toggleCompareStudent(stuId)}
                    >
                      <Columns className="h-3.5 w-3.5" />
                      {isCompared ? 'In Compare' : 'Compare'}
                    </Button>
                  </div>

                  {app ? (
                    <Button
                      size="sm"
                      variant={isShortlisted ? 'secondary' : 'default'}
                      disabled={isShortlisted}
                      onClick={() => updateApplicationStatus(app.id, 'shortlisted')}
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      {isShortlisted ? 'Shortlisted' : 'Shortlist'}
                    </Button>
                  ) : (
                    <span className="text-xs text-slate-500">Not applied to this role</span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(inspected)}
        onClose={() => setInspectStudentId(null)}
        title={
          inspected
            ? `Blind Evaluation — ${inspected.view.isRevealed && inspected.view.revealedIdentity ? inspected.view.revealedIdentity.fullName : inspected.view.anonymousId}`
            : ''
        }
        description={selectedJob ? `Matched against ${selectedJob.title}` : undefined}
        maxWidth="max-w-xl"
      >
        {inspected && (
          <div className="space-y-5">
            <CandidateScoreCard match={inspected.match} />
            <div className="pt-4 border-t border-white/10 space-y-2 text-xs text-slate-400">
              <p className="font-semibold text-white text-sm">Projects (Links Hidden Pre-Reveal)</p>
              {inspected.view.projects.map((p) => (
                <div key={p.id} className="pb-2 border-b border-white/8 last:border-0">
                  <p className="text-slate-100 font-medium">
                    {p.title} · Evidence {p.qualityScore}/100
                  </p>
                  <p className="mt-0.5">{p.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Dialog>
    </DashboardShell>
  );
};
