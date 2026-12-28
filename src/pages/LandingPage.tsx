import React from 'react';
import { ArrowRight, EyeOff, Scale, ShieldCheck, Globe } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAppStore } from '../store/useAppStore';
import { t } from '../lib/i18n';
import { HERO_BANNER_IMAGE, ABOUT_PRISM_IMAGE } from '../data/seedData';
import { formatCurrencyINR } from '../lib/utils';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { Button } from '../components/ui/button';
import { MediaFallback } from '../components/shared/MediaFallback';

export const LandingPage: React.FC = () => {
  const { state, navigate } = useAppStore();
  const featuredJobs = state.jobs.filter((j) => j.status === 'active').slice(0, 3);
  const verifiedTotal = state.students.reduce(
    (sum, s) => sum + s.technicalSkills.filter((sk) => sk.status === 'verified').length,
    0
  );

  return (
    <div className="min-h-screen flex flex-col hero-mesh">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero Section — Balanced 2-Column Split */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-xs font-semibold tracking-widest text-cyan-300 mb-4">
                {t(state.language, 'hero.tagline')}
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.35rem, 4.2vw, 3.75rem)' }}
              >
                {t(state.language, 'hero.title')}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                {t(state.language, 'hero.subtitle')}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Button size="lg" onClick={() => navigate('register')}>
                  {t(state.language, 'hero.ctaPrimary')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button size="lg" variant="secondary" onClick={() => navigate('opportunities')}>
                  {t(state.language, 'hero.ctaSecondary')}
                </Button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                <span>Anonymous candidate screening</span>
                <span aria-hidden="true">·</span>
                <span>12 Indian languages</span>
                <span aria-hidden="true">·</span>
                <span>Transparent 0–100 scoring</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex"
            >
              <div className="relative w-full overflow-hidden rounded-2xl border border-white/12 bg-[#0B1224] min-h-[300px] lg:min-h-[420px]">
                <MediaFallback
                  src={HERO_BANNER_IMAGE}
                  alt="Software engineers collaborating inside a dark architectural technology lab"
                  className="h-full w-full lg:h-full object-cover"
                  fallbackLabel="KAUSHLIFY — Proof Over Pedigree"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060B18]/85 via-[#060B18]/20 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6">
                  <p className="text-xs text-cyan-300 font-medium">Proof Over Pedigree</p>
                  <p className="font-display text-lg font-semibold text-white mt-0.5">
                    Names, colleges, and contact details stay hidden until shortlisting.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Full-width 4-Column Quantified Strip */}
          <div className="mt-14 pt-8 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
                {state.students.length}
              </p>
              <p className="text-sm text-slate-400 mt-1">Registered candidates</p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-cyan-300 tabular-nums">
                {verifiedTotal}
              </p>
              <p className="text-sm text-slate-400 mt-1">Verified skill records</p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">
                {state.jobs.filter((j) => j.status === 'active').length}
              </p>
              <p className="text-sm text-slate-400 mt-1">Open roles &amp; sprints</p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-violet-300 tabular-nums">
                12
              </p>
              <p className="text-sm text-slate-400 mt-1">Supported languages</p>
            </div>
          </div>
        </section>

        {/* Core Capabilities Bento */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/10">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Built to remove pedigree bias from early-career hiring
            </h2>
            <p className="mt-3 text-slate-400">
              Every role runs on documented rules so students from any college compete on equal footing.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            <div className="md:col-span-2 rounded-xl border border-white/10 bg-[#0D162C]/80 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <EyeOff className="h-6 w-6 text-cyan-300 mb-4" />
                <h3 className="font-display text-xl font-semibold text-white">
                  01. True Blind Evaluation with Audited Reveals
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed max-w-xl">
                  Recruiters see only an anonymous ID such as <span className="font-mono text-cyan-300">ANS000</span>,
                  verified skills, project summaries, and assessment scores. Names, photographs, college
                  names, universities, gender, and personal links are stripped in the data layer until a
                  shortlisted candidate&apos;s identity is explicitly revealed and logged.
                </p>
              </div>
              <div className="mt-6">
                <Button variant="secondary" size="sm" onClick={() => navigate('register')}>
                  Open Recruiter Workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0D162C]/80 overflow-hidden flex flex-col">
              <div className="h-44 overflow-hidden">
                <MediaFallback
                  src={ABOUT_PRISM_IMAGE}
                  alt="Optical crystal prism splitting light into subtle purple and cyan spectrums"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    02. Transparent Rule-Based Matching
                  </h3>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                    Weights default to 40% technical skills, 25% projects, 20% assessments, 10%
                    certifications, and 5% experience — customizable per job.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0D162C]/80 p-6">
              <ShieldCheck className="h-5 w-5 text-violet-300 mb-3" />
              <h3 className="font-display text-lg font-semibold text-white">
                03. Verified vs. Self-Declared
              </h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Platform assessments verify skills via MCQs and coding challenges. Uploaded certificates
                are honestly marked as self-uploaded rather than independently verified.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0D162C]/80 p-6">
              <Scale className="h-5 w-5 text-cyan-300 mb-3" />
              <h3 className="font-display text-lg font-semibold text-white">
                04. Side-by-Side Comparison
              </h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Compare three or more anonymized candidates across skill coverage, project quality,
                missing skills, and assessment performance sorted by match score.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0D162C]/80 p-6">
              <Globe className="h-5 w-5 text-violet-300 mb-3" />
              <h3 className="font-display text-lg font-semibold text-white">
                05. Multilingual Accessibility
              </h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Built-in interface switcher across 12 Indian languages including English, Hindi,
                Marathi, Sanskrit, Tamil, Telugu, Bengali, Gujarati, Kannada, Malayalam, Punjabi, and Urdu.
              </p>
            </div>
          </div>
        </section>

        {/* Live Opportunities Preview */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Open skill-first opportunities
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Internships, fresher roles, paid projects, competitions, and freelance briefs.
              </p>
            </div>
            <Button variant="outline" onClick={() => navigate('opportunities')}>
              View All {state.jobs.length} Opportunities
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          {featuredJobs.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#0D162C]/80 p-10 text-center space-y-4">
              <p className="font-display text-lg font-semibold text-white">
                No opportunities published yet
              </p>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                Register as a recruiter to publish your first skill-weighted role, internship, project, or competition.
              </p>
              <div className="flex justify-center gap-3">
                <Button onClick={() => navigate('register')}>Create Account</Button>
                <Button variant="secondary" onClick={() => navigate('how-it-works')}>
                  How It Works
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-5">
              {featuredJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-xl border border-white/10 bg-[#0D162C]/85 p-6 flex flex-col justify-between hover:border-violet-400/40 transition-colors"
                >
                  <div>
                    <p className="text-xs text-slate-400">
                      {job.companyName} <span aria-hidden="true">·</span> {job.jobType}{' '}
                      <span aria-hidden="true">·</span> {job.workMode}
                    </p>
                    <h3 className="font-display text-lg font-semibold text-white mt-2">
                      {job.title}
                    </h3>
                    <p className="text-sm text-slate-400 mt-2 line-clamp-2">{job.description}</p>
                    <p className="text-xs text-cyan-300 mt-4">
                      {job.requiredSkills.join(' · ')}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                    <span className="font-mono text-sm font-medium text-white tabular-nums">
                      {formatCurrencyINR(job.salaryMin)}–{formatCurrencyINR(job.salaryMax)}
                      <span className="text-xs text-slate-400 font-sans">
                        /{job.salaryPeriod}
                      </span>
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => navigate('job-details', { jobId: job.id })}
                    >
                      {t(state.language, 'common.viewDetails')}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Bottom Conversion Band */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
          <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-r from-violet-950/70 via-[#0F1733] to-cyan-950/40 p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Get started with all three workspaces
              </h2>
              <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-xl">
                Create a Student, Recruiter, or Administrator account to verify skills, post roles,
                and evaluate candidates blindly.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Button size="lg" onClick={() => navigate('register')}>
                Create Account
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="secondary" onClick={() => navigate('login')}>
                Sign In
              </Button>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};
