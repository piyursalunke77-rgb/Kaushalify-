import React, { useMemo, useState } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { calculateSkillMatch } from '../lib/matching';
import { t } from '../lib/i18n';
import { formatCurrencyINR } from '../lib/utils';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Button } from '../components/ui/button';
import { Input, Select } from '../components/ui/input';
import { Card } from '../components/ui/card';

export const OpportunitiesPage: React.FC = () => {
  const { state, getCurrentStudent, navigate, applyForJob, pushToast } = useAppStore();
  const student = getCurrentStudent();

  const [query, setQuery] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [jobTypeFilter, setJobTypeFilter] = useState('');
  const [expFilter, setExpFilter] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);

  const allSkills = useMemo(
    () => Array.from(new Set(state.jobs.flatMap((j) => j.requiredSkills))).sort(),
    [state.jobs]
  );
  const allLocations = useMemo(
    () => Array.from(new Set(state.jobs.map((j) => j.location))).sort(),
    [state.jobs]
  );

  const filteredJobs = useMemo(() => {
    return state.jobs
      .filter((job) => job.status === 'active')
      .filter((job) => {
        if (query.trim()) {
          const q = query.toLowerCase();
          const matchText =
            job.title.toLowerCase().includes(q) ||
            job.companyName.toLowerCase().includes(q) ||
            job.description.toLowerCase().includes(q) ||
            job.requiredSkills.some((s) => s.toLowerCase().includes(q));
          if (!matchText) return false;
        }
        if (skillFilter && !job.requiredSkills.includes(skillFilter)) return false;
        if (locationFilter && job.location !== locationFilter) return false;
        if (jobTypeFilter && job.jobType !== jobTypeFilter) return false;
        if (expFilter && job.experienceLevel !== expFilter) return false;
        if (remoteOnly && job.workMode !== 'Remote') return false;
        if (minSalary && job.salaryMax < Number(minSalary)) return false;
        return true;
      })
      .map((job) => ({
        job,
        match: student ? calculateSkillMatch(student, job) : null,
      }))
      .sort((a, b) => (b.match?.overallScore ?? 0) - (a.match?.overallScore ?? 0));
  }, [state.jobs, query, skillFilter, locationFilter, jobTypeFilter, expFilter, minSalary, remoteOnly, student]);

  const resetFilters = () => {
    setQuery('');
    setSkillFilter('');
    setLocationFilter('');
    setJobTypeFilter('');
    setExpFilter('');
    setMinSalary('');
    setRemoteOnly(false);
  };

  const handleQuickApply = async (jobId: string) => {
    if (!state.currentUser) {
      pushToast('Sign in to apply', 'Create or sign in to a student account to apply anonymously.', 'error');
      navigate('login');
      return;
    }
    const res = await applyForJob(jobId);
    if (!res.ok) {
      pushToast('Could not apply', res.error, 'error');
    }
  };

  const content = (
    <div className="space-y-6">
      {/* Filter bar */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2 lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search title, company, or skill..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)} aria-label="Filter by skill">
            <option value="">All Skills</option>
            {allSkills.map((s) => (
              <option key={s} value={s} className="bg-[#0B1224]">{s}</option>
            ))}
          </Select>
          <Select value={jobTypeFilter} onChange={(e) => setJobTypeFilter(e.target.value)} aria-label="Filter by job type">
            <option value="">All Opportunity Types</option>
            {['Internship', 'Full-Time Fresher', 'Project', 'Competition', 'Freelance'].map((jt) => (
              <option key={jt} value={jt} className="bg-[#0B1224]">{jt}</option>
            ))}
          </Select>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          <Select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} aria-label="Filter by location">
            <option value="">All Locations</option>
            {allLocations.map((loc) => (
              <option key={loc} value={loc} className="bg-[#0B1224]">{loc}</option>
            ))}
          </Select>
          <Select value={expFilter} onChange={(e) => setExpFilter(e.target.value)} aria-label="Filter by experience">
            <option value="">All Experience Levels</option>
            {['Fresher (0 yrs)', 'Beginner (0-1 yr)', 'Intermediate (1-2 yrs)'].map((ex) => (
              <option key={ex} value={ex} className="bg-[#0B1224]">{ex}</option>
            ))}
          </Select>
          <Input
            type="number"
            placeholder="Min compensation (₹)"
            value={minSalary}
            onChange={(e) => setMinSalary(e.target.value)}
          />
          <div className="flex items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={remoteOnly}
                onChange={(e) => setRemoteOnly(e.target.checked)}
                className="h-4 w-4 rounded accent-cyan-400"
              />
              Remote only
            </label>
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              {t(state.language, 'common.resetFilters')}
            </Button>
          </div>
        </div>
      </Card>

      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>
          Showing <span className="font-mono text-white tabular-nums">{filteredJobs.length}</span> of{' '}
          {state.jobs.filter((j) => j.status === 'active').length} open opportunities
        </span>
        {student && <span>Sorted by your rule-based match score</span>}
      </div>

      {/* Results list */}
      {filteredJobs.length === 0 ? (
        <Card className="p-10 text-center space-y-3">
          <p className="font-display text-lg text-white">No opportunities match your filters</p>
          <p className="text-sm text-slate-400">Try clearing location, salary, or skill filters.</p>
          <Button variant="secondary" onClick={resetFilters}>Clear All Filters</Button>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filteredJobs.map(({ job, match }) => {
            const alreadyApplied =
              student && state.applications.some((a) => a.jobId === job.id && a.studentId === student.id);
            return (
              <Card
                key={job.id}
                className="p-6 flex flex-col justify-between hover:border-violet-400/40 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400">
                        {job.companyName} <span aria-hidden="true">·</span> {job.jobType}{' '}
                        <span aria-hidden="true">·</span> {job.workMode}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-white mt-1.5">
                        {job.title}
                      </h3>
                    </div>
                    {match && (
                      <div className="text-right shrink-0">
                        <p className="font-mono text-xl font-semibold text-cyan-300 tabular-nums">
                          {match.overallScore}%
                        </p>
                        <p className="text-[11px] text-slate-500">Match</p>
                      </div>
                    )}
                  </div>

                  <p className="text-sm text-slate-400 mt-2.5 line-clamp-2">{job.description}</p>

                  <p className="text-xs text-cyan-300 mt-4">
                    {job.requiredSkills.join(' · ')}
                  </p>

                  <p className="text-xs text-slate-400 mt-2">
                    {job.location} <span aria-hidden="true">·</span> {job.experienceLevel}{' '}
                    <span aria-hidden="true">·</span> Deadline {job.deadline}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-sm font-medium text-white tabular-nums">
                    {formatCurrencyINR(job.salaryMin)}–{formatCurrencyINR(job.salaryMax)}
                    <span className="text-xs font-sans text-slate-400">/{job.salaryPeriod}</span>
                  </span>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => navigate('job-details', { jobId: job.id })}
                    >
                      {t(state.language, 'common.viewDetails')}
                    </Button>
                    {(!state.currentUser || state.currentUser.role === 'student') && (
                      <Button
                        size="sm"
                        disabled={Boolean(alreadyApplied)}
                        onClick={() => handleQuickApply(job.id)}
                      >
                        {alreadyApplied
                          ? t(state.language, 'common.applied')
                          : t(state.language, 'common.apply')}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );

  if (state.currentUser?.role === 'student') {
    return (
      <DashboardShell
        pageTitle="Opportunities"
        subtitle="Internships, fresher jobs, projects, competitions, and freelance opportunities ranked by skill fit."
      >
        {content}
      </DashboardShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#060B18]">
      <PublicHeader />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-white">Opportunity Portal</h1>
          <p className="text-sm text-slate-400 mt-1">
            Explore internships, fresher roles, paid projects, competitions, and freelance work evaluated blindly.
          </p>
        </div>
        {content}
      </main>
      <PublicFooter />
    </div>
  );
};
