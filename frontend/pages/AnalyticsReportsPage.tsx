import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Download } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { calculateSkillMatch } from '../lib/matching';
import { exportToCsv } from '../lib/utils';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';

const PIE_COLORS = ['#7c3aed', '#22d3ee', '#34d399', '#f59e0b', '#ec4899'];

export const AnalyticsReportsPage: React.FC = () => {
  const { state, pushToast } = useAppStore();

  const demandedSkills = useMemo(() => {
    const counts: Record<string, number> = {};
    state.jobs.forEach((j) => {
      j.requiredSkills.forEach((s) => {
        counts[s] = (counts[s] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .map(([skill, demand]) => ({ skill, demand }))
      .sort((a, b) => b.demand - a.demand)
      .slice(0, 8);
  }, [state.jobs]);

  const candidateSkillDist = useMemo(() => {
    const counts: Record<string, { skill: string; verified: number; declared: number }> = {};
    state.students.forEach((stu) => {
      stu.technicalSkills.forEach((sk) => {
        if (!counts[sk.name]) counts[sk.name] = { skill: sk.name, verified: 0, declared: 0 };
        if (sk.status === 'verified') counts[sk.name].verified += 1;
        else counts[sk.name].declared += 1;
      });
    });
    return Object.values(counts)
      .sort((a, b) => b.verified + b.declared - (a.verified + a.declared))
      .slice(0, 8);
  }, [state.students]);

  const jobCategories = useMemo(() => {
    const counts: Record<string, number> = {};
    state.jobs.forEach((j) => {
      counts[j.jobType] = (counts[j.jobType] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [state.jobs]);

  const stats = useMemo(() => {
    const totalApps = state.applications.length;
    const shortlisted = state.applications.filter(
      (a) => a.status === 'shortlisted' || a.status === 'interview'
    ).length;
    const shortlistingRate = totalApps > 0 ? Math.round((shortlisted / totalApps) * 100) : 0;

    const scores = state.applications.map((a) => {
      const s = state.students.find((st) => st.id === a.studentId);
      const j = state.jobs.find((jb) => jb.id === a.jobId);
      return s && j ? calculateSkillMatch(s, j).overallScore : 0;
    });
    const avgMatch =
      scores.length > 0 ? Math.round(scores.reduce((sum, v) => sum + v, 0) / scores.length) : 0;

    return { totalApps, shortlisted, shortlistingRate, avgMatch };
  }, [state.applications, state.students, state.jobs]);

  const monthlyTrends = useMemo(() => {
    const map = new Map<string, { month: string; applications: number; shortlisted: number; scoreSum: number; count: number }>();
    state.applications.forEach((a) => {
      const label = new Date(a.appliedAt).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      const existing = map.get(label) ?? { month: label, applications: 0, shortlisted: 0, scoreSum: 0, count: 0 };
      existing.applications += 1;
      if (a.status === 'shortlisted' || a.status === 'interview') existing.shortlisted += 1;
      const stu = state.students.find((s) => s.id === a.studentId);
      const job = state.jobs.find((j) => j.id === a.jobId);
      if (stu && job) {
        existing.scoreSum += calculateSkillMatch(stu, job).overallScore;
        existing.count += 1;
      }
      map.set(label, existing);
    });
    return Array.from(map.values()).map((entry) => ({
      month: entry.month,
      applications: entry.applications,
      shortlisted: entry.shortlisted,
      avgMatch: entry.count > 0 ? Math.round(entry.scoreSum / entry.count) : 0,
    }));
  }, [state.applications, state.students, state.jobs]);

  const handleExport = () => {
    const rows = state.applications.map((a) => {
      const s = state.students.find((st) => st.id === a.studentId);
      const j = state.jobs.find((jb) => jb.id === a.jobId);
      const match = s && j ? calculateSkillMatch(s, j).overallScore : 0;
      return {
        ApplicationID: a.id,
        AnonymousID: s?.anonymousId || a.studentId,
        Role: j?.title || a.jobId,
        Company: j?.companyName || '',
        Type: j?.jobType || '',
        DemoMatchScore: match,
        Status: a.status,
        IdentityRevealed: a.identityRevealed,
        AppliedAt: a.appliedAt,
      };
    });
    exportToCsv('kaushlify-recruitment-report.csv', rows);
    pushToast('Report exported', 'Downloaded kaushlify-recruitment-report.csv.', 'success');
  };

  return (
    <DashboardShell
      pageTitle="Analytics & Reports"
      subtitle="Live metrics computed strictly from real platform records."
      actions={
        <Button onClick={handleExport}>
          <Download className="h-4 w-4" />
          Export CSV Report
        </Button>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className="p-5">
          <p className="text-xs text-slate-400">Total Applications</p>
          <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {stats.totalApps}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-400">Shortlisted</p>
          <p className="font-mono text-2xl font-semibold text-cyan-300 tabular-nums mt-1">
            {stats.shortlisted}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-400">Shortlisting Rate</p>
          <p className="font-mono text-2xl font-semibold text-violet-300 tabular-nums mt-1">
            {stats.shortlistingRate}%
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-400">Average Skill Match</p>
          <p className="font-mono text-2xl font-semibold text-emerald-300 tabular-nums mt-1">
            {stats.avgMatch}%
          </p>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Most Demanded Skills</CardTitle>
            <CardDescription>Frequency across open job postings</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px] flex items-center justify-center">
            {demandedSkills.length === 0 ? (
              <p className="text-sm text-slate-400">Publish opportunities to view skill demand.</p>
            ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={demandedSkills} margin={{ top: 6, right: 12, left: -18, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="skill" tick={{ fill: '#94a3b8', fontSize: 11 }} angle={-18} textAnchor="end" />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0D162C', borderColor: 'rgba(255,255,255,0.14)', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="demand" name="Open Roles" fill="#7c3aed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Candidate Skill Distribution</CardTitle>
            <CardDescription>Verified assessments vs self-declared skills</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px] flex items-center justify-center">
            {candidateSkillDist.length === 0 ? (
              <p className="text-sm text-slate-400">No candidate skills recorded yet.</p>
            ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={candidateSkillDist} margin={{ top: 6, right: 12, left: -18, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="skill" tick={{ fill: '#94a3b8', fontSize: 11 }} angle={-18} textAnchor="end" />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0D162C', borderColor: 'rgba(255,255,255,0.14)', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="verified" name="Verified" stackId="a" fill="#22d3ee" />
                <Bar dataKey="declared" name="Self-declared" stackId="a" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Monthly Recruitment Trends</CardTitle>
            <CardDescription>Live applications, shortlists, and average match score by month</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px] flex items-center justify-center">
            {monthlyTrends.length === 0 ? (
              <p className="text-sm text-slate-400">Submit applications to generate trend data.</p>
            ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrends} margin={{ top: 6, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0D162C', borderColor: 'rgba(255,255,255,0.14)', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="applications" name="Applications" stroke="#8b5cf6" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="shortlisted" name="Shortlisted" stroke="#22d3ee" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="avgMatch" name="Avg Match %" stroke="#34d399" strokeWidth={2} dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Opportunity Categories</CardTitle>
            <CardDescription>Mix of internships, fresher roles, projects, competitions, and freelance briefs</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px] flex items-center justify-center">
            {jobCategories.length === 0 ? (
              <p className="text-sm text-slate-400">No opportunities published yet.</p>
            ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={jobCategories}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={92}
                  innerRadius={52}
                  paddingAngle={3}
                  label={({ name, value }) => `${name} (${value})`}
                >
                  {jobCategories.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0D162C', borderColor: 'rgba(255,255,255,0.14)', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
};
