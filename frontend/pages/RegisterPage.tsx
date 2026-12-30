import React, { useState } from 'react';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { MAX_ADMIN_ACCOUNTS, useAppStore } from '../store/useAppStore';
import { SUPPORTED_LANGUAGES } from '../lib/i18n';
import { SupportedLanguage, UserRole } from '../../src/types';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { Button } from '../components/ui/button';
import { Input, Label, Select } from '../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { cn } from '../lib/utils';

export const RegisterPage: React.FC = () => {
  const { register, navigate, state } = useAppStore();
  const [role, setRole] = useState<UserRole>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>(state.language);
  const [companyName, setCompanyName] = useState('');
  const [designation, setDesignation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const adminCount = Math.max(
    state.publicStats.adminCount,
    state.registeredUsers.filter((u) => u.role === 'admin').length
  );
  const adminLimitReached = adminCount >= MAX_ADMIN_ACCOUNTS;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (role === 'admin' && adminLimitReached) {
      setError(`Maximum limit of ${MAX_ADMIN_ACCOUNTS} administrator accounts has been reached.`);
      return;
    }
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (role === 'recruiter' && (!companyName.trim() || !designation.trim())) {
      setError('Please provide both your company name and designation.');
      return;
    }

    setSubmitting(true);
    const res = await register({
      role,
      name,
      email,
      password,
      preferredLanguage,
      companyName,
      designation,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Could not complete registration.');
    }
  };

  const roleLabel =
    role === 'student' ? 'Candidate' : role === 'recruiter' ? 'Recruiter' : 'Administrator';

  return (
    <div className="min-h-screen flex flex-col hero-mesh">
      <PublicHeader />
      <main className="flex-1 mx-auto max-w-xl w-full px-4 sm:px-6 py-12 lg:py-16">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Create your KAUSHLIFY account</CardTitle>
            <CardDescription>
              Join as a candidate, recruiter, or administrator ({adminCount}/{MAX_ADMIN_ACCOUNTS} admin slots used).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Role selection */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#080F20] border border-white/10 mb-6">
              {(
                [
                  { id: 'student', label: 'Candidate' },
                  { id: 'recruiter', label: 'Recruiter' },
                  { id: 'admin', label: 'Admin' },
                ] as const
              ).map((opt) => {
                const disabledAdmin = opt.id === 'admin' && adminLimitReached;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabledAdmin}
                    onClick={() => {
                      setRole(opt.id);
                      setError(null);
                    }}
                    className={cn(
                      'h-10 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
                      role === opt.id
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    )}
                  >
                    {opt.id === 'admin' ? `Admin (${adminCount}/${MAX_ADMIN_ACCOUNTS})` : opt.label}
                  </button>
                );
              })}
            </div>

            {role === 'admin' && (
              <p className="mb-4 text-xs text-cyan-200 bg-cyan-500/10 border border-cyan-400/25 rounded-lg px-3 py-2">
                {adminLimitReached
                  ? `All ${MAX_ADMIN_ACCOUNTS} administrator slots are occupied.`
                  : `${MAX_ADMIN_ACCOUNTS - adminCount} of ${MAX_ADMIN_ACCOUNTS} administrator slots remaining.`}
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <Label htmlFor="reg-name">Full Name</Label>
                <Input
                  id="reg-name"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              {role === 'recruiter' && (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="reg-company">Company Name</Label>
                    <Input
                      id="reg-company"
                      placeholder="Your company name"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="reg-designation">Designation</Label>
                    <Input
                      id="reg-designation"
                      placeholder="e.g. Engineering Manager"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="reg-email">Email Address</Label>
                <Input
                  id="reg-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="reg-password">Password</Label>
                <div className="relative">
                  <Input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-11"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <Label htmlFor="reg-lang">Preferred Language</Label>
                <Select
                  id="reg-lang"
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as SupportedLanguage)}
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code} className="bg-[#0B1224]">
                      {l.nativeName} ({l.englishName})
                    </option>
                  ))}
                </Select>
              </div>

              {error && (
                <p role="alert" className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={submitting || (role === 'admin' && adminLimitReached)}
              >
                {submitting ? 'Creating account...' : `Create ${roleLabel} Account`}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-400">
              Already registered?{' '}
              <button
                type="button"
                onClick={() => navigate('login')}
                className="text-cyan-300 hover:text-cyan-200 font-medium cursor-pointer"
              >
                Sign in
              </button>
            </p>
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
};
