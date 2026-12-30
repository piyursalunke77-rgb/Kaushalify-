import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  ApplicationStatus,
  AssessmentHistoryItem,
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
} from '../src/types/index.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const MAX_ADMIN_ACCOUNTS = 5;
const MAX_PHOTO_DATA_URL_LEN = 2_900_000; // ~2 MB image encoded as base64
const SESSION_COOKIE_NAME = 'kaushlify_session';
const VALID_SIGNUP_ROLES = new Set<UserRole>(['student', 'recruiter', 'admin']);
const VALID_LANGS = new Set<SupportedLanguage>([
  'en', 'hi', 'mr', 'sa', 'gu', 'bn', 'ta', 'te', 'kn', 'ml', 'pa', 'ur',
]);
const VALID_APP_STATUSES = new Set<ApplicationStatus>([
  'applied', 'under-review', 'shortlisted', 'interview', 'rejected',
]);
const ALLOWED_RETENTION_HOURS = new Set<number>([0, 6, 12, 24, 48, 168, 720]);
const ALLOWED_SESSION_HOURS = new Set<number>([1, 6, 12, 24, 48, 168]);
const DEFAULT_SETTINGS: PlatformSettings = {
  retentionHours: 24,
  sessionTtlHours: 24,
};

// Ephemeral fallback avoids any hardcoded secret; env var overrides when set.
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'kaushlify-db.json');

if (!DB_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid database file path.');
}

interface StoredUser extends Omit<CurrentUser, 'password'> {
  passwordHash: string;
  passwordSalt: string;
  accountStatus: 'active' | 'suspended';
}

interface StoredSession {
  tokenHash: string;
  userId: string;
  expiresAt: number;
}

