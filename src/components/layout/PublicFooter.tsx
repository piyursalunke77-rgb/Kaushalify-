import React from 'react';
import { useAppStore } from '../../store/useAppStore';
import { t } from '../../lib/i18n';

export const PublicFooter: React.FC = () => {
  const { navigate, state } = useAppStore();

  return (
    <footer className="border-t border-white/10 bg-[#050914] mt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <p className="font-display text-xl font-bold tracking-tight text-white">KAUSHLIFY</p>
            <p className="text-xs font-medium tracking-wider text-cyan-300">
              {t(state.language, 'hero.tagline')}
            </p>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Proof Over Pedigree. Connecting students, freshers, and employers through blind skill
              evaluation, practical project evidence, and transparent matching rules.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-semibold text-white">Platform</p>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <button type="button" onClick={() => navigate('about')} className="hover:text-white cursor-pointer">
                  About
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('how-it-works')} className="hover:text-white cursor-pointer">
                  How It Works
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('opportunities')} className="hover:text-white cursor-pointer">
                  Opportunities
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-semibold text-white">Access</p>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <button type="button" onClick={() => navigate('login')} className="hover:text-white cursor-pointer">
                  Demo Login
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('register')} className="hover:text-white cursor-pointer">
                  Create Account
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} KAUSHLIFY. Prototype demonstration using local demo data.</p>
          <p>Rule-based scoring engine · Built for fair, skill-first evaluation</p>
        </div>
      </div>
    </footer>
  );
};
