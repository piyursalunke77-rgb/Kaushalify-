export type UserRole = 'student' | 'recruiter' | 'admin' | 'owner';

export type SupportedLanguage =
  | 'en'
  | 'hi'
  | 'mr'
  | 'sa'
  | 'gu'
  | 'bn'
  | 'ta'
  | 'te'
  | 'kn'
  | 'ml'
  | 'pa'
  | 'ur';

export interface LanguageOption {
  code: SupportedLanguage;
  nativeName: string;
  englishName: string;
  dir?: 'ltr' | 'rtl';
}

export type AppRoute =
  | 'landing'
  | 'about'
  | 'how-it-works'
  | 'opportunities'
  | 'job-details'
  | 'login'
  | 'register'
  | 'student-dashboard'
  | 'student-profile'
  | 'skill-assessment'
  | 'projects-certs'
  | 'student-applications'
  | 'recruiter-dashboard'
  | 'manage-jobs'
  | 'blind-candidates'
  | 'candidate-comparison'
  | 'shortlist-management'
  | 'admin-dashboard'
  | 'analytics-reports'
  | 'notifications'
  | 'settings';

export type SkillVerificationStatus = 'self-declared' | 'verified';

export interface StudentSkill {
  name: string;
  proficiency: number; // 0-100
  status: SkillVerificationStatus;
  verifiedScore?: number;
  verifiedAt?: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  skills: string[];
  repoUrl?: string;
  liveUrl?: string;
  qualityScore: number; // 0-100 rubric estimate for demo scoring
  evidenceNote?: string;
  createdAt: string;
}

export interface CertificateItem {
  id: string;
  title: string;
  issuer: string;
  issueDate: string;
  skills: string[];
  fileName?: string;
  documentStatus: 'self-uploaded'; // Honesty label: not independently verified
  credentialUrl?: string;
}

export interface AssessmentHistoryItem {
  id: string;
  skill: string;
  mcqScore: number;
  codingScore: number;
  totalScore: number;
  passed: boolean;
  badge?: string;
  takenAt: string;
}

export interface InternshipExperience {
  id: string;
  role: string;
  company: string;
  duration: string;
  description: string;
}

export interface StudentProfile {
  id: string;
  anonymousId: string;
  fullName: string;
  email: string;
  phone: string;
  gender: string;
  photoUrl?: string;
  city: string;
  state: string;
  degree: string;
  branch: string;
  college: string;
  university: string;
  graduationYear: number;
  bio: string;
  technicalSkills: StudentSkill[];
  softSkills: string[];
  programmingLanguages: string[];
  projects: ProjectItem[];
  certificates: CertificateItem[];
  internships: InternshipExperience[];
  achievements: string[];
  resumeFileName?: string;
  portfolioUrl?: string;
  githubUrl?: string;
  preferredRoles: string[];
  preferredLanguage: SupportedLanguage;
  skillPoints: number;
  assessmentHistory: AssessmentHistoryItem[];
  accountStatus: 'active' | 'suspended';
  joinedAt: string;
  lastLoginAt?: string;
  loginCount?: number;
}

export interface RecruiterProfile {
  id: string;
  fullName: string;
  email: string;
  designation: string;
  companyName: string;
  companyIndustry: string;
  companyLocation: string;
  photoUrl?: string;
  accountStatus: 'active' | 'suspended';
  joinedAt: string;
  lastLoginAt?: string;
  loginCount?: number;
}

export interface AdminProfile {
  id: string;
  fullName: string;
  email: string;
  title: string;
}

export interface CurrentUser {
  id: string;
  role: UserRole;
  email: string;
  name: string;
  password?: string;
  preferredLanguage: SupportedLanguage;
  joinedAt?: string;
  lastLoginAt?: string;
  loginCount?: number;
  accountStatus?: 'active' | 'suspended';
}

export interface PlatformSettings {
  retentionHours: number; // 0 = never auto-expire; default 24
  sessionTtlHours: number; // default 24
}

export interface OwnerStatus {
  claimed: boolean;
  envConfigured: boolean;
}

export type ResetScope = 'all' | 'students' | 'recruiters' | 'admins' | 'logins' | 'jobs';

export type JobType =
  | 'Full-Time Fresher'
  | 'Internship'
  | 'Project'
  | 'Competition'
  | 'Freelance';

