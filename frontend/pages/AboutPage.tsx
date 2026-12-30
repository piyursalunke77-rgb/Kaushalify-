import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { ABOUT_PRISM_IMAGE } from '../data/seedData';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { MediaFallback } from '../components/shared/MediaFallback';
import { Button } from '../components/ui/button';

export const AboutPage: React.FC = () => {
  const { navigate } = useAppStore();

  const pillars = [
    {
      title: 'Equal opportunity beyond college tier',
      detail:
        'Skilled builders from regional and non-metro colleges are evaluated alongside everyone else strictly on demonstrated capability.',
    },
    {
      title: 'Anonymous candidate evaluation',
      detail:
        'Recruiters review sequential ANS IDs (starting from ANS000), verified skills, project evidence, and scores before ever seeing names, photos, universities, or contact details.',
    },
    {
      title: 'Practical skill verification',
      detail:
        'In-platform MCQs and coding challenges verify skills directly. Uploaded certificates stay explicitly labeled as self-uploaded.',
    },
    {
      title: 'Transparent matching rules',
      detail:
        'A configurable rule-based scoring engine explains every point of the 0–100 match score so candidates know exactly what to improve.',
    },
    {
      title: 'Multilingual accessibility',
      detail:
        'Twelve Indian languages are supported through a structured dictionary adapter ready to plug into a live translation API.',
    },
    {
      title: 'Audited identity reveals',
      detail:
        'Revealing a shortlisted candidate’s identity requires confirmation and writes a permanent record inside the platform audit log.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#060B18]">
      <PublicHeader />
      <main className="flex-1 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid lg:grid-cols-12 gap-10 items-stretch mb-16">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-widest text-cyan-300 mb-3">
              ABOUT KAUSHLIFY
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Proof Over Pedigree
            </h1>
            <p className="mt-4 text-base text-slate-300 leading-relaxed">
              Hiring portals frequently filter promising students out before a recruiter reads a
              single line of their project work. KAUSHLIFY flips that funnel: skills, practical
              evidence, and assessment performance are evaluated first while personal identifiers
              remain redacted in the application layer.
            </p>
            <p className="mt-4 text-sm text-slate-400 leading-relaxed">
              Note: This app stores records in local browser storage when Supabase is not
              connected, uses a transparent rule-based scoring engine (not a trained AI/ML model),
              and distinguishes verified platform assessments from self-uploaded documents.
            </p>
            <div className="mt-7 flex gap-3">
              <Button onClick={() => navigate('how-it-works')}>
                See How It Works
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button variant="secondary" onClick={() => navigate('opportunities')}>
                Browse Opportunities
              </Button>
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] overflow-hidden rounded-2xl border border-white/10">
              <MediaFallback
                src={ABOUT_PRISM_IMAGE}
                alt="Crystal prism reflecting cyan and royal purple light beams over dark mirrored water"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        <section className="pt-12 border-t border-white/10">
          <h2 className="font-display text-2xl font-bold text-white mb-8">
            Core Principles
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {pillars.map((item, idx) => (
              <div
                key={item.title}
                className="rounded-xl border border-white/10 bg-[#0D162C]/80 p-6"
              >
                <p className="font-mono text-xs text-cyan-300 mb-2">0{idx + 1}</p>
                <h3 className="font-display text-lg font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
};
