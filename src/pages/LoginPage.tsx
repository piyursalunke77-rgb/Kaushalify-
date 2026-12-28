import React, { useState } from 'react';
import { Eye, EyeOff, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { DEMO_ACCOUNTS } from '../data/seedData';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { Button } from '../components/ui/button';
import { Input, Label } from '../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';

export const LoginPage: React.FC = () => {
  const { login, navigate } = useAppStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    const result = login(email, password);
    if (!result.ok) {
      setError(result.error || 'Unable to sign in.');
    }
  };

  const quickLogin = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    const result = login(demoEmail, demoPassword);
    if (!result.ok) {
      setError(result.error || 'Unable to sign in.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col hero-mesh">
      <PublicHeader />
      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="text-2xl">Sign in to KAUSHLIFY</CardTitle>
              <CardDescription>
                Access your Student, Recruiter, or Administrator workspace.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                  <Label htmlFor="login-email">Email Address</Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />
                </div>

                <div>
                  <Label htmlFor="login-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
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

                {error && (
                  <p role="alert" className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <Button type="submit" className="w-full" size="lg">
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>

              <p className="mt-6 text-center text-sm text-slate-400">
                New to KAUSHLIFY?{' '}
                <button
                  type="button"
                  onClick={() => navigate('register')}
                  className="text-cyan-300 hover:text-cyan-200 font-medium cursor-pointer"
                >
                  Create an account
                </button>
              </p>
            </CardContent>
          </Card>

          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-2 text-cyan-300 text-sm font-medium">
              <ShieldCheck className="h-4 w-4" />
              <span>Demo Accounts (One-Click Sign In)</span>
            </div>
            <p className="text-sm text-slate-400">
              Use any pre-seeded role below to explore live dashboards, assessments, blind hiring,
              comparison charts, and audit logs.
            </p>

            <div className="space-y-3">
              {DEMO_ACCOUNTS.map((acc) => (
                <div
                  key={acc.role}
                  className="rounded-xl border border-white/10 bg-[#0D162C]/85 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-violet-400/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-display text-base font-semibold text-white">{acc.label}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{acc.note}</p>
                    <p className="font-mono text-xs text-cyan-300 mt-2 break-all">
                      {acc.email} <span className="text-slate-500">· pass:</span> {acc.password}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => quickLogin(acc.email, acc.password)}
                  >
                    Enter Demo
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
};