export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';

export type ExperienceLevel = 'Fresher (0 yrs)' | 'Beginner (0-1 yr)' | 'Intermediate (1-2 yrs)';

export interface MatchingWeights {
  technicalSkills: number; // default 40
  projectEvidence: number; // default 25
  assessmentPerformance: number; // default 20
  certifications: number; // default 10
  experience: number; // default 5
}

export interface JobOpportunity {
  id: string;
  recruiterId: string;
  companyName: string;
  title: string;
  description: string;
  requiredSkills: string[];
  skillImportance: Record<string, 'high' | 'medium' | 'core'>;
  minProficiency: number;
  requiredEducation?: string;
  experienceLevel: ExperienceLevel;
  location: string;
  workMode: WorkMode;
  jobType: JobType;
  salaryMin: number;
  salaryMax: number;
  salaryPeriod: 'month' | 'year' | 'project' | 'prize';
  deadline: string;
  vacancies: number;
  weights: MatchingWeights;
  status: 'active' | 'closed';
  postedAt: string;
}

export type ApplicationStatus =
  | 'applied'
  | 'under-review'
  | 'shortlisted'
  | 'interview'
  | 'rejected';

export interface JobApplication {
  id: string;
  jobId: string;
  studentId: string;
  status: ApplicationStatus;
  identityRevealed: boolean;
  revealedByRecruiterId?: string;
  revealedAt?: string;
  coverNote?: string;
  appliedAt: string;
  updatedAt: string;
}

export interface MatchBreakdown {
  overallScore: number; // 0-100
  technicalScore: number;
  projectScore: number;
  assessmentScore: number;
  certificationScore: number;
  experienceScore: number;
  weights: MatchingWeights;
  matchedSkills: string[];
  missingSkills: string[];
  verifiedMatchedSkills: string[];
  improvementSuggestions: string[];
}

/**
 * Redacted candidate view strictly returned to recruiters BEFORE identity reveal.
 * Contains zero personally identifiable information (no name, email, phone, photo,
 * college, university, gender, city, state, GitHub, portfolio, or resume filename).
 */
export interface BlindCandidateView {
  studentId: string;
  anonymousId: string;
  isRevealed: boolean;
  technicalSkills: StudentSkill[];
  softSkills: string[];
  programmingLanguages: string[];
  projects: Array<Omit<ProjectItem, 'repoUrl' | 'liveUrl'>>;
  certificates: Array<{
    id: string;
    title: string;
    issuer: string;
    issueDate: string;
    skills: string[];
    documentStatus: 'self-uploaded';
  }>;
  internshipsCount: number;
  achievementsCount: number;
  assessmentHistory: AssessmentHistoryItem[];
  averageAssessmentScore: number;
  skillPoints: number;
  verifiedSkillsCount: number;
  // Optional revealed fields ONLY present when isRevealed === true
  revealedIdentity?: {
    fullName: string;
    email: string;
    phone: string;
    photoUrl?: string;
    college: string;
    university: string;
    degree: string;
    branch: string;
    graduationYear: number;
    city: string;
    state: string;
    gender: string;
    githubUrl?: string;
    portfolioUrl?: string;
    resumeFileName?: string;
  };
}

export interface AuditLogEntry {
  id: string;
  action:
    | 'IDENTITY_REVEALED'
    | 'CANDIDATE_SHORTLISTED'
    | 'JOB_CREATED'
    | 'JOB_DELETED'
    | 'ASSESSMENT_COMPLETED'
    | 'USER_STATUS_CHANGED'
    | 'APPLICATION_SUBMITTED';
  actorName: string;
  actorRole: UserRole;
  targetLabel: string;
  details: string;
  timestamp: string;
}

export interface LoginEvent {
  id: string;
  userId: string;
  role: UserRole;
  name: string;
  email: string;
  detail: string;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  audienceRole: UserRole | 'all';
  userId?: string;
  category:
    | 'opportunity'
    | 'application'
    | 'assessment'
    | 'shortlist'
    | 'identity-reveal'
    | 'recruiter-update'
    | 'profile-tip';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  skill: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CodingChallenge {
  skill: string;
  title: string;
  prompt: string;
  starterCode: string;
  expectedKeywords: string[];
  sampleTestCases: Array<{ input: string; expected: string }>;
}
