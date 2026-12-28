import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  AppRoute,
  ApplicationStatus,
  AssessmentHistoryItem,
  AuditLogEntry,
  CertificateItem,
  CurrentUser,
  JobApplication,
  JobOpportunity,
  LoginEvent,
  NotificationItem,
  ProjectItem,
  RecruiterProfile,
  StudentProfile,
  SupportedLanguage,
  UserRole,
} from '../types';
import { generateId } from '../lib/utils';
import { getLanguageDir } from '../lib/i18n';

export const MAX_ADMIN_ACCOUNTS = 5;
const STORAGE_KEY = 'kaushlify_state_v2';
const LEGACY_STORAGE_KEY = 'kaushlify_demo_state_v1';

interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'error';
}

interface PersistedState {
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

const DEFAULT_STATE: PersistedState = {
  students: [],
  recruiters: [],
  jobs: [],
  applications: [],
  notifications: [],
  auditLogs: [],
  loginEvents: [],
  registeredUsers: [],
  currentUser: null,
  language: 'en',
  compareStudentIds: [],
  nextStudentSequence: 0,
};

function formatAnonymousId(seq: number): string {
  return `ANS${String(seq).padStart(3, '0')}`;
}

function getNextAnonymousSequence(students: StudentProfile[], savedSeq?: number): number {
  let maxFromStudents = -1;
  for (const s of students) {
    const match = /^ANS(\d+)$/.exec(s.anonymousId);
    if (match) {
      const n = parseInt(match[1], 10);
      if (!Number.isNaN(n) && n > maxFromStudents) {
        maxFromStudents = n;
      }
    }
  }
  return Math.max(savedSeq ?? 0, maxFromStudents + 1);
}

function migrateLegacyAnonymousIds(
  students: StudentProfile[],
  savedSeq?: number
): { students: StudentProfile[]; nextStudentSequence: number } {
  let nextSeq = getNextAnonymousSequence(students, savedSeq);
  const needsMigration = students.some((s) => !/^ANS\d+$/.test(s.anonymousId));
  if (!needsMigration) {
    return { students, nextStudentSequence: nextSeq };
  }

  // Assign oldest legacy students first so the earliest student receives ANS000
  const legacyIndices = students
    .map((s, idx) => ({ idx, joinedAt: s.joinedAt || '', isLegacy: !/^ANS\d+$/.test(s.anonymousId) }))
    .filter((item) => item.isLegacy)
    .sort((a, b) => a.joinedAt.localeCompare(b.joinedAt));

  const updated = [...students];
  for (const item of legacyIndices) {
    updated[item.idx] = { ...updated[item.idx], anonymousId: formatAnonymousId(nextSeq) };
    nextSeq += 1;
  }
  return { students: updated, nextStudentSequence: nextSeq };
}

function loadInitialState(): PersistedState {
  try {
    // Remove legacy pre-seeded demo cache if present
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const migrated = migrateLegacyAnonymousIds(
      parsed.students ?? DEFAULT_STATE.students,
      parsed.nextStudentSequence
    );
    return {
      ...DEFAULT_STATE,
      ...parsed,
      students: migrated.students,
      nextStudentSequence: migrated.nextStudentSequence,
      recruiters: parsed.recruiters ?? DEFAULT_STATE.recruiters,
      jobs: parsed.jobs ?? DEFAULT_STATE.jobs,
      applications: parsed.applications ?? DEFAULT_STATE.applications,
      notifications: parsed.notifications ?? DEFAULT_STATE.notifications,
      auditLogs: parsed.auditLogs ?? DEFAULT_STATE.auditLogs,
      loginEvents: parsed.loginEvents ?? DEFAULT_STATE.loginEvents,
      registeredUsers: parsed.registeredUsers ?? DEFAULT_STATE.registeredUsers,
      compareStudentIds: parsed.compareStudentIds ?? DEFAULT_STATE.compareStudentIds,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

interface AppContextValue {
  state: PersistedState;
  route: AppRoute;
  selectedJobId: string | null;
  toasts: ToastMessage[];
  supabaseConfigured: boolean;
  navigate: (route: AppRoute, options?: { jobId?: string }) => void;
  dismissToast: (id: string) => void;
  pushToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  setLanguage: (lang: SupportedLanguage) => void;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  register: (payload: {
    role: UserRole;
    name: string;
    email: string;
    password: string;
    preferredLanguage: SupportedLanguage;
    companyName?: string;
    designation?: string;
  }) => { ok: boolean; error?: string };
  logout: () => void;
  getCurrentStudent: () => StudentProfile | undefined;
  getCurrentRecruiter: () => RecruiterProfile | undefined;
  updateStudentProfile: (studentId: string, patch: Partial<StudentProfile>) => void;
  addProject: (studentId: string, project: Omit<ProjectItem, 'id' | 'createdAt'>) => void;
  deleteProject: (studentId: string, projectId: string) => void;
  addCertificate: (studentId: string, cert: Omit<CertificateItem, 'id' | 'documentStatus'>) => void;
  deleteCertificate: (studentId: string, certId: string) => void;
  recordAssessment: (
    studentId: string,
    payload: { skill: string; mcqScore: number; codingScore: number; totalScore: number }
  ) => void;
  createJob: (job: Omit<JobOpportunity, 'id' | 'postedAt' | 'status'>) => JobOpportunity;
  updateJob: (jobId: string, patch: Partial<JobOpportunity>) => void;
  deleteJob: (jobId: string) => void;
  applyForJob: (jobId: string, coverNote?: string) => { ok: boolean; error?: string };
  updateApplicationStatus: (applicationId: string, status: ApplicationStatus) => void;
  revealCandidateIdentity: (applicationId: string) => { ok: boolean; error?: string };
  toggleCompareStudent: (studentId: string) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  toggleUserStatus: (role: 'student' | 'recruiter', userId: string) => void;
  resetDemoData: () => void;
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
  admin: [
    ...PUBLIC_ROUTES,
    'admin-dashboard',
    'analytics-reports',
    'manage-jobs',
    'blind-candidates',
    'candidate-comparison',
    'shortlist-management',
    'notifications',
    'settings',
  ],
};

function getDefaultHomeForRole(role: UserRole): AppRoute {
  if (role === 'student') return 'student-dashboard';
  if (role === 'recruiter') return 'recruiter-dashboard';
  return 'admin-dashboard';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [route, setRoute] = useState<AppRoute>('landing');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const supabaseConfigured = Boolean(
    import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  useEffect(() => {
    const dir = getLanguageDir(state.language);
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', state.language);
  }, [state.language]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'default') => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const navigate = useCallback(
    (nextRoute: AppRoute, options?: { jobId?: string }) => {
      if (options?.jobId) {
        setSelectedJobId(options.jobId);
      }

      if (!PUBLIC_ROUTES.includes(nextRoute)) {
        if (!state.currentUser) {
          pushToast('Sign in required', 'Please sign in to access your role workspace.', 'error');
          setRoute('login');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        const allowed = ROLE_ROUTE_ALLOWLIST[state.currentUser.role];
        if (!allowed.includes(nextRoute)) {
          pushToast(
            'Access restricted',
            `That page is outside the ${state.currentUser.role} workspace.`,
            'error'
          );
          setRoute(getDefaultHomeForRole(state.currentUser.role));
          return;
        }
      }

      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [state.currentUser, pushToast]
  );

  const setLanguage = useCallback(
    (lang: SupportedLanguage) => {
      setState((prev) => ({
        ...prev,
        language: lang,
        currentUser: prev.currentUser ? { ...prev.currentUser, preferredLanguage: lang } : null,
      }));
    },
    []
  );

  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      const found = state.registeredUsers.find(
        (u) => u.email.toLowerCase() === normalized && u.password === password
      );
      if (!found) {
        return { ok: false, error: 'Invalid email or password. Please check your credentials or create an account.' };
      }

      if (found.role === 'student') {
        const stu = state.students.find((s) => s.id === found.id);
        if (stu?.accountStatus === 'suspended') {
          return { ok: false, error: 'This student account has been suspended by an administrator.' };
        }
      }
      if (found.role === 'recruiter') {
        const rec = state.recruiters.find((r) => r.id === found.id);
        if (rec?.accountStatus === 'suspended') {
          return { ok: false, error: 'This recruiter account has been suspended by an administrator.' };
        }
      }

      const now = new Date().toISOString();
      let loginDetail = 'Administrator sign-in';
      if (found.role === 'student') {
        const stu = state.students.find((s) => s.id === found.id);
        loginDetail = stu
          ? `${stu.anonymousId} · ${stu.degree || 'Student'} (${stu.branch || '—'})${stu.college ? ` · ${stu.college}` : ''}`
          : 'Student sign-in';
      } else if (found.role === 'recruiter') {
        const rec = state.recruiters.find((r) => r.id === found.id);
        loginDetail = rec
          ? `${rec.companyName} · ${rec.designation}${rec.companyLocation ? ` · ${rec.companyLocation}` : ''}`
          : 'Recruiter sign-in';
      }

      const event: LoginEvent = {
        id: generateId('login'),
        userId: found.id,
        role: found.role,
        name: found.name,
        email: found.email,
        detail: loginDetail,
        timestamp: now,
      };

      const updatedUser: CurrentUser = {
        ...found,
        lastLoginAt: now,
        loginCount: (found.loginCount ?? 0) + 1,
      };

      setState((prev) => ({
        ...prev,
        students:
          found.role === 'student'
            ? prev.students.map((s) =>
                s.id === found.id
                  ? { ...s, lastLoginAt: now, loginCount: (s.loginCount ?? 0) + 1 }
                  : s
              )
            : prev.students,
        recruiters:
          found.role === 'recruiter'
            ? prev.recruiters.map((r) =>
                r.id === found.id
                  ? { ...r, lastLoginAt: now, loginCount: (r.loginCount ?? 0) + 1 }
                  : r
              )
            : prev.recruiters,
        registeredUsers: prev.registeredUsers.map((u) =>
          u.id === found.id ? updatedUser : u
        ),
        loginEvents: [event, ...prev.loginEvents],
        currentUser: updatedUser,
        language: found.preferredLanguage || prev.language,
      }));
      setRoute(getDefaultHomeForRole(found.role));
      pushToast(`Welcome back, ${found.name}`, `Signed in as ${found.role}.`, 'success');
      return { ok: true };
    },
    [state.registeredUsers, state.students, state.recruiters, pushToast]
  );

  const register = useCallback(
    (payload: {
      role: UserRole;
      name: string;
      email: string;
      password: string;
      preferredLanguage: SupportedLanguage;
      companyName?: string;
      designation?: string;
    }) => {
      const normalizedEmail = payload.email.trim().toLowerCase();
      if (state.registeredUsers.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }

      if (payload.role === 'admin') {
        const currentAdminCount = state.registeredUsers.filter((u) => u.role === 'admin').length;
        if (currentAdminCount >= MAX_ADMIN_ACCOUNTS) {
          return {
            ok: false,
            error: `Maximum limit of ${MAX_ADMIN_ACCOUNTS} administrator accounts has been reached.`,
          };
        }
      }

      const now = new Date().toISOString();
      const newId = generateId(payload.role === 'student' ? 'stu' : payload.role === 'recruiter' ? 'rec' : 'adm');
      const newUser: CurrentUser = {
        id: newId,
        role: payload.role,
        name: payload.name.trim(),
        email: normalizedEmail,
        password: payload.password,
        preferredLanguage: payload.preferredLanguage,
        joinedAt: now,
        lastLoginAt: now,
        loginCount: 1,
      };

      setState((prev) => {
        const nextStudents = [...prev.students];
        const nextRecruiters = [...prev.recruiters];
        let nextStudentSequence = prev.nextStudentSequence ?? 0;
        let loginDetail = 'Administrator account created';
        if (payload.role === 'student') {
          const seq = getNextAnonymousSequence(prev.students, prev.nextStudentSequence);
          const anonId = formatAnonymousId(seq);
          nextStudentSequence = seq + 1;
          nextStudents.unshift({
            id: newId,
            anonymousId: anonId,
            fullName: payload.name.trim(),
            email: normalizedEmail,
            phone: '',
            gender: 'Prefer not to say',
            city: '',
            state: '',
            degree: 'B.Tech',
            branch: 'Computer Science',
            college: '',
            university: '',
            graduationYear: 2026,
            bio: '',
            technicalSkills: [],
            softSkills: [],
            programmingLanguages: [],
            projects: [],
            certificates: [],
            internships: [],
            achievements: [],
            preferredRoles: [],
            preferredLanguage: payload.preferredLanguage,
            skillPoints: 100,
            assessmentHistory: [],
            accountStatus: 'active',
            joinedAt: now,
            lastLoginAt: now,
            loginCount: 1,
          });
          loginDetail = `${anonId} · B.Tech (Computer Science) · Registered`;
        } else if (payload.role === 'recruiter') {
          const company = payload.companyName?.trim() || 'New Company';
          const desig = payload.designation?.trim() || 'Talent Partner';
          nextRecruiters.unshift({
            id: newId,
            fullName: payload.name.trim(),
            email: normalizedEmail,
            designation: desig,
            companyName: company,
            companyIndustry: 'Technology',
            companyLocation: 'India',
            accountStatus: 'active',
            joinedAt: now,
            lastLoginAt: now,
            loginCount: 1,
          });
          loginDetail = `${company} · ${desig} · Registered`;
        }

        const loginEvent: LoginEvent = {
          id: generateId('login'),
          userId: newId,
          role: payload.role,
          name: payload.name.trim(),
          email: normalizedEmail,
          detail: loginDetail,
          timestamp: now,
        };

        const welcomeNotif: NotificationItem = {
          id: generateId('not'),
          audienceRole: payload.role,
          userId: newId,
          category: 'profile-tip',
          title: 'Account created successfully',
          message:
            payload.role === 'student'
              ? 'Complete your profile, add projects, and take a skill assessment to unlock blind matching.'
              : payload.role === 'recruiter'
              ? 'Publish your first skill-weighted job post to evaluate anonymous candidates.'
              : 'Administrator dashboard is ready.',
          read: false,
          createdAt: now,
        };

        return {
          ...prev,
          students: nextStudents,
          recruiters: nextRecruiters,
          nextStudentSequence,
          registeredUsers: [...prev.registeredUsers, newUser],
          loginEvents: [loginEvent, ...prev.loginEvents],
          currentUser: newUser,
          language: payload.preferredLanguage,
          notifications: [welcomeNotif, ...prev.notifications],
        };
      });

      setRoute(getDefaultHomeForRole(payload.role));
      pushToast('Account created', `Welcome to KAUSHLIFY, ${payload.name.trim()}!`, 'success');
      return { ok: true };
    },
    [state.registeredUsers, pushToast]
  );

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, currentUser: null }));
    setRoute('landing');
    pushToast('Signed out', 'You have safely logged out.');
  }, [pushToast]);