interface ServerDatabase {
  version: number;
  updatedAt: string;
  nextStudentSequence: number;
  settings: PlatformSettings;
  users: StoredUser[];
  sessions: StoredSession[];
  students: StudentProfile[];
  recruiters: RecruiterProfile[];
  jobs: JobOpportunity[];
  applications: JobApplication[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  loginEvents: LoginEvent[];
}

function createEmptyDb(preserveOwner?: StoredUser, preserveSettings?: PlatformSettings): ServerDatabase {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    nextStudentSequence: 0,
    settings: preserveSettings ? { ...preserveSettings } : { ...DEFAULT_SETTINGS },
    users: preserveOwner ? [preserveOwner] : [],
    sessions: [],
    students: [],
    recruiters: [],
    jobs: [],
    applications: [],
    notifications: [],
    auditLogs: [],
    loginEvents: [],
  };
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function normalizeSettings(raw?: Partial<PlatformSettings>): PlatformSettings {
  const retentionHours =
    typeof raw?.retentionHours === 'number' && ALLOWED_RETENTION_HOURS.has(raw.retentionHours)
      ? raw.retentionHours
      : DEFAULT_SETTINGS.retentionHours;
  const sessionTtlHours =
    typeof raw?.sessionTtlHours === 'number' && ALLOWED_SESSION_HOURS.has(raw.sessionTtlHours)
      ? raw.sessionTtlHours
      : DEFAULT_SETTINGS.sessionTtlHours;
  return { retentionHours, sessionTtlHours };
}

function pruneExpiredData(targetDb: ServerDatabase): number {
  const now = Date.now();
  let removed = 0;

  const prevSessions = targetDb.sessions.length;
  targetDb.sessions = targetDb.sessions.filter((s) => s && typeof s.tokenHash === 'string' && s.expiresAt > now);
  removed += prevSessions - targetDb.sessions.length;

  const hours = targetDb.settings.retentionHours;
  if (hours > 0) {
    const cutoff = now - hours * 60 * 60 * 1000;
    const isFresh = (iso: string) => {
      const ts = Date.parse(iso);
      return Number.isNaN(ts) || ts >= cutoff;
    };
    const prevLogins = targetDb.loginEvents.length;
    targetDb.loginEvents = targetDb.loginEvents.filter((ev) => isFresh(ev.timestamp));
    removed += prevLogins - targetDb.loginEvents.length;

    const prevNotifs = targetDb.notifications.length;
    targetDb.notifications = targetDb.notifications.filter((n) => isFresh(n.createdAt));
    removed += prevNotifs - targetDb.notifications.length;

    const prevAudits = targetDb.auditLogs.length;
    targetDb.auditLogs = targetDb.auditLogs.filter((a) => isFresh(a.timestamp));
    removed += prevAudits - targetDb.auditLogs.length;
  }

  return removed;
}

function loadDatabase(): ServerDatabase {
  ensureDataDir();
  try {
    if (!fs.existsSync(DB_FILE)) {
      const empty = createEmptyDb();
      saveDatabase(empty, false);
      return empty;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ServerDatabase>;
    const loaded: ServerDatabase = {
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      nextStudentSequence: typeof parsed.nextStudentSequence === 'number' ? parsed.nextStudentSequence : 0,
      settings: normalizeSettings(parsed.settings),
      users: Array.isArray(parsed.users)
        ? parsed.users.map((u) => ({
            ...u,
            accountStatus: u.accountStatus === 'suspended' ? 'suspended' : 'active',
          }))
        : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      students: Array.isArray(parsed.students) ? parsed.students : [],
      recruiters: Array.isArray(parsed.recruiters) ? parsed.recruiters : [],
      jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [],
      applications: Array.isArray(parsed.applications) ? parsed.applications : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      loginEvents: Array.isArray(parsed.loginEvents) ? parsed.loginEvents : [],
    };
    pruneExpiredData(loaded);
    return loaded;
  } catch {
    return createEmptyDb();
  }
}

function saveDatabase(targetDb: ServerDatabase, bumpVersion = true): void {
  ensureDataDir();
  if (bumpVersion) {
    targetDb.version += 1;
    targetDb.updatedAt = new Date().toISOString();
  }
  const tmpFile = path.resolve(DATA_DIR, `.kaushlify-db-${crypto.randomBytes(4).toString('hex')}.tmp`);
  if (!tmpFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp database path.');
  }
  fs.writeFileSync(tmpFile, JSON.stringify(targetDb), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

let db: ServerDatabase = loadDatabase();

// Periodic background cleanup every 15 minutes
setInterval(() => {
  const removed = pruneExpiredData(db);
  if (removed > 0) {
    saveDatabase(db);
  }
}, 15 * 60 * 1000).unref();

function getEnvOwnerConfig(): { configured: boolean; email: string; password: string } {
  const password = (process.env.OWNER_PASSWORD || '').trim();
  const email = (process.env.OWNER_EMAIL || 'owner@kaushlify.local').trim().toLowerCase();
  return { configured: password.length > 0, email, password };
}

function getOwnerStatus(): OwnerStatus {
  const envCfg = getEnvOwnerConfig();
  const claimed = db.users.some((u) => u.role === 'owner');
  return { claimed, envConfigured: envCfg.configured };
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
}

function formatAnonymousId(seq: number): string {
  return `ANS${String(seq).padStart(3, '0')}`;
}

function getNextAnonymousSequence(students: StudentProfile[], savedSeq: number): number {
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
  return Math.max(savedSeq, maxFromStudents + 1);
}

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash, salt: actualSalt };
}

function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const da = crypto.createHash('sha256').update(a).digest();
  const dbHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(da, dbHash);
}

function hashSessionToken(token: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(token).digest('hex');
}

function getSessionTtlMs(): number {
  return Math.max(1, db.settings.sessionTtlHours) * 60 * 60 * 1000;
}

function createSession(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  db.sessions = db.sessions.filter((s) => s.expiresAt > now);
  db.sessions.push({
    tokenHash: hashSessionToken(token),
    userId,
    expiresAt: now + getSessionTtlMs(),
  });
  return token;
}

function parseCookies(header?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const pair of header.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps = req.secure || req.get('x-forwarded-proto') === 'https';
  const maxAge = Math.floor(getSessionTtlMs() / 1000);
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAge}`,
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    attrs.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = req.secure || req.get('x-forwarded-proto') === 'https';
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    attrs.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeHttpUrl(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim().slice(0, 500);
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function sanitizePhotoDataUrl(val: unknown): string | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  if (typeof val !== 'string') return undefined;
  if (val.length > MAX_PHOTO_DATA_URL_LEN) return undefined;
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(val)) {
    return val;
  }
  return undefined;
}

function sanitizeWeights(raw: unknown): JobOpportunity['weights'] {
  const defaults: JobOpportunity['weights'] = {
    technicalSkills: 40,
    projectEvidence: 25,
    assessmentPerformance: 20,
    certifications: 10,
    experience: 5,
  };
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;
  const clamp = (v: unknown, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : fallback;
  };
  return {
    technicalSkills: clamp(obj.technicalSkills, defaults.technicalSkills),
    projectEvidence: clamp(obj.projectEvidence, defaults.projectEvidence),
    assessmentPerformance: clamp(obj.assessmentPerformance, defaults.assessmentPerformance),
    certifications: clamp(obj.certifications, defaults.certifications),
    experience: clamp(obj.experience, defaults.experience),
  };
}

function sanitizeSkillImportance(raw: unknown): Record<string, 'high' | 'medium' | 'core'> {
  const out: Record<string, 'high' | 'medium' | 'core'> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, 30)) {
    const key = sanitizeText(k, 60);
    if (!key || key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    if (v === 'high' || v === 'medium' || v === 'core') {
      out[key] = v;
    }
  }
  return out;
}

function toPublicUser(u: StoredUser): CurrentUser {
  return {
    id: u.id,
    role: u.role,
    email: u.email,
    name: u.name,
    preferredLanguage: u.preferredLanguage,
    joinedAt: u.joinedAt,
    lastLoginAt: u.lastLoginAt,
    loginCount: u.loginCount,
    accountStatus: u.accountStatus || 'active',
  };
}

function isAdminOrOwner(role: UserRole): boolean {
  return role === 'admin' || role === 'owner';
}

function getAuthenticatedUser(req: Request): { user: StoredUser; usedCookie: boolean } | null {
  const authHeader = req.get('authorization');
  let rawToken: string | undefined;
  let usedCookie = false;

  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    rawToken = authHeader.slice(7).trim();
  } else {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies[SESSION_COOKIE_NAME]) {
      rawToken = cookies[SESSION_COOKIE_NAME];
      usedCookie = true;
    }
  }

  if (!rawToken) return null;
  const tokenHash = hashSessionToken(rawToken);
  const now = Date.now();
  const session = db.sessions.find((s) => s.tokenHash === tokenHash && s.expiresAt > now);
  if (!session) return null;
  const user = db.users.find((u) => u.id === session.userId);
  if (!user || user.accountStatus === 'suspended') return null;
  return { user, usedCookie };
}

function verifyCsrfForCookieWrite(req: Request, usedCookie: boolean): boolean {
  if (!usedCookie) return true;
  if (req.get('x-requested-with') === 'KAUSHLIFY') return true;
  const origin = req.get('origin');
  const host = req.get('x-forwarded-host') || req.get('host');
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function redactStudentForRecruiter(student: StudentProfile, isRevealed: boolean): StudentProfile {
  if (isRevealed) return student;
  return {
    ...student,
    fullName: student.anonymousId,
    email: '',
    phone: '',
    gender: 'Hidden',
    photoUrl: undefined,
    city: '',
    state: '',
    college: '',
    university: '',
    bio: '',
    resumeFileName: undefined,
    portfolioUrl: undefined,
    githubUrl: undefined,
    projects: student.projects.map((p) => ({ ...p, repoUrl: undefined, liveUrl: undefined })),
    certificates: student.certificates.map((c) => ({ ...c, fileName: undefined, credentialUrl: undefined })),
  };
}

function buildStateForUser(user: StoredUser | null) {
  const adminCount = db.users.filter((u) => u.role === 'admin').length;
  const verifiedSkillCount = db.students.reduce(
    (sum, s) => sum + s.technicalSkills.filter((sk) => sk.status === 'verified').length,
    0
  );
  const openJobsCount = db.jobs.filter((j) => j.status === 'active').length;
  const publicStats = {
    studentCount: db.students.length,
    recruiterCount: db.recruiters.length,
    adminCount,
    verifiedSkillCount,
    openJobsCount,
  };
  const ownerStatus = getOwnerStatus();

  if (!user) {
    return {
      version: db.version,
      updatedAt: db.updatedAt,
      nextStudentSequence: db.nextStudentSequence,
      settings: db.settings,
      ownerStatus,
      publicStats,
      students: [],
      recruiters: [],
      jobs: db.jobs.filter((j) => j.status === 'active'),
      applications: [],
      notifications: [],
      auditLogs: [],
      loginEvents: [],
      registeredUsers: [],
      currentUser: null,
    };
  }

  if (isAdminOrOwner(user.role)) {
    const visibleUsers =
      user.role === 'owner'
        ? db.users.map(toPublicUser)
        : db.users.filter((u) => u.role !== 'owner').map(toPublicUser);
    const visibleLogins =
      user.role === 'owner'
        ? db.loginEvents
        : db.loginEvents.filter((ev) => ev.role !== 'owner');
    return {
      version: db.version,
      updatedAt: db.updatedAt,
      nextStudentSequence: db.nextStudentSequence,
      settings: db.settings,
      ownerStatus,
      publicStats,
      students: db.students,
      recruiters: db.recruiters,
      jobs: db.jobs,
      applications: db.applications,
      notifications: db.notifications,
      auditLogs: db.auditLogs,
      loginEvents: visibleLogins,
      registeredUsers: visibleUsers,
      currentUser: toPublicUser(user),
    };
  }

  if (user.role === 'recruiter') {
    const myJobs = db.jobs.filter((j) => j.recruiterId === user.id || j.status === 'active');
    const myJobIds = new Set(db.jobs.filter((j) => j.recruiterId === user.id).map((j) => j.id));
    const myApps = db.applications.filter((a) => myJobIds.has(a.jobId));
    const revealedStudentIds = new Set(
      myApps.filter((a) => a.identityRevealed).map((a) => a.studentId)
    );
    const myRecruiterProfile = db.recruiters.find((r) => r.id === user.id);

    return {
      version: db.version,
      updatedAt: db.updatedAt,
      nextStudentSequence: db.nextStudentSequence,
      settings: db.settings,
      ownerStatus,
      publicStats,
      students: db.students.map((s) =>
        redactStudentForRecruiter(s, revealedStudentIds.has(s.id))
      ),
      recruiters: myRecruiterProfile ? [myRecruiterProfile] : [],
      jobs: myJobs,
      applications: myApps,
      notifications: db.notifications.filter(
        (n) =>
          (n.audienceRole === 'recruiter' || n.audienceRole === 'all') &&
          (!n.userId || n.userId === user.id)
      ),
      auditLogs: [],
      loginEvents: [],
      registeredUsers: [toPublicUser(user)],
      currentUser: toPublicUser(user),
    };
  }

  const myStudent = db.students.find((s) => s.id === user.id);
  const myApps = db.applications.filter((a) => a.studentId === user.id);
  return {
    version: db.version,
    updatedAt: db.updatedAt,
    nextStudentSequence: db.nextStudentSequence,
    settings: db.settings,
    ownerStatus,
    publicStats,
    students: myStudent ? [myStudent] : [],
    recruiters: [],
    jobs: db.jobs.filter((j) => j.status === 'active'),
    applications: myApps,
    notifications: db.notifications.filter(
      (n) =>
        (n.audienceRole === 'student' || n.audienceRole === 'all') &&
        (!n.userId || n.userId === user.id)
    ),
    auditLogs: [],
    loginEvents: [],
    registeredUsers: [toPublicUser(user)],
    currentUser: toPublicUser(user),
  };
}

function getDeviceLabel(req: Request): string {
  const ua = req.get('user-agent') || '';
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/iPad/i.test(ua)) return 'iPad';
  if (/Android/i.test(ua)) return 'Android Phone';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Macintosh|Mac OS/i.test(ua)) return 'Mac';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Web Device';
}

function requireAuth(req: Request, res: Response, roles?: UserRole[]): StoredUser | null {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    res.status(401).json({ error: 'Authentication required.' });
    return null;
  }
  if (!verifyCsrfForCookieWrite(req, auth.usedCookie)) {
    res.status(403).json({ error: 'Invalid request origin.' });
    return null;
  }
  if (roles && !roles.includes(auth.user.role)) {
    res.status(403).json({ error: 'Insufficient permissions.' });
    return null;
  }
  return auth.user;
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '4mb' }));

app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/version', (_req: Request, res: Response) => {
  res.json({ version: db.version, updatedAt: db.updatedAt });
});

app.get('/api/owner/status', (_req: Request, res: Response) => {
  res.json(getOwnerStatus());
});

// One-time bootstrap claim for the single Owner Master account (locked once claimed or env-configured)
app.post('/api/owner/claim', (req: Request, res: Response) => {
  const envCfg = getEnvOwnerConfig();
  if (envCfg.configured) {
    res.status(409).json({
      error: 'Owner credentials are already configured in environment secrets. Please sign in as Owner.',
    });
    return;
  }
  if (db.users.some((u) => u.role === 'owner')) {
    res.status(409).json({
      error: 'The single Owner account has already been claimed. Please sign in with your Owner credentials.',
    });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const name = sanitizeText(body.name, 100);
  const email = sanitizeText(body.email, 160).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name) {
    res.status(400).json({ error: 'Please enter the owner name.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid owner email address.' });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Owner password must be at least 8 characters.' });
    return;
  }
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'That email is already registered to another account.' });
    return;
  }

  const now = new Date().toISOString();
  const device = getDeviceLabel(req);
  const ownerId = generateId('own');
  const { hash, salt } = hashPassword(password);

  const ownerUser: StoredUser = {
    id: ownerId,
    role: 'owner',
    name,
    email,
    preferredLanguage: 'en',
    joinedAt: now,
    lastLoginAt: now,
    loginCount: 1,
    accountStatus: 'active',
    passwordHash: hash,
    passwordSalt: salt,
  };

  db.users.push(ownerUser);
  db.loginEvents.unshift({
    id: generateId('login'),
    userId: ownerId,
    role: 'owner',
    name,
    email,
    detail: `Single Owner account claimed · ${device}`,
    timestamp: now,
  });
  db.auditLogs.unshift({
    id: generateId('aud'),
    action: 'USER_STATUS_CHANGED',
    actorName: name,
    actorRole: 'owner',
    targetLabel: email,
    details: 'Single Owner Master account initialized and locked.',
    timestamp: now,
  });

  const token = createSession(ownerId);
  saveDatabase(db);
  setSessionCookie(req, res, token);
  res.status(201).json({ token, state: buildStateForUser(ownerUser) });
});

app.get('/api/state', (req: Request, res: Response) => {
  const removed = pruneExpiredData(db);
  if (removed > 0) saveDatabase(db);
  const auth = getAuthenticatedUser(req);
  res.json(buildStateForUser(auth?.user ?? null));
});

// Registration (student, recruiter, or admin — owner blocked)
app.post('/api/auth/register', (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const roleRaw = body.role;
  if (roleRaw === 'owner') {
    res.status(403).json({ error: 'Only one Owner account is permitted and cannot be registered publicly.' });
    return;
  }
  const role: UserRole =
    typeof roleRaw === 'string' && VALID_SIGNUP_ROLES.has(roleRaw as UserRole)
      ? (roleRaw as UserRole)
      : 'student';

  const name = sanitizeText(body.name, 100);
  const email = sanitizeText(body.email, 160).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const langRaw = body.preferredLanguage;
  const preferredLanguage: SupportedLanguage =
    typeof langRaw === 'string' && VALID_LANGS.has(langRaw as SupportedLanguage)
      ? (langRaw as SupportedLanguage)
      : 'en';
  const companyName = sanitizeText(body.companyName, 120) || 'New Company';
  const designation = sanitizeText(body.designation, 120) || 'Talent Partner';

  if (!name) {
    res.status(400).json({ error: 'Please enter your full name.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
    return;
  }
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  if (role === 'admin') {
    const adminCount = db.users.filter((u) => u.role === 'admin').length;
    if (adminCount >= MAX_ADMIN_ACCOUNTS) {
      res.status(403).json({
        error: `Maximum limit of ${MAX_ADMIN_ACCOUNTS} administrator accounts has been reached.`,
      });
      return;
    }
  }

  const now = new Date().toISOString();
  const device = getDeviceLabel(req);
  const newId = generateId(role === 'student' ? 'stu' : role === 'recruiter' ? 'rec' : 'adm');
  const { hash, salt } = hashPassword(password);

  const newUser: StoredUser = {
    id: newId,
    role,
    name,
    email,
    preferredLanguage,
    joinedAt: now,
    lastLoginAt: now,
    loginCount: 1,
    accountStatus: 'active',
    passwordHash: hash,
    passwordSalt: salt,
  };

  let loginDetail = `Administrator account created · ${device}`;
  if (role === 'student') {
    const seq = getNextAnonymousSequence(db.students, db.nextStudentSequence);
    const anonId = formatAnonymousId(seq);
    db.nextStudentSequence = seq + 1;
    db.students.unshift({
      id: newId,
      anonymousId: anonId,
      fullName: name,
      email,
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
      preferredLanguage,
      skillPoints: 100,
      assessmentHistory: [],
      accountStatus: 'active',
      joinedAt: now,
      lastLoginAt: now,
      loginCount: 1,
    });
    loginDetail = `${anonId} · B.Tech (Computer Science) · Registered · ${device}`;
  } else if (role === 'recruiter') {
    db.recruiters.unshift({
      id: newId,
      fullName: name,
      email,
      designation,
      companyName,
      companyIndustry: 'Technology',
      companyLocation: 'India',
      accountStatus: 'active',
      joinedAt: now,
      lastLoginAt: now,
      loginCount: 1,
    });
    loginDetail = `${companyName} · ${designation} · Registered · ${device}`;
  }

  db.users.push(newUser);
  db.loginEvents.unshift({
    id: generateId('login'),
    userId: newId,
    role,
    name,
    email,
    detail: loginDetail,
    timestamp: now,
  });
  db.notifications.unshift({
    id: generateId('not'),
    audienceRole: role,
    userId: newId,
    category: 'profile-tip',
    title: 'Account created successfully',
    message:
      role === 'student'
        ? 'Complete your profile, add projects, and take a skill assessment to unlock blind matching.'
        : role === 'recruiter'
        ? 'Publish your first skill-weighted job post to evaluate anonymous candidates.'
        : 'Administrator dashboard is ready with live cross-device sync.',
    read: false,
    createdAt: now,
  });

  const token = createSession(newId);
  saveDatabase(db);
  setSessionCookie(req, res, token);
  res.status(201).json({ token, state: buildStateForUser(newUser) });
});

// Login (supports env-configured Owner override + claimed Owner + Admin + Recruiter + Student)
app.post('/api/auth/login', (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const email = sanitizeText(body.email, 160).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const now = new Date().toISOString();
  const device = getDeviceLabel(req);

  const envCfg = getEnvOwnerConfig();
  if (envCfg.configured && email === envCfg.email) {
    if (!timingSafeStringEqual(password, envCfg.password)) {
      res.status(401).json({ error: 'Invalid owner credentials.' });
      return;
    }
    let ownerUser = db.users.find((u) => u.role === 'owner');
    const { hash, salt } = hashPassword(crypto.randomBytes(24).toString('hex'));
    if (!ownerUser) {
      ownerUser = {
        id: 'own_master',
        role: 'owner',
        name: 'Platform Owner',
        email: envCfg.email,
        preferredLanguage: 'en',
        joinedAt: now,
        lastLoginAt: now,
        loginCount: 1,
        accountStatus: 'active',
        passwordHash: hash,
        passwordSalt: salt,
      };
      db.users.push(ownerUser);
    } else {
      ownerUser.email = envCfg.email;
      ownerUser.accountStatus = 'active';
      ownerUser.lastLoginAt = now;
      ownerUser.loginCount = (ownerUser.loginCount ?? 0) + 1;
    }
    db.loginEvents.unshift({
      id: generateId('login'),
      userId: ownerUser.id,
      role: 'owner',
      name: ownerUser.name,
      email: ownerUser.email,
      detail: `Owner master sign-in · ${device}`,
      timestamp: now,
    });
    const token = createSession(ownerUser.id);
    saveDatabase(db);
    setSessionCookie(req, res, token);
    res.json({ token, state: buildStateForUser(ownerUser) });
    return;
  }

  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (user.accountStatus === 'suspended') {
    res.status(403).json({ error: 'This account has been suspended.' });
    return;
  }

  if (user.role === 'student') {
    const stu = db.students.find((s) => s.id === user.id);
    if (stu?.accountStatus === 'suspended') {
      res.status(403).json({ error: 'This student account has been suspended by an administrator.' });
      return;
    }
  } else if (user.role === 'recruiter') {
    const rec = db.recruiters.find((r) => r.id === user.id);
    if (rec?.accountStatus === 'suspended') {
      res.status(403).json({ error: 'This recruiter account has been suspended by an administrator.' });
      return;
    }
  }

  user.lastLoginAt = now;
  user.loginCount = (user.loginCount ?? 0) + 1;

  let detail =
    user.role === 'owner' ? `Owner master sign-in · ${device}` : `Administrator sign-in · ${device}`;
  if (user.role === 'student') {
    const stu = db.students.find((s) => s.id === user.id);
    if (stu) {
      stu.lastLoginAt = now;
      stu.loginCount = (stu.loginCount ?? 0) + 1;
      detail = `${stu.anonymousId} · ${stu.degree || 'Student'} (${stu.branch || '—'})${
        stu.college ? ` · ${stu.college}` : ''
      } · ${device}`;
    } else {
      detail = `Student sign-in · ${device}`;
    }
  } else if (user.role === 'recruiter') {
    const rec = db.recruiters.find((r) => r.id === user.id);
    if (rec) {
      rec.lastLoginAt = now;
      rec.loginCount = (rec.loginCount ?? 0) + 1;
      detail = `${rec.companyName} · ${rec.designation} · ${rec.companyLocation} · ${device}`;
    } else {
      detail = `Recruiter sign-in · ${device}`;
    }
  }

  db.loginEvents.unshift({
    id: generateId('login'),
    userId: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    detail,
    timestamp: now,
  });

  const token = createSession(user.id);
  saveDatabase(db);
  setSessionCookie(req, res, token);
  res.json({ token, state: buildStateForUser(user) });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  const auth = getAuthenticatedUser(req);
  if (auth && !verifyCsrfForCookieWrite(req, auth.usedCookie)) {
    res.status(403).json({ error: 'Invalid request origin.' });
    return;
  }
  const authHeader = req.get('authorization');
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = authHeader?.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : cookies[SESSION_COOKIE_NAME];
  if (rawToken) {
    const tokenHash = hashSessionToken(rawToken);
    db.sessions = db.sessions.filter((s) => s.tokenHash !== tokenHash);
    saveDatabase(db, false);
  }
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

// Student profile & evidence endpoints
app.put('/api/students/:id/profile', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['student', 'admin', 'owner']);
  if (!user) return;
  const studentId = req.params.id;
  if (user.role === 'student' && user.id !== studentId) {
    res.status(403).json({ error: 'You can only edit your own profile.' });
    return;
  }
  const stu = db.students.find((s) => s.id === studentId);
  if (!stu) {
    res.status(404).json({ error: 'Student profile not found.' });
    return;
  }
  const patch = req.body as Record<string, unknown>;
  if (typeof patch.fullName === 'string' && patch.fullName.trim()) {
    stu.fullName = sanitizeText(patch.fullName, 100);
    const owner = db.users.find((u) => u.id === studentId);
    if (owner) owner.name = stu.fullName;
  }
  if (typeof patch.phone === 'string') stu.phone = sanitizeText(patch.phone, 40);
  if (typeof patch.gender === 'string') stu.gender = sanitizeText(patch.gender, 40);
  if (typeof patch.city === 'string') stu.city = sanitizeText(patch.city, 80);
  if (typeof patch.state === 'string') stu.state = sanitizeText(patch.state, 80);
  if (typeof patch.degree === 'string') stu.degree = sanitizeText(patch.degree, 80);
  if (typeof patch.branch === 'string') stu.branch = sanitizeText(patch.branch, 100);
  if (typeof patch.college === 'string') stu.college = sanitizeText(patch.college, 140);
  if (typeof patch.university === 'string') stu.university = sanitizeText(patch.university, 140);
  if (typeof patch.graduationYear === 'number' && patch.graduationYear >= 1990 && patch.graduationYear <= 2040) {
    stu.graduationYear = Math.round(patch.graduationYear);
  }
  if (typeof patch.bio === 'string') stu.bio = sanitizeText(patch.bio, 1200);
  if (typeof patch.resumeFileName === 'string') stu.resumeFileName = sanitizeText(patch.resumeFileName, 160);
  if ('photoUrl' in patch) {
    if (patch.photoUrl === undefined || patch.photoUrl === null || patch.photoUrl === '') {
      stu.photoUrl = undefined;
    } else {
      const safePhoto = sanitizePhotoDataUrl(patch.photoUrl);
      if (!safePhoto) {
        res.status(400).json({ error: 'Invalid profile photo. Please upload a PNG, JPG, or WebP image under 2 MB.' });
        return;
      }
      stu.photoUrl = safePhoto;
    }
  }
  if ('githubUrl' in patch) stu.githubUrl = sanitizeHttpUrl(patch.githubUrl);
  if ('portfolioUrl' in patch) stu.portfolioUrl = sanitizeHttpUrl(patch.portfolioUrl);
  if (typeof patch.preferredLanguage === 'string' && VALID_LANGS.has(patch.preferredLanguage as SupportedLanguage)) {
    stu.preferredLanguage = patch.preferredLanguage as SupportedLanguage;
  }
  if (Array.isArray(patch.softSkills)) {
    stu.softSkills = patch.softSkills.slice(0, 30).map((x) => sanitizeText(x, 60)).filter(Boolean);
  }
  if (Array.isArray(patch.programmingLanguages)) {
    stu.programmingLanguages = patch.programmingLanguages.slice(0, 30).map((x) => sanitizeText(x, 60)).filter(Boolean);
  }
  if (Array.isArray(patch.preferredRoles)) {
    stu.preferredRoles = patch.preferredRoles.slice(0, 20).map((x) => sanitizeText(x, 80)).filter(Boolean);
  }
  if (Array.isArray(patch.achievements)) {
    stu.achievements = patch.achievements.slice(0, 30).map((x) => sanitizeText(x, 160)).filter(Boolean);
  }
  if (Array.isArray(patch.technicalSkills)) {
    const verifiedMap = new Map(
      stu.technicalSkills.filter((sk) => sk.status === 'verified').map((sk) => [sk.name.toLowerCase(), sk])
    );
    stu.technicalSkills = patch.technicalSkills
      .slice(0, 40)
      .map((item) => {
        const obj = item as Record<string, unknown>;
        const skillName = sanitizeText(obj.name, 60);
        if (!skillName) return null;
        const existingVerified = verifiedMap.get(skillName.toLowerCase());
        if (existingVerified) return existingVerified;
        const prof = Math.max(0, Math.min(100, Number(obj.proficiency) || 50));
        return { name: skillName, proficiency: Math.round(prof), status: 'self-declared' as const };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }
  if (Array.isArray(patch.internships)) {
    stu.internships = patch.internships.slice(0, 20).map((item) => {
      const obj = item as Record<string, unknown>;
      return {
        id: sanitizeText(obj.id, 64) || generateId('int'),
        role: sanitizeText(obj.role, 100),
        company: sanitizeText(obj.company, 100),
        duration: sanitizeText(obj.duration, 60),
        description: sanitizeText(obj.description, 600),
      };
    });
  }

  saveDatabase(db);
  res.json({ state: buildStateForUser(user) });
});

app.post('/api/students/:id/projects', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['student', 'admin', 'owner']);
  if (!user) return;
  const studentId = req.params.id;
  if (user.role === 'student' && user.id !== studentId) {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  const stu = db.students.find((s) => s.id === studentId);
  if (!stu) {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }
  const body = req.body as Record<string, unknown>;
  const created: ProjectItem = {
    id: generateId('proj'),
    title: sanitizeText(body.title, 120) || 'Untitled Project',
    description: sanitizeText(body.description, 1200),
    skills: Array.isArray(body.skills)
      ? body.skills.slice(0, 20).map((s) => sanitizeText(s, 50)).filter(Boolean)
      : [],
    repoUrl: sanitizeHttpUrl(body.repoUrl),
    liveUrl: sanitizeHttpUrl(body.liveUrl),
    qualityScore: Math.max(0, Math.min(100, Math.round(Number(body.qualityScore) || 70))),
    evidenceNote: sanitizeText(body.evidenceNote, 400) || undefined,
    createdAt: new Date().toISOString(),
  };
  stu.projects.unshift(created);
  stu.skillPoints += 120;
  saveDatabase(db);
  res.status(201).json({ state: buildStateForUser(user) });
});

app.delete('/api/students/:id/projects/:projectId', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['student', 'admin', 'owner']);
  if (!user) return;
  const studentId = req.params.id;
  if (user.role === 'student' && user.id !== studentId) {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  const stu = db.students.find((s) => s.id === studentId);
  if (!stu) {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }
  stu.projects = stu.projects.filter((p) => p.id !== req.params.projectId);
  saveDatabase(db);
  res.json({ state: buildStateForUser(user) });
});

app.post('/api/students/:id/certificates', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['student', 'admin', 'owner']);
  if (!user) return;
  const studentId = req.params.id;
  if (user.role === 'student' && user.id !== studentId) {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  const stu = db.students.find((s) => s.id === studentId);
  if (!stu) {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }
  const body = req.body as Record<string, unknown>;
  const created: CertificateItem = {
    id: generateId('cert'),
    title: sanitizeText(body.title, 140) || 'Certificate',
    issuer: sanitizeText(body.issuer, 120),
    issueDate: sanitizeText(body.issueDate, 40),
    skills: Array.isArray(body.skills)
      ? body.skills.slice(0, 20).map((s) => sanitizeText(s, 50)).filter(Boolean)
      : [],
    fileName: sanitizeText(body.fileName, 160) || undefined,
    credentialUrl: sanitizeHttpUrl(body.credentialUrl),
    documentStatus: 'self-uploaded',
  };
  stu.certificates.unshift(created);
  stu.skillPoints += 60;
  saveDatabase(db);
  res.status(201).json({ state: buildStateForUser(user) });
});

app.delete('/api/students/:id/certificates/:certId', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['student', 'admin', 'owner']);
  if (!user) return;
  const studentId = req.params.id;
  if (user.role === 'student' && user.id !== studentId) {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  const stu = db.students.find((s) => s.id === studentId);
  if (!stu) {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }
  stu.certificates = stu.certificates.filter((c) => c.id !== req.params.certId);
  saveDatabase(db);
  res.json({ state: buildStateForUser(user) });
});

app.post('/api/students/:id/assessments', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['student', 'admin', 'owner']);
  if (!user) return;
  const studentId = req.params.id;
  if (user.role === 'student' && user.id !== studentId) {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  const stu = db.students.find((s) => s.id === studentId);
  if (!stu) {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }
  const body = req.body as Record<string, unknown>;
  const skill = sanitizeText(body.skill, 60);
  if (!skill) {
    res.status(400).json({ error: 'Skill name is required.' });
    return;
  }
  const mcqScore = Math.max(0, Math.min(100, Math.round(Number(body.mcqScore) || 0)));
  const codingScore = Math.max(0, Math.min(100, Math.round(Number(body.codingScore) || 0)));
  const totalScore = Math.max(0, Math.min(100, Math.round(Number(body.totalScore) || 0)));
  const passed = totalScore >= 65;
  const badge = totalScore >= 88 ? 'Top Scorer' : passed ? 'Verified Practitioner' : undefined;
  const now = new Date().toISOString();

  const historyItem: AssessmentHistoryItem = {
    id: generateId('ah'),
    skill,
    mcqScore,
    codingScore,
    totalScore,
    passed,
    badge,
    takenAt: now,
  };
  stu.assessmentHistory.unshift(historyItem);
  stu.skillPoints += passed ? 220 : 60;

  const existingIdx = stu.technicalSkills.findIndex(
    (sk) => sk.name.toLowerCase() === skill.toLowerCase()
  );
  if (existingIdx >= 0) {
    const existing = stu.technicalSkills[existingIdx];
    stu.technicalSkills[existingIdx] = {
      ...existing,
      proficiency: Math.max(existing.proficiency, totalScore),
      status: passed ? 'verified' : existing.status,
      verifiedScore: passed ? Math.max(existing.verifiedScore ?? 0, totalScore) : existing.verifiedScore,
      verifiedAt: passed ? now : existing.verifiedAt,
    };
  } else {
    stu.technicalSkills.push({
      name: skill,
      proficiency: totalScore,
      status: passed ? 'verified' : 'self-declared',
      verifiedScore: passed ? totalScore : undefined,
      verifiedAt: passed ? now : undefined,
    });
  }

  db.notifications.unshift({
    id: generateId('not'),
    audienceRole: 'student',
    userId: studentId,
    category: 'assessment',
    title: passed ? `${skill} skill verified` : `${skill} assessment completed`,
    message: `Score: ${totalScore}/100 (MCQ ${mcqScore}%, Coding ${codingScore}%). ${
      passed ? `Earned badge: ${badge}.` : 'Score 65+ to verify this skill.'
    }`,
    read: false,
    createdAt: now,
  });
  db.auditLogs.unshift({
    id: generateId('aud'),
    action: 'ASSESSMENT_COMPLETED',
    actorName: stu.fullName,
    actorRole: 'student',
    targetLabel: skill,
    details: `Completed assessment with total score ${totalScore}/100 (${passed ? 'Verified' : 'Attempt logged'}).`,
    timestamp: now,
  });

  saveDatabase(db);
  res.status(201).json({ state: buildStateForUser(user) });
});

// Jobs
app.post('/api/jobs', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['recruiter', 'admin', 'owner']);
  if (!user) return;
  const body = req.body as Record<string, unknown>;
  const now = new Date().toISOString();
  const created: JobOpportunity = {
    id: generateId('job'),
    recruiterId: user.id,
    companyName: sanitizeText(body.companyName, 120) || 'Company',
    title: sanitizeText(body.title, 140) || 'Untitled Opportunity',
    description: sanitizeText(body.description, 3000),
    requiredSkills: Array.isArray(body.requiredSkills)
      ? body.requiredSkills.slice(0, 30).map((s) => sanitizeText(s, 60)).filter(Boolean)
      : [],
    skillImportance: sanitizeSkillImportance(body.skillImportance),
    minProficiency: Math.max(0, Math.min(100, Math.round(Number(body.minProficiency) || 70))),
    requiredEducation: sanitizeText(body.requiredEducation, 120) || undefined,
    experienceLevel: (sanitizeText(body.experienceLevel, 40) || 'Fresher (0 yrs)') as JobOpportunity['experienceLevel'],
    location: sanitizeText(body.location, 120) || 'Remote',
    workMode: (sanitizeText(body.workMode, 20) || 'Remote') as JobOpportunity['workMode'],
    jobType: (sanitizeText(body.jobType, 40) || 'Internship') as JobOpportunity['jobType'],
    salaryMin: Math.max(0, Number(body.salaryMin) || 0),
    salaryMax: Math.max(0, Number(body.salaryMax) || 0),
    salaryPeriod: (sanitizeText(body.salaryPeriod, 20) || 'month') as JobOpportunity['salaryPeriod'],
    deadline: sanitizeText(body.deadline, 40),
    vacancies: Math.max(1, Math.round(Number(body.vacancies) || 1)),
    weights: sanitizeWeights(body.weights),
    status: 'active',
    postedAt: now,
  };

  db.jobs.unshift(created);
  db.auditLogs.unshift({
    id: generateId('aud'),
    action: 'JOB_CREATED',
    actorName: user.name,
    actorRole: user.role,
    targetLabel: created.title,
    details: `Published ${created.jobType} opportunity (${created.companyName}) with custom scoring weights.`,
    timestamp: now,
  });
  db.notifications.unshift({
    id: generateId('not'),
    audienceRole: 'student',
    category: 'opportunity',
    title: `New ${created.jobType}: ${created.title}`,
    message: `${created.companyName} is hiring for ${created.requiredSkills.slice(0, 3).join(', ')}.`,
    read: false,
    createdAt: now,
  });

  saveDatabase(db);
  res.status(201).json({ job: created, state: buildStateForUser(user) });
});

app.patch('/api/jobs/:id', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['recruiter', 'admin', 'owner']);
  if (!user) return;
  const job = db.jobs.find((j) => j.id === req.params.id);
  if (!job) {
    res.status(404).json({ error: 'Job not found.' });
    return;
  }
  if (user.role === 'recruiter' && job.recruiterId !== user.id) {
    res.status(403).json({ error: 'You can only update your own opportunities.' });
    return;
  }
  const patch = req.body as Record<string, unknown>;
  if (typeof patch.title === 'string') job.title = sanitizeText(patch.title, 140);
  if (typeof patch.companyName === 'string') job.companyName = sanitizeText(patch.companyName, 120);
  if (typeof patch.description === 'string') job.description = sanitizeText(patch.description, 3000);
  if (typeof patch.location === 'string') job.location = sanitizeText(patch.location, 120);
  if (typeof patch.deadline === 'string') job.deadline = sanitizeText(patch.deadline, 40);
  if (typeof patch.vacancies === 'number') job.vacancies = Math.max(1, Math.round(patch.vacancies));
  if (typeof patch.minProficiency === 'number') {
    job.minProficiency = Math.max(0, Math.min(100, Math.round(patch.minProficiency)));
  }
  if (typeof patch.salaryMin === 'number') job.salaryMin = Math.max(0, patch.salaryMin);
  if (typeof patch.salaryMax === 'number') job.salaryMax = Math.max(0, patch.salaryMax);
  if (patch.status === 'active' || patch.status === 'closed') job.status = patch.status;
  if (Array.isArray(patch.requiredSkills)) {
    job.requiredSkills = patch.requiredSkills.slice(0, 30).map((s) => sanitizeText(s, 60)).filter(Boolean);
  }
  if (patch.weights && typeof patch.weights === 'object') {
    job.weights = sanitizeWeights(patch.weights);
  }
  saveDatabase(db);
  res.json({ state: buildStateForUser(user) });
});

app.delete('/api/jobs/:id', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['recruiter', 'admin', 'owner']);
  if (!user) return;
  const target = db.jobs.find((j) => j.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'Job not found.' });
    return;
  }
  if (user.role === 'recruiter' && target.recruiterId !== user.id) {
    res.status(403).json({ error: 'You can only delete your own opportunities.' });
    return;
  }
  db.jobs = db.jobs.filter((j) => j.id !== req.params.id);
  db.applications = db.applications.filter((a) => a.jobId !== req.params.id);
  db.auditLogs.unshift({
    id: generateId('aud'),
    action: 'JOB_DELETED',
    actorName: user.name,
    actorRole: user.role,
    targetLabel: target.title,
    details: `Removed opportunity listing from ${target.companyName}.`,
    timestamp: new Date().toISOString(),
  });
  saveDatabase(db);
  res.json({ state: buildStateForUser(user) });
});

// Applications
app.post('/api/jobs/:id/apply', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['student']);
  if (!user) return;
  const jobId = req.params.id;
  const job = db.jobs.find((j) => j.id === jobId);
  const student = db.students.find((s) => s.id === user.id);
  if (!job || !student) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }
  if (db.applications.some((a) => a.jobId === jobId && a.studentId === user.id)) {
    res.status(409).json({ error: 'You have already applied to this opportunity.' });
    return;
  }
  const body = req.body as Record<string, unknown>;
  const now = new Date().toISOString();
  const newApp: JobApplication = {
    id: generateId('app'),
    jobId,
    studentId: user.id,
    status: 'applied',
    identityRevealed: false,
    coverNote: sanitizeText(body.coverNote, 1000) || undefined,
    appliedAt: now,
    updatedAt: now,
  };
  db.applications.unshift(newApp);
  db.notifications.unshift(
    {
      id: generateId('not'),
      audienceRole: 'student',
      userId: user.id,
      category: 'application',
      title: 'Application submitted anonymously',
      message: `Your profile (${student.anonymousId}) was submitted for ${job.title} at ${job.companyName}.`,
      read: false,
      createdAt: now,
    },
    {
      id: generateId('not'),
      audienceRole: 'recruiter',
      userId: job.recruiterId,
      category: 'application',
      title: `New anonymous applicant: ${student.anonymousId}`,
      message: `Applied to ${job.title}. Review skills and match breakdown in Blind Candidates.`,
      read: false,
      createdAt: now,
    }
  );
  db.auditLogs.unshift({
    id: generateId('aud'),
    action: 'APPLICATION_SUBMITTED',
    actorName: student.anonymousId,
    actorRole: 'student',
    targetLabel: job.title,
    details: `Blind application submitted to ${job.companyName}. PII masked.`,
    timestamp: now,
  });

  saveDatabase(db);
  res.status(201).json({ state: buildStateForUser(user) });
});

app.patch('/api/applications/:id/status', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['recruiter', 'admin', 'owner']);
  if (!user) return;
  const appRecord = db.applications.find((a) => a.id === req.params.id);
  if (!appRecord) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }
  const job = db.jobs.find((j) => j.id === appRecord.jobId);
  if (user.role === 'recruiter' && job && job.recruiterId !== user.id) {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  const statusRaw = (req.body as Record<string, unknown>).status;
  if (typeof statusRaw !== 'string' || !VALID_APP_STATUSES.has(statusRaw as ApplicationStatus)) {
    res.status(400).json({ error: 'Invalid application status.' });
    return;
  }
  const status = statusRaw as ApplicationStatus;
  const now = new Date().toISOString();
  appRecord.status = status;
  appRecord.updatedAt = now;

  const student = db.students.find((s) => s.id === appRecord.studentId);
  if (status === 'shortlisted' && student && job) {
    db.auditLogs.unshift({
      id: generateId('aud'),
      action: 'CANDIDATE_SHORTLISTED',
      actorName: user.name,
      actorRole: user.role,
      targetLabel: student.anonymousId,
      details: `Shortlisted anonymously for ${job.title} (${job.companyName}).`,
      timestamp: now,
    });
    db.notifications.unshift({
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

  saveDatabase(db);
  res.json({ state: buildStateForUser(user) });
});

app.post('/api/applications/:id/reveal', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['recruiter', 'admin', 'owner']);
  if (!user) return;
  const appRecord = db.applications.find((a) => a.id === req.params.id);
  if (!appRecord) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }
  const job = db.jobs.find((j) => j.id === appRecord.jobId);
  if (user.role === 'recruiter' && job && job.recruiterId !== user.id) {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  if (appRecord.status !== 'shortlisted' && appRecord.status !== 'interview') {
    res.status(400).json({ error: 'Candidates must be shortlisted before identity can be revealed.' });
    return;
  }
  if (!appRecord.identityRevealed) {
    const now = new Date().toISOString();
    const student = db.students.find((s) => s.id === appRecord.studentId);
    appRecord.identityRevealed = true;
    appRecord.revealedByRecruiterId = user.id;
    appRecord.revealedAt = now;
    appRecord.updatedAt = now;

    db.auditLogs.unshift({
      id: generateId('aud'),
      action: 'IDENTITY_REVEALED',
      actorName: user.name,
      actorRole: user.role,
      targetLabel: student?.anonymousId || appRecord.studentId,
      details: `Authorized identity reveal after shortlisting for ${job?.title || appRecord.jobId} (${job?.companyName || ''}).`,
      timestamp: now,
    });
    db.notifications.unshift(
      {
        id: generateId('not'),
        audienceRole: 'student',
        userId: appRecord.studentId,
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
        message: `${user.name} revealed ${student?.anonymousId} for ${job?.title}.`,
        read: false,
        createdAt: now,
      }
    );
    saveDatabase(db);
  }
  res.json({ state: buildStateForUser(user) });
});

// Notifications
app.post('/api/notifications/:id/read', (req: Request, res: Response) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const notif = db.notifications.find((n) => n.id === req.params.id);
  if (notif && (!notif.userId || notif.userId === user.id || isAdminOrOwner(user.role))) {
    notif.read = true;
    saveDatabase(db);
  }
  res.json({ state: buildStateForUser(user) });
});

app.post('/api/notifications/read-all', (req: Request, res: Response) => {
  const user = requireAuth(req, res);
  if (!user) return;
  for (const n of db.notifications) {
    if (
      isAdminOrOwner(user.role) ||
      ((n.audienceRole === user.role || n.audienceRole === 'all') && (!n.userId || n.userId === user.id))
    ) {
      n.read = true;
    }
  }
  saveDatabase(db);
  res.json({ state: buildStateForUser(user) });
});

// Admin & Owner User Governance
app.patch('/api/admin/users/:role/:id/status', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['admin', 'owner']);
  if (!user) return;
  const role = req.params.role;
  const targetId = req.params.id;
  if (role !== 'student' && role !== 'recruiter' && role !== 'admin') {
    res.status(400).json({ error: 'Invalid user role.' });
    return;
  }
  if (role === 'admin' && user.role !== 'owner') {
    res.status(403).json({ error: 'Only the single Owner account can suspend or activate Admins.' });
    return;
  }

  let targetName = targetId;
  let nextStatus: 'active' | 'suspended' = 'active';
  const storedUser = db.users.find((u) => u.id === targetId && u.role === role);

  if (role === 'student') {
    const stu = db.students.find((s) => s.id === targetId);
    if (!stu) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    stu.accountStatus = stu.accountStatus === 'active' ? 'suspended' : 'active';
    targetName = stu.fullName;
    nextStatus = stu.accountStatus;
  } else if (role === 'recruiter') {
    const rec = db.recruiters.find((r) => r.id === targetId);
    if (!rec) {
      res.status(404).json({ error: 'Recruiter not found.' });
      return;
    }
    rec.accountStatus = rec.accountStatus === 'active' ? 'suspended' : 'active';
    targetName = rec.fullName;
    nextStatus = rec.accountStatus;
  } else {
    if (!storedUser) {
      res.status(404).json({ error: 'Admin account not found.' });
      return;
    }
    storedUser.accountStatus = storedUser.accountStatus === 'active' ? 'suspended' : 'active';
    targetName = storedUser.name;
    nextStatus = storedUser.accountStatus;
  }

  if (storedUser) {
    storedUser.accountStatus = nextStatus;
    if (nextStatus === 'suspended') {
      db.sessions = db.sessions.filter((s) => s.userId !== targetId);
    }
  }

  db.auditLogs.unshift({
    id: generateId('aud'),
    action: 'USER_STATUS_CHANGED',
    actorName: user.name,
    actorRole: user.role,
    targetLabel: targetName,
    details: `Updated ${role} account status to ${nextStatus}.`,
    timestamp: new Date().toISOString(),
  });
  saveDatabase(db);
  res.json({ state: buildStateForUser(user) });
});

app.delete('/api/admin/users/:role/:id', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['admin', 'owner']);
  if (!user) return;
  const role = req.params.role;
  const targetId = req.params.id;
  if (role !== 'student' && role !== 'recruiter' && role !== 'admin') {
    res.status(400).json({ error: 'Invalid user role.' });
    return;
  }
  if (role === 'admin' && user.role !== 'owner') {
    res.status(403).json({ error: 'Only the single Owner account can remove Admins.' });
    return;
  }

  const targetUser = db.users.find((u) => u.id === targetId && u.role === role);
  let targetLabel = targetUser?.name || targetId;

  if (role === 'student') {
    const stu = db.students.find((s) => s.id === targetId);
    if (!stu && !targetUser) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    targetLabel = stu ? `${stu.fullName} (${stu.anonymousId})` : targetLabel;
    db.students = db.students.filter((s) => s.id !== targetId);
    db.applications = db.applications.filter((a) => a.studentId !== targetId);
  } else if (role === 'recruiter') {
    const rec = db.recruiters.find((r) => r.id === targetId);
    if (!rec && !targetUser) {
      res.status(404).json({ error: 'Recruiter not found.' });
      return;
    }
    targetLabel = rec ? `${rec.fullName} (${rec.companyName})` : targetLabel;
    const removedJobIds = new Set(db.jobs.filter((j) => j.recruiterId === targetId).map((j) => j.id));
    db.recruiters = db.recruiters.filter((r) => r.id !== targetId);
    db.jobs = db.jobs.filter((j) => j.recruiterId !== targetId);
    db.applications = db.applications.filter((a) => !removedJobIds.has(a.jobId));
  } else if (!targetUser) {
    res.status(404).json({ error: 'Admin account not found.' });
    return;
  }

  db.users = db.users.filter((u) => u.id !== targetId);
  db.sessions = db.sessions.filter((s) => s.userId !== targetId);
  db.loginEvents = db.loginEvents.filter((ev) => ev.userId !== targetId);

  db.auditLogs.unshift({
    id: generateId('aud'),
    action: 'USER_STATUS_CHANGED',
    actorName: user.name,
    actorRole: user.role,
    targetLabel,
    details: `Permanently removed ${role} account.`,
    timestamp: new Date().toISOString(),
  });
  saveDatabase(db);
  res.json({ state: buildStateForUser(user) });
});

// Retention & Session Time Settings (Admin & Owner)
app.patch('/api/admin/settings', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['admin', 'owner']);
  if (!user) return;
  const body = req.body as Record<string, unknown>;
  if ('retentionHours' in body) {
    const rh = Number(body.retentionHours);
    if (!ALLOWED_RETENTION_HOURS.has(rh)) {
      res.status(400).json({ error: 'Unsupported retention duration.' });
      return;
    }
    db.settings.retentionHours = rh;
  }
  if ('sessionTtlHours' in body) {
    const sh = Number(body.sessionTtlHours);
    if (!ALLOWED_SESSION_HOURS.has(sh)) {
      res.status(400).json({ error: 'Unsupported session duration.' });
      return;
    }
    db.settings.sessionTtlHours = sh;
  }

  const pruned = pruneExpiredData(db);
  db.auditLogs.unshift({
    id: generateId('aud'),
    action: 'USER_STATUS_CHANGED',
    actorName: user.name,
    actorRole: user.role,
    targetLabel: 'Retention Settings',
    details: `Retention set to ${
      db.settings.retentionHours === 0 ? 'Keep Forever' : `${db.settings.retentionHours} hr`
    }, session TTL ${db.settings.sessionTtlHours} hr (${pruned} expired item(s) pruned).`,
    timestamp: new Date().toISOString(),
  });
  saveDatabase(db);
  res.json({ pruned, state: buildStateForUser(user) });
});

app.post('/api/admin/prune', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['admin', 'owner']);
  if (!user) return;
  const pruned = pruneExpiredData(db);
  saveDatabase(db);
  res.json({ pruned, state: buildStateForUser(user) });
});

// Scoped Reset (Admin: 'all' | 'logins'; Owner: any scope; single Owner always preserved)
app.post('/api/admin/reset', (req: Request, res: Response) => {
  const user = requireAuth(req, res, ['admin', 'owner']);
  if (!user) return;
  const body = (req.body || {}) as Record<string, unknown>;
  const scopeRaw = typeof body.scope === 'string' ? body.scope : 'all';
  const scope = (
    ['all', 'students', 'recruiters', 'admins', 'logins', 'jobs'].includes(scopeRaw)
      ? scopeRaw
      : 'all'
  ) as ResetScope;

  if (user.role === 'admin' && scope !== 'all' && scope !== 'logins') {
    res.status(403).json({ error: 'Only the Owner account can perform targeted role resets.' });
    return;
  }

  const ownerAccount = db.users.find((u) => u.role === 'owner');
  const currentSettings = { ...db.settings };
  const now = new Date().toISOString();

  if (scope === 'logins') {
    db.loginEvents = user.role === 'owner' ? [] : db.loginEvents.filter((ev) => ev.role === 'owner');
    saveDatabase(db);
    res.json({ ok: true, state: buildStateForUser(user) });
    return;
  }

  if (scope === 'students') {
    const studentIds = new Set(db.students.map((s) => s.id));
    db.students = [];
    db.nextStudentSequence = 0;
    db.applications = [];
    db.users = db.users.filter((u) => u.role !== 'student');
    db.sessions = db.sessions.filter((s) => !studentIds.has(s.userId));
    db.loginEvents = db.loginEvents.filter((ev) => ev.role !== 'student');
    db.auditLogs.unshift({
      id: generateId('aud'),
      action: 'USER_STATUS_CHANGED',
      actorName: user.name,
      actorRole: user.role,
      targetLabel: 'All Students',
      details: 'Owner cleared all student accounts and reset ANS sequence to ANS000.',
      timestamp: now,
    });
    saveDatabase(db);
    res.json({ ok: true, state: buildStateForUser(user) });
    return;
  }

  if (scope === 'recruiters') {
    const recIds = new Set(db.recruiters.map((r) => r.id));
    db.recruiters = [];
    db.jobs = db.jobs.filter((j) => !recIds.has(j.recruiterId));
    const activeJobIds = new Set(db.jobs.map((j) => j.id));
    db.applications = db.applications.filter((a) => activeJobIds.has(a.jobId));
    db.users = db.users.filter((u) => u.role !== 'recruiter');
    db.sessions = db.sessions.filter((s) => !recIds.has(s.userId));
    db.loginEvents = db.loginEvents.filter((ev) => ev.role !== 'recruiter');
    db.auditLogs.unshift({
      id: generateId('aud'),
      action: 'USER_STATUS_CHANGED',
      actorName: user.name,
      actorRole: user.role,
      targetLabel: 'All Recruiters',
      details: 'Owner cleared all recruiter accounts and their job postings.',
      timestamp: now,
    });
    saveDatabase(db);
    res.json({ ok: true, state: buildStateForUser(user) });
    return;
  }

  if (scope === 'admins') {
    const adminIds = new Set(db.users.filter((u) => u.role === 'admin').map((u) => u.id));
    db.users = db.users.filter((u) => u.role !== 'admin');
    db.sessions = db.sessions.filter((s) => !adminIds.has(s.userId));
    db.loginEvents = db.loginEvents.filter((ev) => ev.role !== 'admin');
    db.auditLogs.unshift({
      id: generateId('aud'),
      action: 'USER_STATUS_CHANGED',
      actorName: user.name,
      actorRole: user.role,
      targetLabel: 'All Admins',
      details: 'Owner removed all administrator accounts (all 5 admin slots freed).',
      timestamp: now,
    });
    saveDatabase(db);
    res.json({ ok: true, state: buildStateForUser(user) });
    return;
  }

  if (scope === 'jobs') {
    db.jobs = [];
    db.applications = [];
    db.auditLogs.unshift({
      id: generateId('aud'),
      action: 'JOB_DELETED',
      actorName: user.name,
      actorRole: user.role,
      targetLabel: 'All Jobs',
      details: 'Owner cleared all job postings and applications.',
      timestamp: now,
    });
    saveDatabase(db);
    res.json({ ok: true, state: buildStateForUser(user) });
    return;
  }

  // Full platform reset — preserve the single Owner account if claimed so master access isn't lost
  db = createEmptyDb(ownerAccount, currentSettings);
  if (user.role === 'owner' && ownerAccount) {
    const newToken = createSession(ownerAccount.id);
    saveDatabase(db);
    setSessionCookie(req, res, newToken);
    res.json({ ok: true, token: newToken, state: buildStateForUser(ownerAccount) });
    return;
  }
  saveDatabase(db);
  clearSessionCookie(req, res);
  res.json({ ok: true, state: buildStateForUser(null) });
});

// Mount Vite middleware in dev or serve built static files in production
async function startServer() {
  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KAUSHLIFY server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
