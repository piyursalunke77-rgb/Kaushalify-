import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { Button } from '../components/ui/button';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Students create profiles',
    role: 'Candidate',
    detail:
      'Add education, contact details, preferred roles, languages, and career goals. Personal details stay protected during blind screening.',
  },
  {
    step: '02',
    title: 'Add skills and project evidence',
    role: 'Candidate',
    detail:
      'Document practical projects with descriptions, technologies, and supporting certificates (clearly marked as self-uploaded).',
  },
  {
    step: '03',
    title: 'Complete skill assessments',
    role: 'Candidate',
    detail:
      'Take multiple-choice quizzes and interactive coding challenges to earn verified skill status, badges, and skill points.',
  },
  {
    step: '04',
    title: 'Recruiters publish opportunities',
    role: 'Recruiter',
    detail:
      'Define required skills, minimum proficiency, compensation, deadlines, and custom scoring weights for internships, jobs, or sprints.',
  },
  {
    step: '05',
    title: 'Transparent weighted matching',
    role: 'Scoring Engine',
    detail:
      'Our rule-based engine scores every candidate from 0 to 100 using configurable weights (default: 40% skills, 25% projects, 20% assessments, 10% certs, 5% experience).',
  },
  {
    step: '06',
    title: 'Review anonymous profiles',
    role: 'Recruiter',
    detail:
      'Evaluate ANS IDs (ANS000, ANS001, ...) side by side without seeing names, photos, college names, gender, or personal links — removing pedigree bias.',
  },
  {
    step: '07',
    title: 'Shortlist based on proof',
    role: 'Recruiter',
    detail:
      'Compare three or more candidates across matched skills, missing skills, and project quality, then shortlist top contenders.',
  },
  {
    step: '08',
    title: 'Authorized identity reveal',
    role: 'Recruiter & Admin',
    detail:
      'Once shortlisted, recruiters can confirm an authorized Reveal Identity action. Every reveal triggers a candidate notification and permanent audit log entry.',
  },
];

export const HowItWorksPage: React.FC = () => {
  const { navigate } = useAppStore();

  return (
    <div className="min-h-screen flex flex-col bg-[#060B18]">
      <PublicHeader />
      <main className="flex-1 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold tracking-widest text-cyan-300 mb-3">
            PLATFORM WORKFLOW
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            From skill proof to fair shortlist in eight steps
          </h1>
          <p className="mt-4 text-slate-300 leading-relaxed">
            Every stage enforces separation between demonstrated capability and personal background.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-white/10 bg-[#0D162C]/85 p-6 flex gap-5"
            >
              <span className="font-mono text-2xl font-semibold text-violet-300 tabular-nums shrink-0">
                {item.step}
              </span>
              <div>
                <p className="text-xs text-cyan-300 font-medium">{item.role}</p>
                <h2 className="font-display text-lg font-semibold text-white mt-0.5">
                  {item.title}
                </h2>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-14 pt-8 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-slate-300">
            Ready to test the full blind evaluation and reveal flow live?
          </p>
          <div className="flex gap-3">
            <Button onClick={() => navigate('login')}>
              Sign In
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="secondary" onClick={() => navigate('register')}>
              Create New Account
            </Button>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
};
