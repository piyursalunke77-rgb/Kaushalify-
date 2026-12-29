import React from 'react';
import { Globe, RotateCcw, Database } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { SUPPORTED_LANGUAGES, getLanguageCoverage } from '../lib/i18n';
import { DashboardShell } from '../components/layout/DashboardShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';

export const SettingsPage: React.FC = () => {
  const { state, setLanguage, supabaseConfigured, resetDemoData, pushToast } = useAppStore();

  return (
    <DashboardShell
      pageTitle="Settings & Language"
      subtitle="Configure your preferred interface language and manage local browser storage."
    >
      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-cyan-300" />
              Multilingual Interface (12 Indian Languages)
            </CardTitle>
            <CardDescription>
              Built on a modular dictionary adapter ready to connect to a live Translation API for
              dynamic user-generated job descriptions. Uncovered keys transparently fall back to English.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const active = state.language === lang.code;
              const coverage = getLanguageCoverage(lang.code);
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    setLanguage(lang.code);
                    pushToast(
                      `Switched to ${lang.englishName}`,
                      `${coverage}% core UI dictionary coverage (${lang.dir === 'rtl' ? 'RTL layout enabled' : 'LTR'}).`
                    );
                  }}
                  className={cn(
                    'text-left rounded-lg border p-3.5 transition-colors cursor-pointer',
                    active
                      ? 'border-cyan-400 bg-cyan-500/12 text-white'
                      : 'border-white/10 bg-[#080F20] text-slate-300 hover:border-white/25'
                  )}
                >
                  <p className="font-semibold text-sm">{lang.nativeName}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {lang.englishName} · <span className="font-mono tabular-nums">{coverage}%</span> UI dict
                  </p>
                </button>
              );
            })}
          </CardContent>
        </Card>

        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Database className="h-4 w-4 text-violet-300" />
                Storage Mode
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="text-slate-200 font-medium">
                {supabaseConfigured ? 'Supabase environment detected' : 'Shared Server Sync (Cross-Device)'}
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                {supabaseConfigured
                  ? 'Environment variables VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured.'
                  : 'Accounts, logins, jobs, applications, and audit logs sync live through the shared server. Default retention is 24 hours (configurable up to 7/30 days or Keep Forever by Admin/Owner). Note: container disk files can reset on full redeployment.'}
              </p>
            </CardContent>
          </Card>

          {state.currentUser?.role === 'admin' || state.currentUser?.role === 'owner' ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Reset Platform Data</CardTitle>
                <CardDescription>
                  Admin/Owner control: clear all shared server accounts, jobs, applications, and login history across every device.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="destructive" className="w-full" onClick={() => void resetDemoData('all')}>
                  <RotateCcw className="h-4 w-4" />
                  Reset Platform Data
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Data Reset Access</CardTitle>
                <CardDescription>
                  Platform data reset is restricted exclusively to Administrator and Owner accounts.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </div>
      </div>
    </DashboardShell>
  );
};
