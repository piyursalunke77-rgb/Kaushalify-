import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { DEFAULT_MATCH_WEIGHTS } from '../lib/matching';
import { ExperienceLevel, JobOpportunity, JobType, WorkMode } from '../types';
import { formatCurrencyINR } from '../lib/utils';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input, Label, Select, Textarea } from '../components/ui/input';
import { Dialog } from '../components/ui/dialog';

export const ManageJobsPage: React.FC = () => {
  const { state, getCurrentRecruiter, createJob, updateJob, deleteJob, pushToast, navigate } =
    useAppStore();
  const recruiter = getCurrentRecruiter();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    companyName: recruiter?.companyName || 'RazorStack Technologies',
    description: '',
    requiredSkills: 'React, JavaScript, SQL',
    minProficiency: 75,
    requiredEducation: '',
    experienceLevel: 'Fresher (0 yrs)' as ExperienceLevel,
    location: 'Bengaluru, Karnataka',
    workMode: 'Remote' as WorkMode,
    jobType: 'Internship' as JobType,
    salaryMin: 25000,
    salaryMax: 35000,
    salaryPeriod: 'month' as JobOpportunity['salaryPeriod'],
    deadline: '2027-02-28',
    vacancies: 3,
    weights: { ...DEFAULT_MATCH_WEIGHTS },
  });

  const visibleJobs =
    state.currentUser?.role === 'recruiter' && recruiter
      ? state.jobs.filter((j) => j.recruiterId === recruiter.id)
      : state.jobs;

  const openCreate = () => {
    setEditingJobId(null);
    setForm({
      title: '',
      companyName: recruiter?.companyName || 'RazorStack Technologies',
      description: '',
      requiredSkills: 'React, JavaScript, SQL',
      minProficiency: 75,
      requiredEducation: '',
      experienceLevel: 'Fresher (0 yrs)',
      location: 'Bengaluru, Karnataka',
      workMode: 'Remote',
      jobType: 'Internship',
      salaryMin: 25000,
      salaryMax: 35000,
      salaryPeriod: 'month',
      deadline: '2027-02-28',
      vacancies: 3,
      weights: { ...DEFAULT_MATCH_WEIGHTS },
    });
    setModalOpen(true);
  };

  const openEdit = (job: JobOpportunity) => {
    setEditingJobId(job.id);
    setForm({
      title: job.title,
      companyName: job.companyName,
      description: job.description,
      requiredSkills: job.requiredSkills.join(', '),
      minProficiency: job.minProficiency,
      requiredEducation: job.requiredEducation || '',
      experienceLevel: job.experienceLevel,
      location: job.location,
      workMode: job.workMode,
      jobType: job.jobType,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      salaryPeriod: job.salaryPeriod,
      deadline: job.deadline,
      vacancies: job.vacancies,
      weights: { ...job.weights },
    });
    setModalOpen(true);
  };

  const weightTotal =
    form.weights.technicalSkills +
    form.weights.projectEvidence +
    form.weights.assessmentPerformance +
    form.weights.certifications +
    form.weights.experience;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.companyName.trim() || !form.description.trim()) {
      pushToast('Missing required fields', 'Provide title, company, and description.', 'error');
      return;
    }
    const skills = form.requiredSkills.split(',').map((s) => s.trim()).filter(Boolean);
    if (skills.length === 0) {
      pushToast('Add at least one required skill', undefined, 'error');
      return;
    }
    const skillImportance: Record<string, 'core' | 'high' | 'medium'> = {};
    skills.forEach((sk, idx) => {
      skillImportance[sk] = idx === 0 ? 'core' : idx === 1 ? 'high' : 'medium';
    });

    const payload = {
      recruiterId: recruiter?.id || 'rec_1',
      companyName: form.companyName.trim(),
      title: form.title.trim(),
      description: form.description.trim(),
      requiredSkills: skills,
      skillImportance,
      minProficiency: Number(form.minProficiency) || 70,
      requiredEducation: form.requiredEducation.trim() || undefined,
      experienceLevel: form.experienceLevel,
      location: form.location.trim(),
      workMode: form.workMode,
      jobType: form.jobType,
      salaryMin: Number(form.salaryMin) || 0,
      salaryMax: Number(form.salaryMax) || 0,
      salaryPeriod: form.salaryPeriod,
      deadline: form.deadline,
      vacancies: Number(form.vacancies) || 1,
      weights: { ...form.weights },
    };

    if (editingJobId) {
      updateJob(editingJobId, payload);
    } else {
      createJob(payload);
    }
    setModalOpen(false);
  };

  return (
    <DashboardShell
      pageTitle="Job Posting & Management"
      subtitle="Create, edit, or delete opportunities and customize rule-based matching weights per role."
      actions={
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Create Opportunity
        </Button>
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Published Opportunities ({visibleJobs.length})</CardTitle>
          <CardDescription>
            Every weight configuration dynamically updates blind candidate rankings.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {visibleJobs.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-slate-300">No job postings yet.</p>
              <Button onClick={openCreate}>Create First Opportunity</Button>
            </div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-3 pr-4 font-medium">Role &amp; Company</th>
                  <th className="py-3 pr-4 font-medium">Type</th>
                  <th className="py-3 pr-4 font-medium">Skills</th>
                  <th className="py-3 pr-4 font-medium">Weights (T/P/A/C/E)</th>
                  <th className="py-3 pr-4 font-medium">Applicants</th>
                  <th className="py-3 pr-4 font-medium">Compensation</th>
                  <th className="py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {visibleJobs.map((job) => {
                  const count = state.applications.filter((a) => a.jobId === job.id).length;
                  return (
                    <tr key={job.id} className="hover:bg-white/[0.03]">
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-white">{job.title}</p>
                        <p className="text-xs text-slate-400">{job.companyName} · {job.workMode}</p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-300">{job.jobType}</td>
                      <td className="py-3.5 pr-4 text-xs text-cyan-300 max-w-[180px] truncate">
                        {job.requiredSkills.join(', ')}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-slate-300 tabular-nums">
                        {job.weights.technicalSkills}/{job.weights.projectEvidence}/
                        {job.weights.assessmentPerformance}/{job.weights.certifications}/
                        {job.weights.experience}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-sm text-white tabular-nums">
                        <button
                          type="button"
                          onClick={() => navigate('blind-candidates')}
                          className="hover:text-cyan-300 cursor-pointer"
                        >
                          {count}
                        </button>
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-slate-200 tabular-nums">
                        {formatCurrencyINR(job.salaryMin)}–{formatCurrencyINR(job.salaryMax)}/{job.salaryPeriod}
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button variant="ghost" size="icon" aria-label={`Edit ${job.title}`} onClick={() => openEdit(job)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${job.title}`}
                            className="hover:text-rose-300"
                            onClick={() => deleteJob(job.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingJobId ? 'Edit Opportunity' : 'Create New Opportunity'}
        description="Configure required skills and transparent rule-based scoring weights."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="j-title">Job Title</Label>
              <Input id="j-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Backend Intern (Python)" />
            </div>
            <div>
              <Label htmlFor="j-company">Company Name</Label>
              <Input id="j-company" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
            </div>
          </div>

          <div>
            <Label htmlFor="j-desc">Description</Label>
            <Textarea id="j-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Outline core deliverables and why this role evaluates blindly." />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="j-skills">Required Skills (comma-separated)</Label>
              <Input id="j-skills" value={form.requiredSkills} onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="j-edu">Required Education (optional)</Label>
              <Input id="j-edu" value={form.requiredEducation} onChange={(e) => setForm({ ...form, requiredEducation: e.target.value })} placeholder="Leave blank for skill-only" />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="j-type">Opportunity Type</Label>
              <Select id="j-type" value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value as JobType })}>
                {['Internship', 'Full-Time Fresher', 'Project', 'Competition', 'Freelance'].map((jt) => (
                  <option key={jt} value={jt} className="bg-[#0B1224]">{jt}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="j-mode">Work Mode</Label>
              <Select id="j-mode" value={form.workMode} onChange={(e) => setForm({ ...form, workMode: e.target.value as WorkMode })}>
                {['Remote', 'Hybrid', 'On-site'].map((wm) => (
                  <option key={wm} value={wm} className="bg-[#0B1224]">{wm}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="j-exp">Experience</Label>
              <Select id="j-exp" value={form.experienceLevel} onChange={(e) => setForm({ ...form, experienceLevel: e.target.value as ExperienceLevel })}>
                {['Fresher (0 yrs)', 'Beginner (0-1 yr)', 'Intermediate (1-2 yrs)'].map((ex) => (
                  <option key={ex} value={ex} className="bg-[#0B1224]">{ex}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <div>
              <Label htmlFor="j-loc">Location</Label>
              <Input id="j-loc" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="j-smin">Min ₹</Label>
              <Input id="j-smin" type="number" value={form.salaryMin} onChange={(e) => setForm({ ...form, salaryMin: Number(e.target.value) })} />
            </div>
            <div>
              <Label htmlFor="j-smax">Max ₹</Label>
              <Input id="j-smax" type="number" value={form.salaryMax} onChange={(e) => setForm({ ...form, salaryMax: Number(e.target.value) })} />
            </div>
            <div>
              <Label htmlFor="j-per">Period</Label>
              <Select id="j-per" value={form.salaryPeriod} onChange={(e) => setForm({ ...form, salaryPeriod: e.target.value as JobOpportunity['salaryPeriod'] })}>
                <option value="month" className="bg-[#0B1224]">Month</option>
                <option value="year" className="bg-[#0B1224]">Year</option>
                <option value="project" className="bg-[#0B1224]">Project</option>
                <option value="prize" className="bg-[#0B1224]">Prize</option>
              </Select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="j-prof">Min Proficiency %</Label>
              <Input id="j-prof" type="number" min={30} max={100} value={form.minProficiency} onChange={(e) => setForm({ ...form, minProficiency: Number(e.target.value) })} />
            </div>
            <div>
              <Label htmlFor="j-dead">Deadline</Label>
              <Input id="j-dead" type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="j-vac">Vacancies</Label>
              <Input id="j-vac" type="number" min={1} value={form.vacancies} onChange={(e) => setForm({ ...form, vacancies: Number(e.target.value) })} />
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#080F20] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">Configurable Matching Weights</span>
              <span className={`font-mono tabular-nums ${weightTotal === 100 ? 'text-cyan-300' : 'text-amber-300'}`}>
                Sum: {weightTotal}% (auto-normalized)
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {(
                [
                  ['technicalSkills', 'Skills'],
                  ['projectEvidence', 'Projects'],
                  ['assessmentPerformance', 'Assessments'],
                  ['certifications', 'Certs'],
                  ['experience', 'Experience'],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <Label htmlFor={`w-${key}`}>{label} %</Label>
                  <Input
                    id={`w-${key}`}
                    type="number"
                    min={0}
                    max={100}
                    value={form.weights[key]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        weights: { ...form.weights, [key]: Number(e.target.value) || 0 },
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingJobId ? 'Save Changes' : 'Publish Opportunity'}</Button>
          </div>
        </form>
      </Dialog>
    </DashboardShell>
  );
};
