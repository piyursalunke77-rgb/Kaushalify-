import React, { useState } from 'react';
import { Eye, EyeOff, ArrowRight, Crown } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { Button } from '../components/ui/button';
import { Input, Label } from '../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { cn } from '../lib/utils';

export const LoginPage: React.FC = () => {
  const { state, login, claimOwner, navigate } = useAppStore();
  const [mode, setMode] = useState<'standard' | 'owner'>('standard');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const ownerExists = state.ownerStatus.claimed || state.ownerStatus.envConfigured;
  const isOwnerClaimFlow = mode === 'owner' && !ownerExists;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isOwnerClaimFlow) {
      if (!ownerName.trim()) {
        setError('Please enter your full name for the Owner account.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Please enter a valid Owner email address.');
        return;
      }
      if (password.length < 8) {
        setError('Owner password must be at least 8 characters.');
        return;
      }
      setSubmitting(true);
      const result = await claimOwner({ name: ownerName.trim(), email: email.trim(), password });
      setSubmitting(false);
      if (!result.ok) {
        setError(result.error || 'Unable to claim Owner account.');
      }
      return;
    }

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    const result = await login(email, password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || 'Unable to sign in.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col hero-mesh">
      <PublicHeader />
      <main className="flex-1 mx-auto max-w-md w-full px-4 sm:px-6 py-14 lg:py-20">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">
              {mode === 'owner'
                ? ownerExists
                  ? 'Owner Master Login'
                  : 'Claim Single Owner Account'
                : 'Sign in to KAUSHLIFY'}
            </CardTitle>
            <CardDescription>
              {mode === 'owner'
                ? ownerExists
                  ? 'Dedicated master sign-in to manage all Students, Recruiters, Admins, retention times, and resets.'
                  : 'One-time setup: create the single Owner account (locks permanently after claiming).'
                : 'Access your Student, Recruiter, or Administrator workspace.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#080F20] border border-white/10 mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode('standard');
                  setError(null);
                }}
                className={cn(
                  'h-9 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer',
                  mode === 'standard' ? 'bg-violet-600 text-white' : 'text-slate-300 hover:text-white'
                )}
              >
                User Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('owner');
                  setError(null);
                }}
                className={cn(
                  'h-9 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5',
                  mode === 'owner' ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35' : 'text-slate-300 hover:text-white'
                )}
              >
                <Crown className="h-3.5 w-3.5" />
                Owner Login
              </button>
            </div>

            {mode === 'owner' && (
              <p className="mb-4 text-xs text-cyan-200 bg-cyan-500/10 border border-cyan-400/25 rounded-lg px-3 py-2">
                {ownerExists
                  ? 'Only 1 Owner account is allowed on this platform.'
                  : 'Set your master Owner email and password (minimum 8 characters). This setup form disappears once claimed.'}
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {isOwnerClaimFlow && (
                <div>
                  <Label htmlFor="owner-name">Owner Full Name</Label>
                  <Input
                    id="owner-name"
                    placeholder="Enter owner name"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                  />
                </div>
              )}

              <div>
                <Label htmlFor="login-email">{mode === 'owner' ? 'Owner Email' : 'Email Address'}</Label>
                <Input
                  id="login-email"
                  type="email"
                  placeholder={mode === 'owner' ? 'owner@example.com' : 'you@example.com'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>

              <div>
                <Label htmlFor="login-password">{isOwnerClaimFlow ? 'Create Owner Password' : 'Password'}</Label>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={isOwnerClaimFlow ? 'Minimum 8 characters' : 'Enter your password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={isOwnerClaimFlow ? 'new-password' : 'current-password'}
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

              <Button type="submit" className="w-full" size="lg" disabled={submitting}>
                {submitting
                  ? isOwnerClaimFlow
                    ? 'Claiming Owner...'
                    : 'Signing in...'
                  : isOwnerClaimFlow
                  ? 'Claim Owner Account'
                  : mode === 'owner'
                  ? 'Sign In as Owner'
                  : 'Sign In'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            {mode === 'standard' && (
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
            )}
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
};
