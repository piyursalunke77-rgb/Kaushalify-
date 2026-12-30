import React from 'react';
import { MatchBreakdown } from '../../../src/types';
import { Progress } from '../ui/progress';

interface CandidateScoreCardProps {
  match: MatchBreakdown;
  compact?: boolean;
}

export const CandidateScoreCard: React.FC<CandidateScoreCardProps> = ({ match, compact = false }) => {
  const rows = [
    {
      label: 'Technical Skills',
      weight: match.weights.technicalSkills,
      score: match.technicalScore,
      bar: 'from-violet-500 to-violet-400',
    },
    {
      label: 'Practical Projects',
      weight: match.weights.projectEvidence,
      score: match.projectScore,
      bar: 'from-cyan-500 to-cyan-300',
    },
    {
      label: 'Assessment Performance',
      weight: match.weights.assessmentPerformance,
      score: match.assessmentScore,
      bar: 'from-indigo-500 to-violet-400',
    },
    {
      label: 'Relevant Certifications',
      weight: match.weights.certifications,
      score: match.certificationScore,
      bar: 'from-sky-500 to-cyan-400',
    },
    {
      label: 'Relevant Experience',
      weight: match.weights.experience,
      score: match.experienceScore,
      bar: 'from-purple-500 to-indigo-400',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4 pb-3 border-b border-white/10">
        <div>
          <p className="text-xs text-slate-400">Rule-Based Scoring Engine (not a trained AI model)</p>
          <p className="font-display text-lg font-semibold text-white mt-0.5">Weighted Skill Alignment</p>
        </div>
        <div className="text-right">
          <span className="font-mono text-3xl font-semibold text-cyan-300 tabular-nums">
            {match.overallScore}%
          </span>
          <p className="text-xs text-slate-400">Overall Match</p>
        </div>
      </div>

      <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
        {rows.map((row) => (
          <div key={row.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">
                {row.label} <span className="text-slate-500">({row.weight}%)</span>
              </span>
              <span className="font-mono text-slate-100 tabular-nums">{row.score}/100</span>
            </div>
            <Progress value={row.score} barClassName={row.bar} label={`${row.label} score`} />
          </div>
        ))}
      </div>

      {!compact && (
        <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-white/10 text-xs">
          <div>
            <p className="font-medium text-slate-200 mb-1">Matched Skills</p>
            <p className="text-emerald-300 leading-relaxed">
              {match.matchedSkills.length > 0 ? match.matchedSkills.join(' · ') : 'None yet'}
            </p>
            {match.verifiedMatchedSkills.length > 0 && (
              <p className="text-cyan-300 mt-1">
                Verified: {match.verifiedMatchedSkills.join(' · ')}
              </p>
            )}
          </div>
          <div>
            <p className="font-medium text-slate-200 mb-1">Missing Skills</p>
            <p className="text-amber-300 leading-relaxed">
              {match.missingSkills.length > 0 ? match.missingSkills.join(' · ') : 'All required skills covered'}
            </p>
          </div>
        </div>
      )}

      {!compact && match.improvementSuggestions.length > 0 && (
        <div className="pt-3 border-t border-white/10">
          <p className="text-xs font-medium text-slate-200 mb-1.5">Improvement Suggestions</p>
          <ul className="space-y-1 text-xs text-slate-400">
            {match.improvementSuggestions.map((tip, i) => (
              <li key={i}>• {tip}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
