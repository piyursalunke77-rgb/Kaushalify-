import React, { useState } from 'react';
import { Award, CheckCircle2, Code2, Play } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { ASSESSABLE_SKILLS, CODING_CHALLENGES, QUIZ_BANK } from '../data/seedData';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { cn } from '../lib/utils';

export const SkillAssessmentPage: React.FC = () => {
  const { getCurrentStudent, recordAssessment } = useAppStore();
  const student = getCurrentStudent();

  const [selectedSkill, setSelectedSkill] = useState<string>('React');
  const [stage, setStage] = useState<'select' | 'quiz' | 'coding' | 'result'>('select');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [code, setCode] = useState('');
  const [result, setResult] = useState<{
    mcqScore: number;
    codingScore: number;
    totalScore: number;
    passed: boolean;
  } | null>(null);

  if (!student) return null;

  const questions = QUIZ_BANK.filter((q) => q.skill === selectedSkill);
  const challenge = CODING_CHALLENGES[selectedSkill];

  const startAssessment = (skill: string) => {
    setSelectedSkill(skill);
    setAnswers({});
    setCode(CODING_CHALLENGES[skill]?.starterCode || '');
    setResult(null);
    setStage('quiz');
  };

  const evaluateAssessment = () => {
    const correctCount = questions.reduce(
      (sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0),
      0
    );
    const mcqScore = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 70;

    // Transparent keyword/heuristic demo evaluation for coding challenge
    const expected = challenge?.expectedKeywords ?? [];
    const hitCount = expected.filter((kw) => code.toLowerCase().includes(kw.toLowerCase())).length;
    const codingScore =
      expected.length > 0
        ? Math.min(100, Math.round(35 + (hitCount / expected.length) * 65))
        : 75;

    const totalScore = Math.round(mcqScore * 0.6 + codingScore * 0.4);
    const passed = totalScore >= 65;

    setResult({ mcqScore, codingScore, totalScore, passed });
    setStage('result');
    recordAssessment(student.id, {
      skill: selectedSkill,
      mcqScore,
      codingScore,
      totalScore,
    });
  };

  const verifiedSkillSet = new Set(
    student.technicalSkills.filter((s) => s.status === 'verified').map((s) => s.name.toLowerCase())
  );

  return (
    <DashboardShell
      pageTitle="Skill Verification"
      subtitle="Distinguish verified platform skills from self-declared entries through MCQs and a coding challenge demo."
    >
      {stage === 'select' && (
        <div className="space-y-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ASSESSABLE_SKILLS.map((skill) => {
              const isVerified = verifiedSkillSet.has(skill.toLowerCase());
              const skillEntry = student.technicalSkills.find(
                (s) => s.name.toLowerCase() === skill.toLowerCase()
              );
              return (
                <Card key={skill} className="p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-white">{skill}</h3>
                      {isVerified ? (
                        <CheckCircle2 className="h-4 w-4 text-cyan-300 shrink-0" />
                      ) : null}
                    </div>
                    <p className={`text-xs mt-1 ${isVerified ? 'text-cyan-300' : 'text-slate-400'}`}>
                      {isVerified
                        ? `Verified · ${skillEntry?.verifiedScore ?? skillEntry?.proficiency}%`
                        : skillEntry
                        ? 'Self-declared'
                        : 'Not assessed yet'}
                    </p>
                    <p className="text-xs text-slate-500 mt-3">
                      3 MCQs + 1 coding challenge demo · Pass at 65%
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={isVerified ? 'secondary' : 'default'}
                    className="mt-5 w-full"
                    onClick={() => startAssessment(skill)}
                  >
                    <Play className="h-3.5 w-3.5" />
                    {isVerified ? 'Retake Assessment' : 'Start Assessment'}
                  </Button>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Assessment History</CardTitle>
              <CardDescription>
                Verified badges are awarded automatically when total score reaches 65/100 or higher.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {student.assessmentHistory.length === 0 ? (
                <p className="text-sm text-slate-400">No assessments completed yet.</p>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-slate-400">
                      <th className="py-2.5 pr-4 font-medium">Skill</th>
                      <th className="py-2.5 pr-4 font-medium">MCQ</th>
                      <th className="py-2.5 pr-4 font-medium">Coding Demo</th>
                      <th className="py-2.5 pr-4 font-medium">Total</th>
                      <th className="py-2.5 pr-4 font-medium">Status / Badge</th>
                      <th className="py-2.5 font-medium text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {student.assessmentHistory.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 pr-4 font-medium text-white">{item.skill}</td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-slate-300">{item.mcqScore}%</td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-slate-300">{item.codingScore}%</td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-cyan-300 font-semibold">
                          {item.totalScore}/100
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-300">
                          {item.passed ? item.badge || 'Verified' : 'Needs Retry'}
                        </td>
                        <td className="py-3 text-right text-xs text-slate-400 tabular-nums">
                          {new Date(item.takenAt).toLocaleDateString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {stage === 'quiz' && (
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>{selectedSkill} Assessment — Part 1: Multiple Choice</CardTitle>
            <CardDescription>Answer all {questions.length} questions, then proceed to the coding demo.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {questions.map((q, idx) => (
              <div key={q.id} className="space-y-3 pb-5 border-b border-white/10 last:border-0">
                <p className="text-sm font-medium text-white">
                  {idx + 1}. {q.question}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[q.id] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={cn(
                          'w-full text-left rounded-lg border px-3.5 py-2.5 text-sm transition-colors cursor-pointer',
                          selected
                            ? 'border-cyan-400 bg-cyan-500/12 text-white'
                            : 'border-white/10 bg-[#080F20] text-slate-300 hover:border-white/25'
                        )}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2">
              <Button variant="ghost" onClick={() => setStage('select')}>Cancel</Button>
              <Button onClick={() => setStage('coding')}>
                Next: Coding Challenge Demo
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {stage === 'coding' && challenge && (
        <Card className="max-w-3xl">
          <CardHeader>
            <div className="flex items-center gap-2 text-cyan-300 text-xs font-medium">
              <Code2 className="h-4 w-4" />
              <span>Demo Code Evaluator (Heuristic check — no remote sandbox execution)</span>
            </div>
            <CardTitle className="mt-1">{challenge.title}</CardTitle>
            <CardDescription>{challenge.prompt}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-[#080F20] border border-white/10 p-3 text-xs text-slate-400 space-y-1">
              <p className="font-medium text-slate-200">Sample Test Cases</p>
              {challenge.sampleTestCases.map((tc, i) => (
                <p key={i} className="font-mono">
                  Input: {tc.input} → Expected: <span className="text-cyan-300">{tc.expected}</span>
                </p>
              ))}
            </div>

            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              aria-label="Coding challenge editor"
              className="w-full min-h-[200px] rounded-lg border border-white/15 bg-[#050914] p-4 font-mono text-sm text-cyan-100 focus-visible:outline-2 focus-visible:outline-cyan-400"
            />

            <p className="text-xs text-slate-500">
              Expected patterns checked by demo evaluator: {challenge.expectedKeywords.join(', ')}
            </p>

            <div className="flex items-center justify-between pt-2">
              <Button variant="secondary" onClick={() => setStage('quiz')}>Back to MCQs</Button>
              <Button onClick={evaluateAssessment}>Submit Assessment</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {stage === 'result' && result && (
        <Card className="max-w-2xl">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Award className={`h-8 w-8 ${result.passed ? 'text-cyan-300' : 'text-amber-300'}`} />
              <div>
                <CardTitle>
                  {result.passed ? `${selectedSkill} Verified` : `${selectedSkill} Attempt Recorded`}
                </CardTitle>
                <CardDescription>
                  {result.passed
                    ? 'You earned +220 skill points and verified status on your profile.'
                    : 'Score 65/100 or higher to upgrade this skill from self-declared to verified.'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="rounded-lg bg-[#080F20] p-4 border border-white/10">
                <p className="font-mono text-2xl font-semibold text-white tabular-nums">{result.mcqScore}%</p>
                <p className="text-xs text-slate-400 mt-1">MCQ (60%)</p>
              </div>
              <div className="rounded-lg bg-[#080F20] p-4 border border-white/10">
                <p className="font-mono text-2xl font-semibold text-white tabular-nums">{result.codingScore}%</p>
                <p className="text-xs text-slate-400 mt-1">Coding (40%)</p>
              </div>
              <div className="rounded-lg bg-[#080F20] p-4 border border-cyan-400/30">
                <p className="font-mono text-2xl font-semibold text-cyan-300 tabular-nums">{result.totalScore}</p>
                <p className="text-xs text-slate-400 mt-1">Final Score</p>
              </div>
            </div>

            <Progress value={result.totalScore} label="Assessment final score" />

            <div className="space-y-2 pt-3 border-t border-white/10">
              <p className="text-xs font-medium text-slate-200">Question Review</p>
              {questions.map((q) => (
                <div key={q.id} className="text-xs text-slate-400">
                  <span className={answers[q.id] === q.correctIndex ? 'text-emerald-300' : 'text-amber-300'}>
                    {answers[q.id] === q.correctIndex ? 'Correct' : 'Review'}
                  </span>{' '}
                  — {q.explanation}
                </div>
              ))}
            </div>

            <div className="flex gap-3 pt-2">
              <Button onClick={() => setStage('select')}>Back to Skills</Button>
              <Button variant="secondary" onClick={() => startAssessment(selectedSkill)}>
                Retake
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </DashboardShell>
  );
};
