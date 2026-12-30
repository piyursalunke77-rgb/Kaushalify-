import React from 'react';
import { useAppStore } from '../store/useAppStore';
import { calculateSkillMatch } from '../lib/matching';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';

export const StudentApplicationsPage: React.FC = () => {
  const { state, getCurrentStudent, navigate } = useAppStore();
  const student = getCurrentStudent();
  if (!student) return null;

  const myApps = state.applications
    .filter((a) => a.studentId === student.id)
    .map((app) => {
      const job = state.jobs.find((j) => j.id === app.jobId);
      return { app, job, match: job ? calculateSkillMatch(student, job) : null };
    })
    .filter((item) => Boolean(item.job));

  return (
    <DashboardShell
      pageTitle="My Applications"
      subtitle={`Track every anonymous submission for ${student.anonymousId} and see if a recruiter revealed your identity after shortlisting.`}
      actions={
        <Button onClick={() => navigate('opportunities')}>Browse More Roles</Button>
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Submitted Opportunities ({myApps.length})</CardTitle>
          <CardDescription>
            Status updates appear immediately as recruiters evaluate blind candidate profiles.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {myApps.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-slate-300 font-medium">You have not applied to any opportunities yet.</p>
              <Button variant="secondary" onClick={() => navigate('opportunities')}>Explore Opportunities</Button>
            </div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-3 pr-4 font-medium">Opportunity</th>
                  <th className="py-3 pr-4 font-medium">Type</th>
                  <th className="py-3 pr-4 font-medium">Match</th>
                  <th className="py-3 pr-4 font-medium">Status</th>
                  <th className="py-3 pr-4 font-medium">Identity</th>
                  <th className="py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {myApps.map(({ app, job, match }) => (
                  <tr key={app.id} className="hover:bg-white/[0.03]">
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-white">{job!.title}</p>
                      <p className="text-xs text-slate-400">{job!.companyName}</p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-300">{job!.jobType}</td>
                    <td className="py-3.5 pr-4 font-mono tabular-nums text-cyan-300 font-semibold">
                      {match?.overallScore ?? 0}%
                    </td>
                    <td className="py-3.5 pr-4 text-xs capitalize text-slate-200">
                      {app.status.replace('-', ' ')}
                    </td>
                    <td className="py-3.5 pr-4 text-xs">
                      {app.identityRevealed ? (
                        <span className="text-amber-300">Revealed after shortlist</span>
                      ) : (
                        <span className="text-emerald-300">Anonymous ({student.anonymousId})</span>
                      )}
                    </td>
                    <td className="py-3.5 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => navigate('job-details', { jobId: job!.id })}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </DashboardShell>
  );
};
