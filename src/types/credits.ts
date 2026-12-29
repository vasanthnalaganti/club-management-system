export type SubjectStatus = 'completed' | 'pending' | 'in_progress';

export type SubjectCategory = 'Core' | 'Elective' | 'Lab' | 'Project' | 'Humanities' | 'Audit';

export interface CourseSubject {
  id: string;
  code: string;
  title: string;
  credits: number;
  status: SubjectStatus;
  category: SubjectCategory;
  grade?: string;
  completedDate?: string;
}

export interface SemesterConfig {
  semesterNumber: number;
  label: string;
  requiredCredits: number;
  academicTerm: string;
  subjects: CourseSubject[];
}

export interface CourseCreditProgram {
  id: string;
  courseName: string;
  department: string;
  academicYear: string;
  totalRequiredCredits: number;
  semesters: SemesterConfig[];
  updatedAt: string;
  updatedBy: string;
}

export type CreditHistoryEntryType = 'credit_earned' | 'config_updated' | 'requirement_adjusted';

export interface CreditHistoryEntry {
  id: string;
  date: string;
  title: string;
  subtitle: string;
  semesterNumber?: number;
  subjectCode?: string;
  creditsDelta?: number;
  type: CreditHistoryEntryType;
}

export interface SemesterSummary {
  semesterNumber: number;
  label: string;
  academicTerm: string;
  requiredCredits: number;
  earnedCredits: number;
  pendingCredits: number;
  inProgressCredits: number;
  progressPercent: number;
  completedSubjects: CourseSubject[];
  pendingSubjects: CourseSubject[];
  status: 'completed' | 'in_progress' | 'pending' | 'unconfigured';
}

export interface CreditSummary {
  totalRequiredCredits: number;
  rawEarnedCredits: number;
  earnedCredits: number;
  remainingCredits: number;
  progressPercent: number;
  wasCapped: boolean;
  isUnconfigured: boolean;
  totalCompletedSubjects: number;
  totalPendingSubjects: number;
  totalInProgressSubjects: number;
  semesterRequirementSum: number;
  requirementMismatch: number;
  semesters: SemesterSummary[];
}
