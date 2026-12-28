import React, { useState } from 'react';
import { FolderPlus, Trash2, Upload, FileText } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input, Label, Textarea } from '../components/ui/input';

export const ProjectsCertsPage: React.FC = () => {
  const { getCurrentStudent, addProject, deleteProject, addCertificate, deleteCertificate, pushToast } =
    useAppStore();
  const student = getCurrentStudent();

  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projSkills, setProjSkills] = useState('');
  const [projRepo, setProjRepo] = useState('');
  const [projNote, setProjNote] = useState('');

  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certDate, setCertDate] = useState('2026-11-01');
  const [certSkills, setCertSkills] = useState('');
  const [certFileName, setCertFileName] = useState('');

  if (!student) return null;

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim() || !projDesc.trim()) {
      pushToast('Project title and description required', undefined, 'error');
      return;
    }
    const skillsArr = projSkills.split(',').map((s) => s.trim()).filter(Boolean);
    const qualityScore = Math.min(96, 68 + skillsArr.length * 5 + (projRepo ? 8 : 0) + (projNote ? 5 : 0));
    addProject(student.id, {
      title: projTitle.trim(),
      description: projDesc.trim(),
      skills: skillsArr.length ? skillsArr : ['Web Development'],
      repoUrl: projRepo.trim() || undefined,
      evidenceNote: projNote.trim() || undefined,
      qualityScore,
    });
    setProjTitle('');
    setProjDesc('');
    setProjSkills('');
    setProjRepo('');
    setProjNote('');
  };

  const handleAddCertificate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certTitle.trim() || !certIssuer.trim()) {
      pushToast('Certificate title and issuer required', undefined, 'error');
      return;
    }
    addCertificate(student.id, {
      title: certTitle.trim(),
      issuer: certIssuer.trim(),
      issueDate: certDate,
      skills: certSkills.split(',').map((s) => s.trim()).filter(Boolean),
      fileName: certFileName || undefined,
    });
    setCertTitle('');
    setCertIssuer('');
    setCertSkills('');
    setCertFileName('');
  };

  return (
    <DashboardShell
      pageTitle="Projects & Supporting Certificates"
      subtitle="Project evidence drives 25% of default matching scores. Uploaded documents are honestly labeled as self-uploaded, not independently verified."
    >
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Projects column */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Submit Project Evidence</CardTitle>
              <CardDescription>
                Repository URLs are stripped during blind evaluation so usernames cannot reveal identity.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddProject} className="space-y-3.5">
                <div>
                  <Label htmlFor="pr-title">Project Title</Label>
                  <Input id="pr-title" placeholder="e.g. Rural Telehealth Scheduler" value={projTitle} onChange={(e) => setProjTitle(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="pr-desc">Description &amp; Impact</Label>
                  <Textarea id="pr-desc" placeholder="Describe architecture, problem solved, and measurable outcome" value={projDesc} onChange={(e) => setProjDesc(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="pr-skills">Technologies Used (comma-separated)</Label>
                  <Input id="pr-skills" placeholder="React, Python, SQL" value={projSkills} onChange={(e) => setProjSkills(e.target.value)} />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="pr-repo">Repository URL (optional)</Label>
                    <Input id="pr-repo" placeholder="https://github.com/..." value={projRepo} onChange={(e) => setProjRepo(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="pr-note">Evidence Note (optional)</Label>
                    <Input id="pr-note" placeholder="e.g. 90% test coverage" value={projNote} onChange={(e) => setProjNote(e.target.value)} />
                  </div>
                </div>
                <Button type="submit" className="w-full">
                  <FolderPlus className="h-4 w-4" />
                  Add Project Evidence
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Published Projects ({student.projects.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {student.projects.length === 0 ? (
                <p className="text-sm text-slate-400">No projects submitted yet.</p>
              ) : (
                student.projects.map((p) => (
                  <div key={p.id} className="pb-4 border-b border-white/8 last:border-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-white">{p.title}</p>
                        <p className="text-xs text-cyan-300 mt-0.5">
                          {p.skills.join(' · ')} <span aria-hidden="true">·</span> Evidence score:{' '}
                          <span className="font-mono tabular-nums">{p.qualityScore}/100</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Delete ${p.title}`}
                        onClick={() => deleteProject(student.id, p.id)}
                        className="text-slate-500 hover:text-rose-400 cursor-pointer p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-sm text-slate-400 mt-2">{p.description}</p>
                    {p.evidenceNote && <p className="text-xs text-slate-500 mt-1">Note: {p.evidenceNote}</p>}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Certificates column */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Upload Certificates &amp; Documents</CardTitle>
              <CardDescription>
                Important: Documents are stored as self-uploaded evidence only. KAUSHLIFY does not
                claim third-party issuer verification.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddCertificate} className="space-y-3.5">
                <div>
                  <Label htmlFor="c-title">Certificate Title</Label>
                  <Input id="c-title" placeholder="e.g. SQL Query Optimization" value={certTitle} onChange={(e) => setCertTitle(e.target.value)} />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="c-issuer">Issuing Organization</Label>
                    <Input id="c-issuer" placeholder="e.g. Coursera / NPTEL" value={certIssuer} onChange={(e) => setCertIssuer(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="c-date">Issue Date</Label>
                    <Input id="c-date" type="date" value={certDate} onChange={(e) => setCertDate(e.target.value)} />
                  </div>
                </div>
                <div>
                  <Label htmlFor="c-skills">Related Skills (comma-separated)</Label>
                  <Input id="c-skills" placeholder="SQL, Python" value={certSkills} onChange={(e) => setCertSkills(e.target.value)} />
                </div>
                <label className="flex h-11 items-center justify-center gap-2 rounded-lg border border-dashed border-white/20 bg-[#080F20] px-3 text-xs text-slate-300 hover:border-cyan-400/50 cursor-pointer">
                  <Upload className="h-4 w-4 text-cyan-300" />
                  <span>{certFileName || 'Attach supporting PDF / PNG / JPG (demo metadata)'}</span>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    className="hidden"
                    onChange={(e) => setCertFileName(e.target.files?.[0]?.name || '')}
                  />
                </label>
                <Button type="submit" variant="secondary" className="w-full">
                  <FileText className="h-4 w-4" />
                  Attach Certificate
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Uploaded Documents ({student.certificates.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5">
              {student.certificates.length === 0 ? (
                <p className="text-sm text-slate-400">No certificates uploaded yet.</p>
              ) : (
                student.certificates.map((c) => (
                  <div key={c.id} className="pb-3.5 border-b border-white/8 last:border-0 flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-white text-sm">{c.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {c.issuer} · {c.issueDate}
                      </p>
                      <p className="text-xs text-amber-300 mt-1">
                        Self-uploaded (not independently verified)
                      </p>
                      {c.fileName && <p className="text-[11px] text-slate-500 mt-0.5">File: {c.fileName}</p>}
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${c.title}`}
                      onClick={() => deleteCertificate(student.id, c.id)}
                      className="text-slate-500 hover:text-rose-400 cursor-pointer p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
};
