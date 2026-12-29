import type { CourseCreditProgram, CreditHistoryEntry } from './credits';
export * from './credits';
export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning';
}
export interface UserAccount {
  id: string;
  role: 'admin' | 'student' | 'coordinator';
  fullName: string;
  email: string;
  department: string;
  collegeName: string;
  yearOfStudy?: string;
  studentId?: string;
  suspended: boolean;
  joinedDate: string;
}
export interface Participant {
  id: string;
  fullName: string;
  email: string;
  department: string;
  studentId: string;
  joined?: string;
  selected?: string[];
  checked?: string;
  date?: string;
}
interface Listing {
  id: string;
  category: string;
  description: string;
  image: string;
  status: 'pending' | 'approved' | 'rejected';
  owner?: string;
  count: number;
}
export interface Club extends Listing {
  name: string;
  coordinator: string;
  venue: string;
  schedule: string;
  joined: boolean;
  open: boolean;
  members: Participant[];
  expectedMembers?: number;
}
export interface CampusEvent extends Listing {
  title: string;
  date: string;
  end?: string;
  time?: string;
  venue?: string;
  city?: string;
  host: string;
  url?: string;
  clubId?: string;
  capacity: number;
  group?: string;
  credits?: number;
  subEvents?: string[];
  registrations?: Participant[];
  code?: string;
  until?: number;
  closed?: boolean;
}
export interface CreditClaim {
  id: string;
  student: string;
  event: string;
  title: string;
  proof: string;
  submitted: string;
  status: 'pending' | 'approved' | 'rejected';
  credits: number;
  reviewed?: string;
}
export interface State {
  hackathons: {
    goal: number;
    earned: number;
    remaining: number;
    percentage: number;
    awards: { title: string; date: string; credits: number; source: string; event: string }[];
    eligible: { id: string; title: string; date: string }[];
    claims: CreditClaim[];
  };
  user: UserAccount | null;
  clubs: Club[];
  events: CampusEvent[];
  saved: string[];
  today: string;
  accounts: UserAccount[];
  notes: { id: string; message: string; created: string; seen: number }[];
  emailRecovery: boolean;
  settings: {
    studentLogin: boolean;
    coordinatorLogin: boolean;
    studentRegistration: boolean;
    coordinatorRegistration: boolean;
    contact: string;
  };
  program: CourseCreditProgram;
  history: CreditHistoryEntry[];
  plans: CourseCreditProgram[];
}
