import React, { useState } from 'react';
import { Plus, Trash2, Upload, ShieldCheck, Camera, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { SUPPORTED_LANGUAGES } from '../lib/i18n';
import { SupportedLanguage } from '../../src/types';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input, Label, Select, Textarea } from '../components/ui/input';
import { MediaFallback } from '../components/shared/MediaFallback';
import { generateId } from '../lib/utils';

export const StudentProfilePage: React.FC = () => {
  const { getCurrentStudent, updateStudentProfile, pushToast, setLanguage } = useAppStore();
  const student = getCurrentStudent();

  const [form, setForm] = useState({
    fullName: student?.fullName || '',
    email: student?.email || '',
    phone: student?.phone || '',
    city: student?.city || '',
    state: student?.state || '',
    degree: student?.degree || '',
    branch: student?.branch || '',
    college: student?.college || '',
    university: student?.university || '',
    graduationYear: String(student?.graduationYear || 2026),
    bio: student?.bio || '',
    softSkills: student?.softSkills.join(', ') || '',
    programmingLanguages: student?.programmingLanguages.join(', ') || '',
    preferredRoles: student?.preferredRoles.join(', ') || '',
    achievements: student?.achievements.join('\n') || '',
    githubUrl: student?.githubUrl || '',
    portfolioUrl: student?.portfolioUrl || '',
    preferredLanguage: (student?.preferredLanguage || 'en') as SupportedLanguage,
  });

  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillProf, setNewSkillProf] = useState(70);
  const [intRole, setIntRole] = useState('');
  const [intCompany, setIntCompany] = useState('');
  const [intDuration, setIntDuration] = useState('');
  const [intDesc, setIntDesc] = useState('');

  if (!student) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      pushToast('Full name required', 'Please enter your name before saving.', 'error');
      return;
    }
    updateStudentProfile(student.id, {
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      degree: form.degree.trim(),
      branch: form.branch.trim(),
      college: form.college.trim(),
      university: form.university.trim(),
      graduationYear: Number(form.graduationYear) || 2026,
      bio: form.bio.trim(),
      softSkills: form.softSkills.split(',').map((s) => s.trim()).filter(Boolean),
      programmingLanguages: form.programmingLanguages.split(',').map((s) => s.trim()).filter(Boolean),
      preferredRoles: form.preferredRoles.split(',').map((s) => s.trim()).filter(Boolean),
      achievements: form.achievements.split('\n').map((s) => s.trim()).filter(Boolean),
      githubUrl: form.githubUrl.trim(),
      portfolioUrl: form.portfolioUrl.trim(),
      preferredLanguage: form.preferredLanguage,
    });
    setLanguage(form.preferredLanguage);
  };

  const handleAddSkill = () => {
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    if (student.technicalSkills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      pushToast('Skill already listed', 'Update its proficiency via an assessment.', 'error');
      return;
    }
    updateStudentProfile(student.id, {
      technicalSkills: [
        ...student.technicalSkills,
        { name: trimmed, proficiency: newSkillProf, status: 'self-declared' },
      ],
    });
    setNewSkillName('');
  };

  const handleRemoveSkill = (skillName: string) => {
    updateStudentProfile(student.id, {
      technicalSkills: student.technicalSkills.filter((s) => s.name !== skillName),
    });
  };

  const handleAddInternship = () => {
    if (!intRole.trim() || !intCompany.trim()) {
      pushToast('Role and company required', undefined, 'error');
      return;
    }
    updateStudentProfile(student.id, {
      internships: [
        {
          id: generateId('int'),
          role: intRole.trim(),
          company: intCompany.trim(),
          duration: intDuration.trim() || '2026',
          description: intDesc.trim(),
        },
        ...student.internships,
      ],
    });
    setIntRole('');
    setIntCompany('');
    setIntDuration('');
    setIntDesc('');
  };

  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    updateStudentProfile(student.id, { resumeFileName: file.name });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('Invalid file type', 'Please select a PNG, JPG, or WebP image.', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      pushToast('Image too large', 'Please upload a photo smaller than 2 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateStudentProfile(student.id, { photoUrl: reader.result });
      }
    };
    reader.onerror = () => {
      pushToast('Upload failed', 'Could not read the selected image file.', 'error');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemovePhoto = () => {
    updateStudentProfile(student.id, { photoUrl: undefined });
  };

  return (
    <DashboardShell
      pageTitle="Candidate Profile"
      subtitle={`Anonymous ID ${student.anonymousId} · Personal fields are hidden from recruiters until you are shortlisted and revealed.`}
    >
      <div className="grid lg:grid-cols-12 gap-6">
        <form onSubmit={handleSave} className="lg:col-span-8 space-y-6">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="h-20 w-20 rounded-xl overflow-hidden border border-white/15 shrink-0 bg-[#080F20]">
                <MediaFallback
                  src={student.photoUrl}
                  alt={student.fullName}
                  className="h-full w-full object-cover"
                  fallbackLabel={student.anonymousId}
                />
              </div>
              <div className="flex-1 min-w-0">
                <CardTitle>Personal &amp; Contact Information</CardTitle>
                <CardDescription>
                  Your photo and personal details stay protected under blind recruitment until authorized reveal.
                </CardDescription>
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <label className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/8 hover:bg-white/14 px-3 text-xs font-medium text-white cursor-pointer transition-colors">
                    <Camera className="h-3.5 w-3.5 text-cyan-300" />
                    {student.photoUrl ? 'Change Photo' : 'Add Self Photo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={handlePhotoUpload}
                    />
                  </label>
                  {student.photoUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemovePhoto}
                      className="hover:text-rose-300"
                    >
                      <X className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  )}
                  <span className="text-[11px] text-slate-500">PNG/JPG/WebP, max 2 MB</span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="p-name">Full Name</Label>
                <Input id="p-name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="p-email">Email</Label>
                <Input id="p-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="p-phone">Phone Contact</Label>
                <Input id="p-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="p-lang">Preferred Language</Label>
                <Select
                  id="p-lang"
                  value={form.preferredLanguage}
                  onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value as SupportedLanguage })}
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code} className="bg-[#0B1224]">
                      {l.nativeName} ({l.englishName})
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="p-city">City</Label>
                <Input id="p-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="p-state">State</Label>
                <Input id="p-state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="p-bio">Short Technical Bio</Label>
                <Textarea id="p-bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Education Details</CardTitle>
              <CardDescription>
                College and university names are redacted during initial blind evaluation.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="p-degree">Degree / Course</Label>
                <Input id="p-degree" value={form.degree} onChange={(e) => setForm({ ...form, degree: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="p-branch">Branch / Specialization</Label>
                <Input id="p-branch" value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="p-college">College Name</Label>
                <Input id="p-college" value={form.college} onChange={(e) => setForm({ ...form, college: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="p-uni">University</Label>
                <Input id="p-uni" value={form.university} onChange={(e) => setForm({ ...form, university: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="p-year">Graduation Year</Label>
                <Input id="p-year" type="number" value={form.graduationYear} onChange={(e) => setForm({ ...form, graduationYear: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="p-roles">Preferred Roles (comma-separated)</Label>
                <Input id="p-roles" value={form.preferredRoles} onChange={(e) => setForm({ ...form, preferredRoles: e.target.value })} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Skills, Links &amp; Achievements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="p-langs">Programming Languages (comma-separated)</Label>
                <Input id="p-langs" value={form.programmingLanguages} onChange={(e) => setForm({ ...form, programmingLanguages: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="p-soft">Soft Skills (comma-separated)</Label>
                <Input id="p-soft" value={form.softSkills} onChange={(e) => setForm({ ...form, softSkills: e.target.value })} />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="p-gh">GitHub URL</Label>
                  <Input id="p-gh" value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="p-port">Portfolio URL</Label>
                  <Input id="p-port" value={form.portfolioUrl} onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })} />
                </div>
              </div>
              <div>
                <Label htmlFor="p-ach">Achievements (one per line)</Label>
                <Textarea id="p-ach" value={form.achievements} onChange={(e) => setForm({ ...form, achievements: e.target.value })} />
              </div>
              <div className="flex justify-end pt-2">
                <Button type="submit" size="lg">Save Profile</Button>
              </div>
            </CardContent>
          </Card>
        </form>

        {/* Right rail: technical skills + resume + internships */}
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Technical Skills</CardTitle>
              <CardDescription>Verified skills come strictly from platform assessments.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2.5">
                {student.technicalSkills.map((sk) => (
                  <div key={sk.name} className="flex items-center justify-between gap-2 pb-2 border-b border-white/8 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-white">{sk.name}</p>
                      <p className={`text-xs ${sk.status === 'verified' ? 'text-cyan-300' : 'text-slate-400'}`}>
                        {sk.status === 'verified' ? 'Verified by assessment' : 'Self-declared'} ·{' '}
                        <span className="font-mono tabular-nums">{sk.proficiency}%</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(sk.name)}
                      aria-label={`Remove ${sk.name}`}
                      className="text-slate-500 hover:text-rose-400 cursor-pointer p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-white/10 space-y-2.5">
                <Input
                  placeholder="Add skill (e.g. Docker)"
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                />
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Self-rated proficiency</span>
                  <span className="font-mono text-white tabular-nums">{newSkillProf}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={newSkillProf}
                  onChange={(e) => setNewSkillProf(Number(e.target.value))}
                  className="w-full accent-violet-500"
                />
                <Button type="button" variant="secondary" size="sm" className="w-full" onClick={handleAddSkill}>
                  <Plus className="h-4 w-4" />
                  Add Self-Declared Skill
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Resume Upload</CardTitle>
              <CardDescription>Stored locally in your browser; redacted before identity reveal.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {student.resumeFileName ? (
                <div className="rounded-lg border border-white/10 bg-[#080F20] px-3 py-2.5 flex items-center gap-2 text-xs text-slate-200">
                  <ShieldCheck className="h-4 w-4 text-cyan-300 shrink-0" />
                  <span className="truncate">{student.resumeFileName}</span>
                </div>
              ) : (
                <p className="text-xs text-slate-400">No resume attached yet.</p>
              )}
              <label className="inline-flex w-full h-10 items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/6 hover:bg-white/12 text-xs font-medium text-white cursor-pointer transition-colors">
                <Upload className="h-4 w-4" />
                Attach PDF / DOCX Resume
                <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={handleResumeUpload} />
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Internship Experience</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {student.internships.map((int) => (
                <div key={int.id} className="pb-2.5 border-b border-white/8 last:border-0 text-xs">
                  <p className="font-medium text-white">{int.role}</p>
                  <p className="text-cyan-300">{int.company} · {int.duration}</p>
                  <p className="text-slate-400 mt-1">{int.description}</p>
                </div>
              ))}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <Input placeholder="Role title" value={intRole} onChange={(e) => setIntRole(e.target.value)} />
                <Input placeholder="Company" value={intCompany} onChange={(e) => setIntCompany(e.target.value)} />
                <Input placeholder="Duration (e.g. May–Jul 2026)" value={intDuration} onChange={(e) => setIntDuration(e.target.value)} />
                <Textarea placeholder="Impact summary" className="min-h-[64px]" value={intDesc} onChange={(e) => setIntDesc(e.target.value)} />
                <Button type="button" variant="secondary" size="sm" className="w-full" onClick={handleAddInternship}>
                  <Plus className="h-4 w-4" />
                  Add Experience
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
};
