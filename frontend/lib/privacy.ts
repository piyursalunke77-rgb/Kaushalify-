import { BlindCandidateView, JobApplication, StudentProfile, UserRole } from '../../src/types';

/**
 * Role-Based Blind Recruitment Redactor.
 *
 * Ensures recruiters strictly receive anonymized candidate projections BEFORE
 * an authorized identity reveal occurs on a shortlisted application.
 * Personal fields (name, email, phone, photo, college, university, gender,
 * city, state, GitHub, portfolio, resume filename) are physically omitted from
 * the returned object — not merely hidden via CSS.
 */
export function getCandidateViewForRole(
  student: StudentProfile,
  viewerRole: UserRole,
  application?: JobApplication
): BlindCandidateView {
  const canSeeIdentity =
    viewerRole === 'admin' ||
    viewerRole === 'owner' ||
    viewerRole === 'student' ||
    (viewerRole === 'recruiter' && Boolean(application?.identityRevealed));

  const averageAssessmentScore =
    student.assessmentHistory.length > 0
      ? Math.round(
          student.assessmentHistory.reduce((sum, a) => sum + a.totalScore, 0) /
            student.assessmentHistory.length
        )
      : 0;

  const verifiedSkillsCount = student.technicalSkills.filter(
    (s) => s.status === 'verified'
  ).length;

  const baseView: BlindCandidateView = {
    studentId: student.id,
    anonymousId: student.anonymousId,
    isRevealed: canSeeIdentity,
    technicalSkills: student.technicalSkills.map((s) => ({ ...s })),
    softSkills: [...student.softSkills],
    programmingLanguages: [...student.programmingLanguages],
    // Omit repoUrl and liveUrl before reveal so GitHub username cannot leak identity
    projects: student.projects.map(({ repoUrl: _r, liveUrl: _l, ...rest }) => rest),
    certificates: student.certificates.map(({ fileName: _f, credentialUrl: _c, ...rest }) => rest),
    internshipsCount: student.internships.length,
    achievementsCount: student.achievements.length,
    assessmentHistory: student.assessmentHistory.map((a) => ({ ...a })),
    averageAssessmentScore,
    skillPoints: student.skillPoints,
    verifiedSkillsCount,
  };

  if (canSeeIdentity) {
    baseView.revealedIdentity = {
      fullName: student.fullName,
      email: student.email,
      phone: student.phone,
      photoUrl: student.photoUrl,
      college: student.college,
      university: student.university,
      degree: student.degree,
      branch: student.branch,
      graduationYear: student.graduationYear,
      city: student.city,
      state: student.state,
      gender: student.gender,
      githubUrl: student.githubUrl,
      portfolioUrl: student.portfolioUrl,
      resumeFileName: student.resumeFileName,
    };
  }

  return baseView;
}
