import { CourseCreditProgram, CreditSummary, SemesterSummary } from '../types';
function sanitizeNumber(value: number | undefined | null): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0;
  return value;
}

export function calculateCreditSummary(program: CourseCreditProgram | null | undefined): CreditSummary {
  if (!program || !Array.isArray(program.semesters)) {
    return {
      totalRequiredCredits: 0,
      rawEarnedCredits: 0,
      earnedCredits: 0,
      remainingCredits: 0,
      progressPercent: 0,
      wasCapped: false,
      isUnconfigured: true,
      totalCompletedSubjects: 0,
      totalPendingSubjects: 0,
      totalInProgressSubjects: 0,
      semesterRequirementSum: 0,
      requirementMismatch: 0,
      semesters: [],
    };
  }

  const totalRequiredCredits = sanitizeNumber(program.totalRequiredCredits);

  let rawEarnedCredits = 0;
  let totalCompletedSubjects = 0;
  let totalPendingSubjects = 0;
  let totalInProgressSubjects = 0;
  let semesterRequirementSum = 0;

  const semesters: SemesterSummary[] = program.semesters.map((sem) => {
    const subjects = Array.isArray(sem.subjects) ? sem.subjects : [];
    const requiredCredits = sanitizeNumber(sem.requiredCredits);
    semesterRequirementSum += requiredCredits;

    const completedSubjects = subjects.filter((s) => s.status === 'completed');
    const inProgressSubjects = subjects.filter((s) => s.status === 'in_progress');
    const pendingSubjects = subjects.filter((s) => s.status !== 'completed');

    const semEarnedRaw = completedSubjects.reduce((sum, s) => sum + sanitizeNumber(s.credits), 0);
    const earnedCredits = requiredCredits > 0 ? Math.min(semEarnedRaw, requiredCredits) : semEarnedRaw;
    const inProgressCredits = inProgressSubjects.reduce((sum, s) => sum + sanitizeNumber(s.credits), 0);
    const pendingCredits = Math.max(0, requiredCredits - earnedCredits);
    const progressPercent =
      requiredCredits > 0 ? Math.min(100, Math.round((earnedCredits / requiredCredits) * 1000) / 10) : 0;

    rawEarnedCredits += semEarnedRaw;
    totalCompletedSubjects += completedSubjects.length;
    totalInProgressSubjects += inProgressSubjects.length;
    totalPendingSubjects += subjects.filter((s) => s.status === 'pending').length;

    let status: SemesterSummary['status'] = 'pending';
    if (requiredCredits === 0) {
      status = 'unconfigured';
    } else if (earnedCredits >= requiredCredits) {
      status = 'completed';
    } else if (earnedCredits > 0 || inProgressCredits > 0) {
      status = 'in_progress';
    }

    return {
      semesterNumber: sem.semesterNumber,
      label: sem.label || `Semester ${sem.semesterNumber}`,
      academicTerm: sem.academicTerm || 'Scheduled',
      requiredCredits,
      earnedCredits,
      pendingCredits,
      inProgressCredits,
      progressPercent,
      completedSubjects,
      pendingSubjects,
      status,
    };
  });

  const isUnconfigured = totalRequiredCredits === 0;
  const wasCapped = !isUnconfigured && rawEarnedCredits > totalRequiredCredits;
  const earnedCredits = isUnconfigured
    ? 0
    : Math.min(Math.max(0, rawEarnedCredits), totalRequiredCredits);
  const remainingCredits = isUnconfigured ? 0 : Math.max(0, totalRequiredCredits - earnedCredits);
  const progressPercent = isUnconfigured
    ? 0
    : Math.min(100, Math.round((earnedCredits / totalRequiredCredits) * 1000) / 10);

  return {
    totalRequiredCredits,
    rawEarnedCredits,
    earnedCredits,
    remainingCredits,
    progressPercent,
    wasCapped,
    isUnconfigured,
    totalCompletedSubjects,
    totalPendingSubjects,
    totalInProgressSubjects,
    semesterRequirementSum,
    requirementMismatch: totalRequiredCredits - semesterRequirementSum,
    semesters,
  };
}
