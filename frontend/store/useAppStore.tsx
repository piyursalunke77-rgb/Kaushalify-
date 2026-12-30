import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  AppRoute,
  ApplicationStatus,
  AuditLogEntry,
  CertificateItem,
  CurrentUser,
  JobApplication,
  JobOpportunity,
  LoginEvent,
  NotificationItem,
  OwnerStatus,
  PlatformSettings,
  ProjectItem,
  RecruiterProfile,
  ResetScope,
  StudentProfile,
  SupportedLanguage,
  UserRole,
} from '../../src/types';
import { generateId } from '../lib/utils';
import { getLanguageDir } from '../lib/i18n';

export const MAX_ADMIN_ACCOUNTS = 5;
const LANG_STORAGE_KEY = 'kaushlify_lang';
const LEGACY_KEYS = ['kaushlify_state_v2', 'kaushlify_demo_state_v1'];

interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'error';
}

export interface PublicStats {
  studentCount: number;
  recruiterCount: number;
  adminCount: number;
  verifiedSkillCount: number;
  openJobsCount: number;
}

interface PersistedState {
  version: number;
  updatedAt: string;
  settings: PlatformSettings;
  ownerStatus: OwnerStatus;
  publicStats: PublicStats;
  students: StudentProfile[];
  recruiters: RecruiterProfile[];
  jobs: JobOpportunity[];
  applications: JobApplication[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  loginEvents: LoginEvent[];
  registeredUsers: CurrentUser[];
  currentUser: CurrentUser | null;
  language: SupportedLanguage;
  compareStudentIds: string[];
  nextStudentSequence: number;
}

function getSavedLanguage(): SupportedLanguage {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved) return saved as SupportedLanguage;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

const DEFAULT_PUBLIC_STATS: PublicStats = {
  studentCount: 0,
  recruiterCount: 0,
  adminCount: 0,
  verifiedSkillCount: 0,
  openJobsCount: 0,
};

const DEFAULT_SETTINGS: PlatformSettings = {
  retentionHours: 24,
  sessionTtlHours: 24,
};

const DEFAULT_OWNER_STATUS: OwnerStatus = {
  claimed: false,
  envConfigured: false,
};

const DEFAULT_STATE: PersistedState = {
  version: 0,
  updatedAt: '',
  settings: DEFAULT_SETTINGS,
  ownerStatus: DEFAULT_OWNER_STATUS,
  publicStats: DEFAULT_PUBLIC_STATS,
  students: [],
  recruiters: [],
  jobs: [],
  applications: [],
  notifications: [],
  auditLogs: [],
  loginEvents: [],
  registeredUsers: [],
  currentUser: null,
  language: getSavedLanguage(),
  compareStudentIds: [],
  nextStudentSequence: 0,
};

interface ApiStatePayload {
  version?: number;
  updatedAt?: string;
  nextStudentSequence?: number;
  settings?: PlatformSettings;
  ownerStatus?: OwnerStatus;
  publicStats?: PublicStats;
  students?: StudentProfile[];
  recruiters?: RecruiterProfile[];
  jobs?: JobOpportunity[];
  applications?: JobApplication[];
  notifications?: NotificationItem[];
  auditLogs?: AuditLogEntry[];
  loginEvents?: LoginEvent[];
  registeredUsers?: CurrentUser[];
  currentUser?: CurrentUser | null;
}

interface AppContextValue {
  state: PersistedState;
  route: AppRoute;
  selectedJobId: string | null;
  toasts: ToastMessage[];
  supabaseConfigured: boolean;
  isSyncing: boolean;
  authReady: boolean;
  navigate: (route: AppRoute, options?: { jobId?: string }) => void;
  dismissToast: (id: string) => void;
  pushToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  setLanguage: (lang: SupportedLanguage) => void;
  refreshState: () => Promise<void>;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (payload: {
    role: UserRole;
    name: string;
    email: string;
    password: string;
    preferredLanguage: SupportedLanguage;
    companyName?: string;
    designation?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  getCurrentStudent: () => StudentProfile | undefined;
  getCurrentRecruiter: () => RecruiterProfile | undefined;
  updateStudentProfile: (studentId: string, patch: Partial<StudentProfile>) => Promise<void>;
  addProject: (studentId: string, project: Omit<ProjectItem, 'id' | 'createdAt'>) => Promise<void>;
  deleteProject: (studentId: string, projectId: string) => Promise<void>;
  addCertificate: (studentId: string, cert: Omit<CertificateItem, 'id' | 'documentStatus'>) => Promise<void>;
  deleteCertificate: (studentId: string, certId: string) => Promise<void>;
  recordAssessment: (
    studentId: string,
    payload: { skill: string; mcqScore: number; codingScore: number; totalScore: number }
  ) => Promise<void>;
  createJob: (job: Omit<JobOpportunity, 'id' | 'postedAt' | 'status'>) => Promise<JobOpportunity | null>;
  updateJob: (jobId: string, patch: Partial<JobOpportunity>) => Promise<void>;
  deleteJob: (jobId: string) => Promise<void>;
  applyForJob: (jobId: string, coverNote?: string) => Promise<{ ok: boolean; error?: string }>;
  updateApplicationStatus: (applicationId: string, status: ApplicationStatus) => Promise<void>;
  revealCandidateIdentity: (applicationId: string) => Promise<{ ok: boolean; error?: string }>;
  toggleCompareStudent: (studentId: string) => void;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  claimOwner: (payload: { name: string; email: string; password: string }) => Promise<{ ok: boolean; error?: string }>;
  toggleUserStatus: (role: 'student' | 'recruiter' | 'admin', userId: string) => Promise<void>;
  deleteUser: (role: 'student' | 'recruiter' | 'admin', userId: string) => Promise<void>;
  updatePlatformSettings: (patch: Partial<PlatformSettings>) => Promise<void>;
  pruneExpiredData: () => Promise<void>;
  resetDemoData: (scope?: ResetScope) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const PUBLIC_ROUTES: AppRoute[] = [
  'landing',
  'about',
  'how-it-works',
  'opportunities',
  'job-details',
  'login',
  'register',
];

const ADMIN_ROUTES: AppRoute[] = [
  ...PUBLIC_ROUTES,
  'admin-dashboard',
  'analytics-reports',
  'manage-jobs',
  'blind-candidates',
  'candidate-comparison',
  'shortlist-management',
  'notifications',
  'settings',
];

const ROLE_ROUTE_ALLOWLIST: Record<UserRole, AppRoute[]> = {
  student: [
    ...PUBLIC_ROUTES,
    'student-dashboard',
    'student-profile',
    'skill-assessment',
    'projects-certs',
    'student-applications',
    'notifications',
    'settings',
  ],
  recruiter: [
    ...PUBLIC_ROUTES,
    'recruiter-dashboard',
    'manage-jobs',
    'blind-candidates',
    'candidate-comparison',
    'shortlist-management',
    'analytics-reports',
    'notifications',
    'settings',
  ],
  admin: ADMIN_ROUTES,
  owner: ADMIN_ROUTES,
};

function getDefaultHomeForRole(role: UserRole): AppRoute {
  if (role === 'student') return 'student-dashboard';
  if (role === 'recruiter') return 'recruiter-dashboard';
  return 'admin-dashboard';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [route, setRoute] = useState<AppRoute>('landing');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  // Hold session bearer token strictly in React memory (never localStorage/sessionStorage)
  const tokenRef = useRef<string | null>(null);
  const versionRef = useRef<number>(0);

  const supabaseConfigured = Boolean(
    import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
  );

  // Clean up legacy local-only caches on startup
  useEffect(() => {
    try {
      for (const k of LEGACY_KEYS) {
        localStorage.removeItem(k);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Keep document direction synced for Urdu (RTL) and language attribute
  useEffect(() => {
    document.documentElement.lang = state.language;
    document.documentElement.dir = getLanguageDir(state.language);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, state.language);
    } catch {
      // ignore storage errors
    }
  }, [state.language]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'default') => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const apiFetch = useCallback(async (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    headers.set('X-Requested-With', 'KAUSHLIFY');
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (tokenRef.current) {
      headers.set('Authorization', `Bearer ${tokenRef.current}`);
    }
    return fetch(url, {
      ...init,
      headers,
      credentials: 'same-origin',
    });
  }, []);

  const applyServerState = useCallback((payload: ApiStatePayload) => {
    if (typeof payload.version === 'number') {
      versionRef.current = payload.version;
    }
    setState((prev) => ({
      ...prev,
      version: payload.version ?? prev.version,
      updatedAt: payload.updatedAt ?? prev.updatedAt,
      nextStudentSequence: payload.nextStudentSequence ?? prev.nextStudentSequence,
      settings: payload.settings ?? prev.settings,
      ownerStatus: payload.ownerStatus ?? prev.ownerStatus,
      publicStats: payload.publicStats ?? prev.publicStats,
      students: payload.students ?? [],
      recruiters: payload.recruiters ?? [],
      jobs: payload.jobs ?? [],
      applications: payload.applications ?? [],
      notifications: payload.notifications ?? [],
      auditLogs: payload.auditLogs ?? [],
      loginEvents: payload.loginEvents ?? [],
      registeredUsers: payload.registeredUsers ?? [],
      currentUser: payload.currentUser ?? null,
    }));
  }, []);

  const refreshState = useCallback(async () => {
    setIsSyncing(true);
    try {
      const res = await apiFetch('/api/state');
      if (res.ok) {
        const data = (await res.json()) as ApiStatePayload;
        applyServerState(data);
      }
    } catch {
      // ignore transient network error
    } finally {
      setIsSyncing(false);
    }
  }, [apiFetch, applyServerState]);

  // Initial load from shared backend server
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiFetch('/api/state');
        if (res.ok && active) {
          const data = (await res.json()) as ApiStatePayload;
          applyServerState(data);
          if (data.currentUser) {
            setRoute((curr) => (curr === 'landing' ? getDefaultHomeForRole(data.currentUser!.role) : curr));
          }
        }
      } catch {
        // ignore startup network error
      } finally {
        if (active) setAuthReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [apiFetch, applyServerState]);

  // Live cross-device sync: poll lightweight /api/version every 4 seconds
  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.hidden) return;
      try {
        const res = await apiFetch('/api/version');
        if (!res.ok) return;
        const info = (await res.json()) as { version: number };
        if (typeof info.version === 'number' && info.version !== versionRef.current) {
          await refreshState();
        }
      } catch {
        // ignore transient polling error
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [apiFetch, refreshState]);

  const navigate = useCallback(
    (nextRoute: AppRoute, options?: { jobId?: string }) => {
      if (options?.jobId) {
        setSelectedJobId(options.jobId);
      }
      if (!PUBLIC_ROUTES.includes(nextRoute)) {
        if (!state.currentUser) {
          pushToast('Sign in required', 'Please sign in to access this workspace.', 'error');
          setRoute('login');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        const allowed = ROLE_ROUTE_ALLOWLIST[state.currentUser.role];
        if (!allowed.includes(nextRoute)) {
          pushToast('Access restricted', `This section is unavailable for ${state.currentUser.role} accounts.`, 'error');
          setRoute(getDefaultHomeForRole(state.currentUser.role));
          return;
        }
      }
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [state.currentUser, pushToast]
  );

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    setState((prev) => ({ ...prev, language: lang }));
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        const data = (await res.json()) as { token?: string; state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state?.currentUser) {
          return { ok: false, error: data.error || 'Invalid email or password.' };
        }
        tokenRef.current = data.token ?? null;
        applyServerState(data.state);
        const user = data.state.currentUser;
        if (user.preferredLanguage) {
          setState((prev) => ({ ...prev, language: user.preferredLanguage }));
        }
        setRoute(getDefaultHomeForRole(user.role));
        pushToast(`Welcome back, ${user.name}`, `Signed in as ${user.role}.`, 'success');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to reach server. Please try again.' };
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const register = useCallback(
    async (payload: {
      role: UserRole;
      name: string;
      email: string;
      password: string;
      preferredLanguage: SupportedLanguage;
      companyName?: string;
      designation?: string;
    }) => {
      try {
        const res = await apiFetch('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as { token?: string; state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state?.currentUser) {
          return { ok: false, error: data.error || 'Could not complete registration.' };
        }
        tokenRef.current = data.token ?? null;
        applyServerState(data.state);
        setState((prev) => ({ ...prev, language: payload.preferredLanguage }));
        setRoute(getDefaultHomeForRole(payload.role));
        pushToast('Account created', `Welcome to KAUSHLIFY, ${payload.name.trim()}!`, 'success');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to reach server. Please try again.' };
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore logout network error
    }
    tokenRef.current = null;
    setRoute('landing');
    await refreshState();
    pushToast('Signed out', 'You have safely logged out.');
  }, [apiFetch, refreshState, pushToast]);

  const getCurrentStudent = useCallback(() => {
    if (state.currentUser?.role !== 'student') return undefined;
    return state.students.find((s) => s.id === state.currentUser!.id);
  }, [state.currentUser, state.students]);

  const getCurrentRecruiter = useCallback(() => {
    if (state.currentUser?.role !== 'recruiter') return undefined;
    return state.recruiters.find((r) => r.id === state.currentUser!.id);
  }, [state.currentUser, state.recruiters]);

  const updateStudentProfile = useCallback(
    async (studentId: string, patch: Partial<StudentProfile>) => {
      try {
        const res = await apiFetch(`/api/students/${encodeURIComponent(studentId)}/profile`, {
          method: 'PUT',
          body: JSON.stringify(patch),
        });
        const data = (await res.json()) as { state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state) {
          pushToast('Save failed', data.error || 'Could not save profile.', 'error');
          return;
        }
        applyServerState(data.state);
        pushToast('Profile saved', 'Your candidate profile is synced across devices.', 'success');
      } catch {
        pushToast('Save failed', 'Unable to reach server.', 'error');
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const addProject = useCallback(
    async (studentId: string, project: Omit<ProjectItem, 'id' | 'createdAt'>) => {
      try {
        const res = await apiFetch(`/api/students/${encodeURIComponent(studentId)}/projects`, {
          method: 'POST',
          body: JSON.stringify(project),
        });
        const data = (await res.json()) as { state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state) {
          pushToast('Could not add project', data.error, 'error');
          return;
        }
        applyServerState(data.state);
        pushToast('Project added', '+120 skill points earned for practical evidence.', 'success');
      } catch {
        pushToast('Error', 'Unable to reach server.', 'error');
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const deleteProject = useCallback(
    async (studentId: string, projectId: string) => {
      try {
        const res = await apiFetch(
          `/api/students/${encodeURIComponent(studentId)}/projects/${encodeURIComponent(projectId)}`,
          { method: 'DELETE' }
        );
        const data = (await res.json()) as { state?: ApiStatePayload };
        if (res.ok && data.state) {
          applyServerState(data.state);
          pushToast('Project removed');
        }
      } catch {
        pushToast('Error', 'Unable to reach server.', 'error');
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const addCertificate = useCallback(
    async (studentId: string, cert: Omit<CertificateItem, 'id' | 'documentStatus'>) => {
      try {
        const res = await apiFetch(`/api/students/${encodeURIComponent(studentId)}/certificates`, {
          method: 'POST',
          body: JSON.stringify(cert),
        });
        const data = (await res.json()) as { state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state) {
          pushToast('Could not attach certificate', data.error, 'error');
          return;
        }
        applyServerState(data.state);
        pushToast(
          'Document attached',
          'Marked honestly as self-uploaded (not independently verified).',
          'success'
        );
      } catch {
        pushToast('Error', 'Unable to reach server.', 'error');
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const deleteCertificate = useCallback(
    async (studentId: string, certId: string) => {
      try {
        const res = await apiFetch(
          `/api/students/${encodeURIComponent(studentId)}/certificates/${encodeURIComponent(certId)}`,
          { method: 'DELETE' }
        );
        const data = (await res.json()) as { state?: ApiStatePayload };
        if (res.ok && data.state) {
          applyServerState(data.state);
          pushToast('Certificate removed');
        }
      } catch {
        pushToast('Error', 'Unable to reach server.', 'error');
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const recordAssessment = useCallback(
    async (
      studentId: string,
      payload: { skill: string; mcqScore: number; codingScore: number; totalScore: number }
    ) => {
      try {
        const res = await apiFetch(`/api/students/${encodeURIComponent(studentId)}/assessments`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as { state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state) {
          pushToast('Assessment save failed', data.error, 'error');
          return;
        }
        applyServerState(data.state);
        const passed = payload.totalScore >= 65;
        pushToast(
          passed ? `${payload.skill} verified!` : 'Assessment submitted',
          `Total score: ${payload.totalScore}/100`,
          passed ? 'success' : 'default'
        );
      } catch {
        pushToast('Error', 'Unable to reach server.', 'error');
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const createJob = useCallback(
    async (job: Omit<JobOpportunity, 'id' | 'postedAt' | 'status'>) => {
      try {
        const res = await apiFetch('/api/jobs', {
          method: 'POST',
          body: JSON.stringify(job),
        });
        const data = (await res.json()) as { job?: JobOpportunity; state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state || !data.job) {
          pushToast('Could not publish job', data.error, 'error');
          return null;
        }
        applyServerState(data.state);
        pushToast('Opportunity published', `${data.job.title} is now live.`, 'success');
        return data.job;
      } catch {
        pushToast('Error', 'Unable to reach server.', 'error');
        return null;
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const updateJob = useCallback(
    async (jobId: string, patch: Partial<JobOpportunity>) => {
      try {
        const res = await apiFetch(`/api/jobs/${encodeURIComponent(jobId)}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        const data = (await res.json()) as { state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state) {
          pushToast('Update failed', data.error, 'error');
          return;
        }
        applyServerState(data.state);
        pushToast('Opportunity updated', 'Changes saved.', 'success');
      } catch {
        pushToast('Error', 'Unable to reach server.', 'error');
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const deleteJob = useCallback(
    async (jobId: string) => {
      try {
        const res = await apiFetch(`/api/jobs/${encodeURIComponent(jobId)}`, {
          method: 'DELETE',
        });
        const data = (await res.json()) as { state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state) {
          pushToast('Delete failed', data.error, 'error');
          return;
        }
        applyServerState(data.state);
        pushToast('Opportunity deleted');
      } catch {
        pushToast('Error', 'Unable to reach server.', 'error');
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const applyForJob = useCallback(
    async (jobId: string, coverNote?: string) => {
      try {
        const res = await apiFetch(`/api/jobs/${encodeURIComponent(jobId)}/apply`, {
          method: 'POST',
          body: JSON.stringify({ coverNote }),
        });
        const data = (await res.json()) as { state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state) {
          return { ok: false, error: data.error || 'Could not submit application.' };
        }
        applyServerState(data.state);
        const stu = data.state.students?.[0];
        pushToast(
          'Application submitted',
          `Applied anonymously as ${stu?.anonymousId || 'candidate'}.`,
          'success'
        );
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to reach server.' };
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const updateApplicationStatus = useCallback(
    async (applicationId: string, status: ApplicationStatus) => {
      try {
        const res = await apiFetch(`/api/applications/${encodeURIComponent(applicationId)}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        });
        const data = (await res.json()) as { state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state) {
          pushToast('Update failed', data.error, 'error');
          return;
        }
        applyServerState(data.state);
        pushToast(`Status updated to ${status.replace('-', ' ')}`, undefined, 'success');
      } catch {
        pushToast('Error', 'Unable to reach server.', 'error');
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const revealCandidateIdentity = useCallback(
    async (applicationId: string) => {
      try {
        const res = await apiFetch(`/api/applications/${encodeURIComponent(applicationId)}/reveal`, {
          method: 'POST',
        });
        const data = (await res.json()) as { state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state) {
          return { ok: false, error: data.error || 'Could not reveal identity.' };
        }
        applyServerState(data.state);
        pushToast('Identity revealed & logged', 'Reveal event recorded in audit log.', 'success');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to reach server.' };
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const toggleCompareStudent = useCallback(
    (studentId: string) => {
      setState((prev) => {
        const exists = prev.compareStudentIds.includes(studentId);
        if (exists) {
          return {
            ...prev,
            compareStudentIds: prev.compareStudentIds.filter((id) => id !== studentId),
          };
        }
        if (prev.compareStudentIds.length >= 4) {
          pushToast('Comparison limit reached', 'Compare up to 4 candidates at a time.', 'error');
          return prev;
        }
        return {
          ...prev,
          compareStudentIds: [...prev.compareStudentIds, studentId],
        };
      });
    },
    [pushToast]
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      try {
        const res = await apiFetch(`/api/notifications/${encodeURIComponent(notificationId)}/read`, {
          method: 'POST',
        });
        const data = (await res.json()) as { state?: ApiStatePayload };
        if (res.ok && data.state) applyServerState(data.state);
      } catch {
        // ignore
      }
    },
    [apiFetch, applyServerState]
  );

  const markAllNotificationsRead = useCallback(async () => {
    try {
      const res = await apiFetch('/api/notifications/read-all', { method: 'POST' });
      const data = (await res.json()) as { state?: ApiStatePayload };
      if (res.ok && data.state) {
        applyServerState(data.state);
        pushToast('All notifications marked read');
      }
    } catch {
      // ignore
    }
  }, [apiFetch, applyServerState, pushToast]);

  const claimOwner = useCallback(
    async (payload: { name: string; email: string; password: string }) => {
      try {
        const res = await apiFetch('/api/owner/claim', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as { token?: string; state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state?.currentUser) {
          return { ok: false, error: data.error || 'Unable to claim owner account.' };
        }
        tokenRef.current = data.token ?? null;
        applyServerState(data.state);
        setRoute('admin-dashboard');
        pushToast('Owner account claimed', 'Master control access is now locked to your credentials.', 'success');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to reach server. Please try again.' };
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const toggleUserStatus = useCallback(
    async (role: 'student' | 'recruiter' | 'admin', userId: string) => {
      try {
        const res = await apiFetch(
          `/api/admin/users/${encodeURIComponent(role)}/${encodeURIComponent(userId)}/status`,
          { method: 'PATCH' }
        );
        const data = (await res.json()) as { state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state) {
          pushToast('Update failed', data.error, 'error');
          return;
        }
        applyServerState(data.state);
        pushToast('User account updated', undefined, 'success');
      } catch {
        pushToast('Error', 'Unable to reach server.', 'error');
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const deleteUser = useCallback(
    async (role: 'student' | 'recruiter' | 'admin', userId: string) => {
      try {
        const res = await apiFetch(
          `/api/admin/users/${encodeURIComponent(role)}/${encodeURIComponent(userId)}`,
          { method: 'DELETE' }
        );
        const data = (await res.json()) as { state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state) {
          pushToast('Remove failed', data.error, 'error');
          return;
        }
        applyServerState(data.state);
        pushToast(`${role.charAt(0).toUpperCase() + role.slice(1)} removed`, 'Account deleted from shared server.', 'success');
      } catch {
        pushToast('Error', 'Unable to reach server.', 'error');
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const updatePlatformSettings = useCallback(
    async (patch: Partial<PlatformSettings>) => {
      try {
        const res = await apiFetch('/api/admin/settings', {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        const data = (await res.json()) as { state?: ApiStatePayload; pruned?: number; error?: string };
        if (!res.ok || !data.state) {
          pushToast('Settings update failed', data.error, 'error');
          return;
        }
        applyServerState(data.state);
        pushToast(
          'Retention updated',
          `Data retention saved (${data.pruned ?? 0} expired item(s) cleaned).`,
          'success'
        );
      } catch {
        pushToast('Error', 'Unable to reach server.', 'error');
      }
    },
    [apiFetch, applyServerState, pushToast]
  );

  const pruneExpiredData = useCallback(async () => {
    try {
      const res = await apiFetch('/api/admin/prune', { method: 'POST' });
      const data = (await res.json()) as { state?: ApiStatePayload; pruned?: number; error?: string };
      if (!res.ok || !data.state) {
        pushToast('Cleanup failed', data.error, 'error');
        return;
      }
      applyServerState(data.state);
      pushToast('Cleanup complete', `Removed ${data.pruned ?? 0} expired record(s).`, 'success');
    } catch {
      pushToast('Error', 'Unable to reach server.', 'error');
    }
  }, [apiFetch, applyServerState, pushToast]);

  const resetDemoData = useCallback(
    async (scope: ResetScope = 'all') => {
      if (!state.currentUser || (state.currentUser.role !== 'admin' && state.currentUser.role !== 'owner')) {
        pushToast('Access denied', 'Only administrators or the owner can reset platform data.', 'error');
        return;
      }
      try {
        const res = await apiFetch('/api/admin/reset', {
          method: 'POST',
          body: JSON.stringify({ scope }),
        });
        const data = (await res.json()) as { token?: string; state?: ApiStatePayload; error?: string };
        if (!res.ok || !data.state) {
          pushToast('Reset failed', data.error || 'Could not reset platform data.', 'error');
          return;
        }
        if (scope === 'all' && state.currentUser.role === 'owner' && data.token) {
          tokenRef.current = data.token;
          applyServerState(data.state);
          setSelectedJobId(null);
          pushToast('Platform reset complete', 'All accounts and records cleared. Your Owner login remains active.', 'success');
          return;
        }
        if (scope === 'all') {
          tokenRef.current = null;
          applyServerState(data.state);
          setSelectedJobId(null);
          setRoute('landing');
          pushToast('Platform data cleared', 'All server-stored accounts, jobs, and records have been removed.', 'success');
          return;
        }
        applyServerState(data.state);
        pushToast(`Cleared ${scope}`, 'Selected records removed from the shared server.', 'success');
      } catch {
        pushToast('Reset failed', 'Unable to reach server.', 'error');
      }
    },
    [state.currentUser, apiFetch, applyServerState, pushToast]
  );

  return (
    <AppContext.Provider
      value={{
        state,
        route,
        selectedJobId,
        toasts,
        supabaseConfigured,
        isSyncing,
        authReady,
        navigate,
        dismissToast,
        pushToast,
        setLanguage,
        refreshState,
        login,
        register,
        logout,
        getCurrentStudent,
        getCurrentRecruiter,
        updateStudentProfile,
        addProject,
        deleteProject,
        addCertificate,
        deleteCertificate,
        recordAssessment,
        createJob,
        updateJob,
        deleteJob,
        applyForJob,
        updateApplicationStatus,
        revealCandidateIdentity,
        toggleCompareStudent,
        markNotificationRead,
        markAllNotificationsRead,
        claimOwner,
        toggleUserStatus,
        deleteUser,
        updatePlatformSettings,
        pruneExpiredData,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppProvider');
  }
  return ctx;
}