  const getCurrentStudent = useCallback(() => {
    if (state.currentUser?.role !== 'student') return undefined;
    return state.students.find((s) => s.id === state.currentUser!.id);
  }, [state.currentUser, state.students]);

  const getCurrentRecruiter = useCallback(() => {
    if (state.currentUser?.role !== 'recruiter') return undefined;
    return state.recruiters.find((r) => r.id === state.currentUser!.id);
  }, [state.currentUser, state.recruiters]);

  const updateStudentProfile = useCallback(
    (studentId: string, patch: Partial<StudentProfile>) => {
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.id === studentId ? { ...s, ...patch } : s)),
        currentUser:
          prev.currentUser && prev.currentUser.id === studentId && patch.fullName
            ? { ...prev.currentUser, name: patch.fullName }
            : prev.currentUser,
      }));
      pushToast('Profile saved', 'Your candidate profile has been updated.', 'success');
    },
    [pushToast]
  );

  const addProject = useCallback(
    (studentId: string, project: Omit<ProjectItem, 'id' | 'createdAt'>) => {
      const created: ProjectItem = {
        ...project,
        id: generateId('proj'),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId
            ? { ...s, projects: [created, ...s.projects], skillPoints: s.skillPoints + 120 }
            : s
        ),
      }));
      pushToast('Project added', '+120 skill points earned for practical evidence.', 'success');
    },
    [pushToast]
  );

  const deleteProject = useCallback(
    (studentId: string, projectId: string) => {
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId ? { ...s, projects: s.projects.filter((p) => p.id !== projectId) } : s
        ),
      }));
      pushToast('Project removed');
    },
    [pushToast]
  );

  const addCertificate = useCallback(
    (studentId: string, cert: Omit<CertificateItem, 'id' | 'documentStatus'>) => {
      const created: CertificateItem = {
        ...cert,
        id: generateId('cert'),
        documentStatus: 'self-uploaded',
      };
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId
            ? { ...s, certificates: [created, ...s.certificates], skillPoints: s.skillPoints + 60 }
            : s
        ),
      }));
      pushToast(
        'Document attached',
        'Marked honestly as self-uploaded (not independently verified).',
        'success'
      );
    },
    [pushToast]
  );

  const deleteCertificate = useCallback(
    (studentId: string, certId: string) => {
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId
            ? { ...s, certificates: s.certificates.filter((c) => c.id !== certId) }
            : s
        ),
      }));
      pushToast('Certificate removed');
    },
    [pushToast]
  );

  const recordAssessment = useCallback(
    (
      studentId: string,
      payload: { skill: string; mcqScore: number; codingScore: number; totalScore: number }
    ) => {
      const passed = payload.totalScore >= 65;
      const badge =
        payload.totalScore >= 88
          ? 'Top Scorer'
          : passed
          ? 'Verified Practitioner'
          : undefined;
      const now = new Date().toISOString();
      const historyItem: AssessmentHistoryItem = {
        id: generateId('ah'),
        skill: payload.skill,
        mcqScore: payload.mcqScore,
        codingScore: payload.codingScore,
        totalScore: payload.totalScore,
        passed,
        badge,
        takenAt: now,
      };

      setState((prev) => {
        const student = prev.students.find((s) => s.id === studentId);
        if (!student) return prev;

        const existingIdx = student.technicalSkills.findIndex(
          (sk) => sk.name.toLowerCase() === payload.skill.toLowerCase()
        );
        const updatedSkills = [...student.technicalSkills];
        if (existingIdx >= 0) {
          updatedSkills[existingIdx] = {
            ...updatedSkills[existingIdx],
            proficiency: Math.max(updatedSkills[existingIdx].proficiency, payload.totalScore),
            status: passed ? 'verified' : updatedSkills[existingIdx].status,
            verifiedScore: passed
              ? Math.max(updatedSkills[existingIdx].verifiedScore ?? 0, payload.totalScore)
              : updatedSkills[existingIdx].verifiedScore,
            verifiedAt: passed ? now : updatedSkills[existingIdx].verifiedAt,
          };
        } else {
          updatedSkills.push({
            name: payload.skill,
            proficiency: payload.totalScore,
            status: passed ? 'verified' : 'self-declared',
            verifiedScore: passed ? payload.totalScore : undefined,
            verifiedAt: passed ? now : undefined,
          });
        }

        const notif: NotificationItem = {
          id: generateId('not'),
          audienceRole: 'student',
          userId: studentId,
          category: 'assessment',
          title: passed ? `${payload.skill} skill verified` : `${payload.skill} assessment completed`,
          message: `Score: ${payload.totalScore}/100 (MCQ ${payload.mcqScore}%, Coding ${payload.codingScore}%). ${
            passed ? `Earned badge: ${badge}.` : 'Score 65+ to verify this skill.'
          }`,
          read: false,
          createdAt: now,
        };

        const audit: AuditLogEntry = {
          id: generateId('aud'),
          action: 'ASSESSMENT_COMPLETED',
          actorName: student.fullName,
          actorRole: 'student',
          targetLabel: payload.skill,
          details: `Completed assessment with total score ${payload.totalScore}/100 (${passed ? 'Verified' : 'Attempt logged'}).`,
          timestamp: now,
        };

        return {
          ...prev,
          students: prev.students.map((s) =>
            s.id === studentId
              ? {
                  ...s,
                  technicalSkills: updatedSkills,
                  assessmentHistory: [historyItem, ...s.assessmentHistory],
                  skillPoints: s.skillPoints + (passed ? 220 : 60),
                }
              : s
          ),
          notifications: [notif, ...prev.notifications],
          auditLogs: [audit, ...prev.auditLogs],
        };
      });

      pushToast(
        passed ? `${payload.skill} verified!` : 'Assessment submitted',
        `Total score: ${payload.totalScore}/100`,
        passed ? 'success' : 'default'
      );
    },
    [pushToast]
  );

  const createJob = useCallback(
    (job: Omit<JobOpportunity, 'id' | 'postedAt' | 'status'>) => {
      const created: JobOpportunity = {
        ...job,
        id: generateId('job'),
        status: 'active',
        postedAt: new Date().toISOString(),
      };
      setState((prev) => {
        const audit: AuditLogEntry = {
          id: generateId('aud'),
          action: 'JOB_CREATED',
          actorName: prev.currentUser?.name || job.companyName,
          actorRole: prev.currentUser?.role || 'recruiter',
          targetLabel: job.title,
          details: `Published ${job.jobType} opportunity (${job.companyName}) with custom scoring weights.`,
          timestamp: created.postedAt,
        };
        const notif: NotificationItem = {
          id: generateId('not'),
          audienceRole: 'student',
          category: 'opportunity',
          title: `New ${job.jobType}: ${job.title}`,
          message: `${job.companyName} is hiring for ${job.requiredSkills.slice(0, 3).join(', ')}.`,
          read: false,
          createdAt: created.postedAt,
        };
        return {
          ...prev,
          jobs: [created, ...prev.jobs],
          auditLogs: [audit, ...prev.auditLogs],
          notifications: [notif, ...prev.notifications],
        };
      });
      pushToast('Opportunity published', `${created.title} is now live.`, 'success');
      return created;
    },
    [pushToast]
  );

  const updateJob = useCallback(
    (jobId: string, patch: Partial<JobOpportunity>) => {
      setState((prev) => ({
        ...prev,
        jobs: prev.jobs.map((j) => (j.id === jobId ? { ...j, ...patch } : j)),
      }));
      pushToast('Opportunity updated', 'Changes saved.', 'success');
    },
    [pushToast]
  );

  const deleteJob = useCallback(
    (jobId: string) => {
      setState((prev) => {
        const target = prev.jobs.find((j) => j.id === jobId);
        const audit: AuditLogEntry = {
          id: generateId('aud'),
          action: 'JOB_DELETED',
          actorName: prev.currentUser?.name || 'User',
          actorRole: prev.currentUser?.role || 'admin',
          targetLabel: target?.title || jobId,
          details: `Removed opportunity listing from ${target?.companyName || 'platform'}.`,
          timestamp: new Date().toISOString(),
        };
        return {
          ...prev,
          jobs: prev.jobs.filter((j) => j.id !== jobId),
          applications: prev.applications.filter((a) => a.jobId !== jobId),
          auditLogs: [audit, ...prev.auditLogs],
        };
      });
      pushToast('Opportunity deleted');
    },
    [pushToast]
  );

  const applyForJob = useCallback(
    (jobId: string, coverNote?: string) => {
      if (!state.currentUser || state.currentUser.role !== 'student') {
        return { ok: false, error: 'Please sign in as a student to apply for opportunities.' };
      }
      const studentId = state.currentUser.id;
      if (state.applications.some((a) => a.jobId === jobId && a.studentId === studentId)) {
        return { ok: false, error: 'You have already applied to this opportunity.' };
      }
      const job = state.jobs.find((j) => j.id === jobId);
      const student = state.students.find((s) => s.id === studentId);
      if (!job || !student) {
        return { ok: false, error: 'Opportunity not found.' };
      }

      const now = new Date().toISOString();
      const newApp: JobApplication = {
        id: generateId('app'),
        jobId,
        studentId,
        status: 'applied',
        identityRevealed: false,
        coverNote: coverNote?.trim(),
        appliedAt: now,
        updatedAt: now,
      };

      setState((prev) => ({
        ...prev,
        applications: [newApp, ...prev.applications],
        notifications: [
          {
            id: generateId('not'),
            audienceRole: 'student',
            userId: studentId,
            category: 'application',
            title: 'Application submitted anonymously',
            message: `Your profile (${student.anonymousId}) was submitted for ${job.title} at ${job.companyName}.`,
            read: false,
            createdAt: now,
          },
          {
            id: generateId('not'),
            audienceRole: 'recruiter',
            category: 'application',
            title: `New anonymous applicant: ${student.anonymousId}`,
            message: `Applied to ${job.title}. Review skills and match breakdown in Blind Candidates.`,
            read: false,
            createdAt: now,
          },
          ...prev.notifications,
        ],
        auditLogs: [
          {
            id: generateId('aud'),
            action: 'APPLICATION_SUBMITTED',
            actorName: student.anonymousId,
            actorRole: 'student',
            targetLabel: job.title,
            details: `Blind application submitted to ${job.companyName}. PII masked.`,
            timestamp: now,
          },
          ...prev.auditLogs,
        ],
      }));

      pushToast('Application submitted', `Applied anonymously as ${student.anonymousId}.`, 'success');
      return { ok: true };
    },
    [state.currentUser, state.applications, state.jobs, state.students, pushToast]
  );

  const updateApplicationStatus = useCallback(
    (applicationId: string, status: ApplicationStatus) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const app = prev.applications.find((a) => a.id === applicationId);
        if (!app) return prev;
        const job = prev.jobs.find((j) => j.id === app.jobId);
        const student = prev.students.find((s) => s.id === app.studentId);
        const auditEntries = [...prev.auditLogs];
        const nextNotifs = [...prev.notifications];

        if (status === 'shortlisted' && student && job) {
          auditEntries.unshift({
            id: generateId('aud'),
            action: 'CANDIDATE_SHORTLISTED',
            actorName: prev.currentUser?.name || 'Recruiter',
            actorRole: prev.currentUser?.role || 'recruiter',
            targetLabel: student.anonymousId,
            details: `Shortlisted anonymously for ${job.title} (${job.companyName}).`,
            timestamp: now,
          });
          nextNotifs.unshift({
            id: generateId('not'),
            audienceRole: 'student',
            userId: student.id,
            category: 'shortlist',
            title: 'You have been shortlisted!',
            message: `${job.companyName} shortlisted ${student.anonymousId} for ${job.title}.`,
            read: false,
            createdAt: now,
          });
        }

        return {
          ...prev,
          applications: prev.applications.map((a) =>
            a.id === applicationId ? { ...a, status, updatedAt: now } : a
          ),
          auditLogs: auditEntries,
          notifications: nextNotifs,
        };
      });
      pushToast(`Status updated to ${status.replace('-', ' ')}`, undefined, 'success');
    },
    [pushToast]
  );

  const revealCandidateIdentity = useCallback(
    (applicationId: string) => {
      if (!state.currentUser || !['recruiter', 'admin'].includes(state.currentUser.role)) {
        return { ok: false, error: 'Unauthorized role for identity reveal.' };
      }
      const app = state.applications.find((a) => a.id === applicationId);
      if (!app) return { ok: false, error: 'Application not found.' };
      if (app.status !== 'shortlisted' && app.status !== 'interview') {
        return { ok: false, error: 'Candidates must be shortlisted before identity can be revealed.' };
      }
      if (app.identityRevealed) {
        return { ok: true };
      }
      const student = state.students.find((s) => s.id === app.studentId);
      const job = state.jobs.find((j) => j.id === app.jobId);
      const now = new Date().toISOString();

      setState((prev) => ({
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === applicationId
            ? {
                ...a,
                identityRevealed: true,
                revealedByRecruiterId: prev.currentUser?.id,
                revealedAt: now,
                updatedAt: now,
              }
            : a
        ),
        auditLogs: [
          {
            id: generateId('aud'),
            action: 'IDENTITY_REVEALED',
            actorName: prev.currentUser?.name || 'Recruiter',
            actorRole: prev.currentUser?.role || 'recruiter',
            targetLabel: student?.anonymousId || app.studentId,
            details: `Authorized identity reveal after shortlisting for ${job?.title || app.jobId} (${job?.companyName || ''}).`,
            timestamp: now,
          },
          ...prev.auditLogs,
        ],
        notifications: [
          {
            id: generateId('not'),
            audienceRole: 'student',
            userId: app.studentId,
            category: 'identity-reveal',
            title: 'Your identity was revealed to a recruiter',
            message: `${job?.companyName || 'A recruiter'} revealed your full profile after shortlisting you for ${job?.title || 'a role'}.`,
            read: false,
            createdAt: now,
          },
          {
            id: generateId('not'),
            audienceRole: 'admin',
            category: 'identity-reveal',
            title: 'Identity reveal logged',
            message: `${prev.currentUser?.name} revealed ${student?.anonymousId} for ${job?.title}.`,
            read: false,
            createdAt: now,
          },
          ...prev.notifications,
        ],
      }));

      pushToast(
        'Identity revealed & logged',
        `Reveal event for ${student?.anonymousId} recorded in audit log.`,
        'success'
      );
      return { ok: true };
    },
    [state.currentUser, state.applications, state.students, state.jobs, pushToast]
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

  const markNotificationRead = useCallback((notificationId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    pushToast('All notifications marked read');
  }, [pushToast]);

  const toggleUserStatus = useCallback(
    (role: 'student' | 'recruiter', userId: string) => {
      setState((prev) => {
        const now = new Date().toISOString();
        let targetName = userId;
        let nextStatus: 'active' | 'suspended' = 'active';
        const students =
          role === 'student'
            ? prev.students.map((s) => {
                if (s.id === userId) {
                  targetName = s.fullName;
                  nextStatus = s.accountStatus === 'active' ? 'suspended' : 'active';
                  return { ...s, accountStatus: nextStatus };
                }
                return s;
              })
            : prev.students;
        const recruiters =
          role === 'recruiter'
            ? prev.recruiters.map((r) => {
                if (r.id === userId) {
                  targetName = r.fullName;
                  nextStatus = r.accountStatus === 'active' ? 'suspended' : 'active';
                  return { ...r, accountStatus: nextStatus };
                }
                return r;
              })
            : prev.recruiters;

        return {
          ...prev,
          students,
          recruiters,
          auditLogs: [
            {
              id: generateId('aud'),
              action: 'USER_STATUS_CHANGED',
              actorName: prev.currentUser?.name || 'Administrator',
              actorRole: 'admin',
              targetLabel: targetName,
              details: `Updated ${role} account status to ${nextStatus}.`,
              timestamp: now,
            },
            ...prev.auditLogs,
          ],
        };
      });
      pushToast('User account updated', undefined, 'success');
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    if (state.currentUser?.role !== 'admin') {
      pushToast('Access denied', 'Only administrators can clear platform data.', 'error');
      return;
    }
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    setState(DEFAULT_STATE);
    setSelectedJobId(null);
    setRoute('landing');
    pushToast('Local data cleared', 'All locally stored accounts, jobs, and records have been removed.', 'success');
  }, [state.currentUser?.role, pushToast]);

  return (
    <AppContext.Provider
      value={{
        state,
        route,
        selectedJobId,
        toasts,
        supabaseConfigured,
        navigate,
        dismissToast,
        pushToast,
        setLanguage,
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
        toggleUserStatus,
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
