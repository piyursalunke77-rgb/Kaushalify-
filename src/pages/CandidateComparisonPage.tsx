import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useAppStore } from '../store/useAppStore';
import { calculateSkillMatch } from '../lib/matching';
import { getCandidateViewForRole } from '../lib/privacy';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Select } from '../components/ui/input';

export const CandidateComparisonPage: React.FC = () => {
  const { state, toggleCompareStudent, navigate } = useAppStore();
  const [selectedJobId, setSelectedJobId] = useState(state.jobs[0]?.id || '');

  const job = state.jobs.find((j) => j.id === selectedJobId) || state.jobs[0];

  const compared = useMemo(() => {
    if (!job) return [];
    const viewerRole = state.currentUser?.role === 'admin' ? 'recruiter' : state.currentUser?.role || 'recruiter';
    return state.compareStudentIds
      .map((id) => state.students.find((s) => s.id === id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .map((stu) => {
        const app = state.applications.find((a) => a.jobId === job.id && a.studentId === stu.id);
        const view = getCandidateViewForRole(stu, viewerRole, app);
        const match = calculateSkillMatch(stu, job);
        const projectAvg =
          view.projects.length > 0
            ? Math.round(view.projects.reduce((sum, p) => sum + p.qualityScore, 0) / view.projects.length)
            : 0;
        return { stuId: stu.id, view, match, projectAvg, app };
      })
      .sort((a, b) => b.match.overallScore - a.match.overallScore);
  }, [state.compareStudentIds, state.students, state.applications, state.currentUser?.role, job]);

  const chartData = [
    {
      metric: 'Overall Match',
      ...Object.fromEntries(compared.map((c) => [c.view.anonymousId, c.match.overallScore])),
    },
    {
      metric: 'Tech Skills',
      ...Object.fromEntries(compared.map((c) => [c.view.anonymousId, c.match.technicalScore])),
    },
    {
      metric: 'Projects',
      ...Object.fromEntries(compared.map((c) => [c.view.anonymousId, c.match.projectScore])),
    },
    {
      metric: 'Assessments',
      ...Object.fromEntries(compared.map((c) => [c.view.anonymousId, c.match.assessmentScore])),
    },
    {
      metric: 'Certifications',
      ...Object.fromEntries(compared.map((c) => [c.view.anonymousId, c.match.certificationScore])),
    },
  ];

  const COLORS = ['#22d3ee', '#8b5cf6', '#34d399', '#f59e0b'];

  return (
    <DashboardShell
      pageTitle="Candidate Comparison"
      subtitle="Side-by-side anonymous evaluation sorted automatically by highest rule-based skill match."
      actions={
        <div className="flex items-center gap-3">
          <Select
            aria-label="Select role for comparison"
            value={job?.id || ''}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="w-64"
          >
            {state.jobs.map((j) => (
              <option key={j.id} value={j.id} className="bg-[#0B1224]">
                {j.title}
              </option>
            ))}
          </Select>
          <Button variant="secondary" onClick={() => navigate('blind-candidates')}>
            Edit Selection
          </Button>
        </div>
      }
    >
      {compared.length === 0 ? (
        <Card className="p-10 text-center space-y-3">
          <p className="text-slate-300 font-medium">No candidates queued for comparison yet.</p>
          <Button onClick={() => navigate('blind-candidates')}>Select Anonymous Candidates</Button>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Weighted Score Comparison</CardTitle>
              <CardDescription>
                Rule-based demo scoring engine comparing {compared.length} candidates against {job?.title}.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0D162C',
                      borderColor: 'rgba(255,255,255,0.14)',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  {compared.map((c, idx) => (
                    <Bar
                      key={c.stuId}
                      dataKey={c.view.anonymousId}
                      fill={COLORS[idx % COLORS.length]}
                      radius={[4, 4, 0, 0]}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="overflow-x-auto">
            <CardHeader>
              <CardTitle>Side-by-Side Matrix (Ranked by Skill Match)</CardTitle>
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm text-left min-w-[680px]">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400">
                    <th className="py-3 pr-4 font-medium w-44">Criterion</th>
                    {compared.map((c, idx) => (
                      <th key={c.stuId} className="py-3 px-4 font-medium">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-mono text-white text-sm">
                              #{idx + 1} · {c.view.anonymousId}
                            </p>
                            <p className="text-[11px] text-slate-500 font-normal">
                              {c.view.isRevealed && c.view.revealedIdentity
                                ? c.view.revealedIdentity.fullName
                                : 'Identity redacted'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleCompareStudent(c.stuId)}
                            className="text-xs text-slate-500 hover:text-rose-300 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  <tr>
                    <td className="py-3 pr-4 text-slate-400">Overall Match</td>
                    {compared.map((c) => (
                      <td key={c.stuId} className="py-3 px-4 font-mono text-lg font-semibold text-cyan-300 tabular-nums">
                        {c.match.overallScore}%
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-400">Technical Skills Score</td>
                    {compared.map((c) => (
                      <td key={c.stuId} className="py-3 px-4 font-mono text-white tabular-nums">
                        {c.match.technicalScore}/100
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-400">Verified Skills Count</td>
                    {compared.map((c) => (
                      <td key={c.stuId} className="py-3 px-4 font-mono text-white tabular-nums">
                        {c.view.verifiedSkillsCount}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-400">Project Quality Avg</td>
                    {compared.map((c) => (
                      <td key={c.stuId} className="py-3 px-4 font-mono text-white tabular-nums">
                        {c.projectAvg}/100 ({c.view.projects.length} projects)
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-400">Assessment Average</td>
                    {compared.map((c) => (
                      <td key={c.stuId} className="py-3 px-4 font-mono text-white tabular-nums">
                        {c.view.averageAssessmentScore}%
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-400">Certificates (Self-Uploaded)</td>
                    {compared.map((c) => (
                      <td key={c.stuId} className="py-3 px-4 font-mono text-white tabular-nums">
                        {c.view.certificates.length}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-400">Missing Skills</td>
                    {compared.map((c) => (
                      <td key={c.stuId} className="py-3 px-4 text-xs text-amber-300">
                        {c.match.missingSkills.length > 0 ? c.match.missingSkills.join(', ') : 'None'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-400">Matched Skills</td>
                    {compared.map((c) => (
                      <td key={c.stuId} className="py-3 px-4 text-xs text-emerald-300">
                        {c.match.matchedSkills.join(', ') || 'None'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
};
