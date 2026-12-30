import React from 'react';
import { Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../../lib/i18n';
import { useAppStore } from '../../store/useAppStore';
import { SupportedLanguage } from '../../../src/types';

interface LanguageSelectorProps {
  compact?: boolean;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ compact = false }) => {
  const { state, setLanguage, pushToast } = useAppStore();

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = e.target.value as SupportedLanguage;
    setLanguage(code);
    const chosen = SUPPORTED_LANGUAGES.find((l) => l.code === code);
    pushToast(
      `Language set to ${chosen?.englishName ?? code}`,
      'Interface labels updated from the built-in dictionary. Dynamic user text uses English fallback.'
    );
  };

  return (
    <div className="relative inline-flex items-center shrink-0">
      <Globe className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-cyan-300" />
      <select
        aria-label="Select language"
        value={state.language}
        onChange={handleChange}
        className={
          compact
            ? 'h-9 rounded-lg border border-white/12 bg-[#0B1224] pl-8 pr-2.5 text-xs font-medium text-slate-200 hover:border-white/25 focus-visible:outline-2 focus-visible:outline-cyan-400 cursor-pointer'
            : 'h-10 rounded-lg border border-white/12 bg-[#080F20] pl-8 pr-3 text-sm font-medium text-slate-100 hover:border-white/25 focus-visible:outline-2 focus-visible:outline-cyan-400 cursor-pointer'
        }
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code} className="bg-[#0B1224] text-slate-100">
            {lang.nativeName}
          </option>
        ))}
      </select>
    </div>
  );
};
