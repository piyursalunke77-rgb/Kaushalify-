import { JobOpportunity, MatchBreakdown, MatchingWeights, StudentProfile } from '../../src/types';

export const DEFAULT_MATCH_WEIGHTS: MatchingWeights = {
  technicalSkills: 40,
  projectEvidence: 25,
  assessmentPerformance: 20,
  certifications: 10,
  experience: 5,
};

function normalizeSkill(skill: string): string {
  return skill.trim().toLowerCase();
}

/**
 * Transparent Rule-Based Demo Scoring Engine.
 * Calculates a deterministic 0-100 match score between a candidate and a job post.
 * NOTE: This is NOT a trained AI/ML model — it uses configurable weighted rules
 * designed so a live ML ranking endpoint can replace it later.
 */
export function calculateSkillMatch(
  student: StudentProfile,
  job: JobOpportunity
): MatchBreakdown {
  const rawWeights = job.weights ?? DEFAULT_MATCH_WEIGHTS;
  const weightSum =
    rawWeights.technicalSkills +
    rawWeights.projectEvidence +
    rawWeights.assessmentPerformance +
    rawWeights.certifications +
    rawWeights.experience || 100;

  // Normalize weights to total 100 for predictable scoring
  const weights: MatchingWeights = {
    technicalSkills: (rawWeights.technicalSkills / weightSum) * 100,
    projectEvidence: (rawWeights.projectEvidence / weightSum) * 100,
    assessmentPerformance: (rawWeights.assessmentPerformance / weightSum) * 100,
    certifications: (rawWeights.certifications / weightSum) * 100,
    experience: (rawWeights.experience / weightSum) * 100,
  };

  const reqSkills = job.requiredSkills.map((s) => s.trim()).filter(Boolean);
  const studentSkillMap = new Map(
    student.technicalSkills.map((s) => [normalizeSkill(s.name), s])
  );
  const studentLangSet = new Set(student.programmingLanguages.map(normalizeSkill));

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  const verifiedMatchedSkills: string[] = [];

  let weightedSkillEarned = 0;
  let weightedSkillMax = 0;

  for (const req of reqSkills) {
    const key = normalizeSkill(req);
    const importance = job.skillImportance[req] ?? 'medium';
    const mult = importance === 'core' ? 1.5 : importance === 'high' ? 1.2 : 1.0;
    weightedSkillMax += mult;

    const matched = studentSkillMap.get(key);
    const hasLang = studentLangSet.has(key);

    if (matched) {
      matchedSkills.push(req);
      const profRatio = Math.min(1, matched.proficiency / Math.max(50, job.minProficiency));
      const verifiedBonus = matched.status === 'verified' ? 1.0 : 0.85;
      weightedSkillEarned += mult * profRatio * verifiedBonus;
      if (matched.status === 'verified') {
        verifiedMatchedSkills.push(req);
      }
    } else if (hasLang) {
      matchedSkills.push(req);
      weightedSkillEarned += mult * 0.72;
    } else {
      missingSkills.push(req);
    }
  }

  const technicalScore =
    weightedSkillMax > 0 ? Math.min(100, Math.round((weightedSkillEarned / weightedSkillMax) * 100)) : 50;

  // 2. Practical Project Evidence (0-100)
  const reqSet = new Set(reqSkills.map(normalizeSkill));
  let bestProjectAvg = 0;
  if (student.projects.length > 0) {
    const projectScores = student.projects.map((p) => {
      const overlap = p.skills.filter((s) => reqSet.has(normalizeSkill(s))).length;
      const relevanceFactor = reqSkills.length > 0 ? Math.min(1, overlap / Math.min(3, reqSkills.length)) : 0.6;
      return Math.min(100, p.qualityScore * (0.45 + 0.55 * relevanceFactor));
    });
    const sorted = [...projectScores].sort((a, b) => b - a).slice(0, 2);
    bestProjectAvg = sorted.reduce((acc, v) => acc + v, 0) / sorted.length;
  }
  const projectScore = Math.round(bestProjectAvg);

  // 3. Assessment Performance (0-100)
  let assessmentScore = 0;
  if (student.assessmentHistory.length > 0) {
    const relevantAssessments = student.assessmentHistory.filter((a) =>
      reqSet.has(normalizeSkill(a.skill))
    );
    const pool = relevantAssessments.length > 0 ? relevantAssessments : student.assessmentHistory;
    const avg = pool.reduce((sum, item) => sum + item.totalScore, 0) / pool.length;
    // Slight bonus if directly assessed on required skills
    const directBoost = relevantAssessments.length > 0 ? 5 : -8;
    assessmentScore = Math.max(0, Math.min(100, Math.round(avg + directBoost)));
  }

  // 4. Relevant Certifications (0-100) — self-uploaded certs carry honest moderate credit
  let certificationScore = 0;
  if (student.certificates.length > 0) {
    const relevantCerts = student.certificates.filter((c) =>
      c.skills.some((s) => reqSet.has(normalizeSkill(s)))
    );
    certificationScore = Math.min(
      100,
      relevantCerts.length * 45 + (student.certificates.length - relevantCerts.length) * 15
    );
  }

  // 5. Relevant Experience (0-100)
  const internshipPts = Math.min(70, student.internships.length * 45);
  const achievementPts = Math.min(30, student.achievements.length * 15);
  const experienceScore = Math.min(100, internshipPts + achievementPts);

  const overallRaw =
    (technicalScore * weights.technicalSkills +
      projectScore * weights.projectEvidence +
      assessmentScore * weights.assessmentPerformance +
      certificationScore * weights.certifications +
      experienceScore * weights.experience) /
    100;

  const overallScore = Math.max(0, Math.min(100, Math.round(overallRaw)));

  const improvementSuggestions: string[] = [];
  if (missingSkills.length > 0) {
    improvementSuggestions.push(
      `Add or demonstrate practical work in: ${missingSkills.slice(0, 3).join(', ')}.`
    );
  }
  const unverifiedMatched = matchedSkills.filter((s) => !verifiedMatchedSkills.includes(s));
  if (unverifiedMatched.length > 0) {
    improvementSuggestions.push(
      `Verify ${unverifiedMatched.slice(0, 2).join(', ')} through a KAUSHLIFY skill assessment to unlock full skill weight.`
    );
  }
  if (projectScore < 70) {
    improvementSuggestions.push(
      `Publish a documented project showcasing ${reqSkills.slice(0, 2).join(' and ')} to raise project evidence.`
    );
  }
  if (assessmentScore < 75) {
    improvementSuggestions.push(
      'Retake or complete an assessment aligned with this role to strengthen your score.'
    );
  }
  if (improvementSuggestions.length === 0) {
    improvementSuggestions.push(
      'Strong alignment across verified skills, projects, and assessments for this opportunity.'
    );
  }

  return {
    overallScore,
    technicalScore,
    projectScore,
    assessmentScore,
    certificationScore,
    experienceScore,
    weights: {
      technicalSkills: Math.round(weights.technicalSkills),
      projectEvidence: Math.round(weights.projectEvidence),
      assessmentPerformance: Math.round(weights.assessmentPerformance),
      certifications: Math.round(weights.certifications),
      experience: Math.round(weights.experience),
    },
    matchedSkills,
    missingSkills,
    verifiedMatchedSkills,
    improvementSuggestions,
  };
}

export function calculateProfileCompletion(student: StudentProfile): number {
  let score = 0;
  if (student.fullName && student.email && student.phone) score += 12;
  if (student.city && student.state && student.bio) score += 10;
  if (student.college && student.degree && student.branch) score += 12;
  if (student.technicalSkills.length >= 3) score += 14;
  if (student.programmingLanguages.length >= 2) score += 8;
  if (student.projects.length >= 1) score += 14;
  if (student.certificates.length >= 1) score += 8;
  if (student.internships.length >= 1 || student.achievements.length >= 1) score += 8;
  if (student.resumeFileName || student.githubUrl || student.portfolioUrl) score += 8;
  if (student.assessmentHistory.length >= 1) score += 6;
  return Math.min(100, score);
}
