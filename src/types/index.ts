export type RoleType = 'Internship' | 'Traineeship' | 'Graduate role' | 'Entry-level';
export type WorkModel = 'Remote' | 'Hybrid' | 'On-site';
export type RoleFitCategory = 'Exact internship match' | 'Student/early-career match' | 'Relevant but not internship' | 'Likely too senior' | 'Adjacent/weak match';
export type SourceName = 'FINN' | 'LinkedIn' | 'Glassdoor' | 'Indeed' | 'University Partner' | 'Company site' | 'Greenhouse' | 'Lever' | 'Ashby' | 'Teamtailor' | 'NAV Arbeidsplassen' | 'Manual';
export type SafeRoleSourceKind = 'greenhouse' | 'lever' | 'ashby' | 'teamtailor' | 'nav' | 'manual' | 'prototype';
export type ApplicationStatus = 'saved' | 'applied' | 'interview' | 'offer' | 'rejected';

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  education: string;
  school: string;
  graduationYear: number;
  cvName: string;
  portfolio: string;
  skills: string[];
  desiredRoles: string[];
  desiredLocations: string[];
  desiredIndustries: string[];
  preferredTypes: RoleType[];
  workModels: WorkModel[];
  languages: string[];
  experience: string[];
  salaryExpectation: number;
}

export interface Company {
  id: string;
  name: string;
  industry: string;
  logo: string;
  glassdoorRating: number;
  size: string;
  hq: string;
  employerSignal: string;
}

export interface Role {
  id: string;
  title: string;
  companyId: string;
  companyName?: string;
  city: string;
  country: string;
  type: RoleType;
  workModel: WorkModel;
  salaryMin?: number;
  salaryMax?: number;
  duration: string;
  deadline: string;
  source: SourceName;
  sourceKind?: SafeRoleSourceKind;
  isImported?: boolean;
  industry: string;
  summary: string;
  fullDescription?: string;
  requirements: string[];
  requiredSkills: string[];
  niceToHave: string[];
  languages: string[];
  experienceLevel: 'No experience' | 'Some project experience' | 'Internship experience preferred';
  externalUrl: string;
  featured?: boolean;
  fitCategory?: RoleFitCategory;
  fitReason?: string;
}

export interface MatchResult {
  score: number;
  projectedScore: number;
  reasons: string[];
  metRequirements: string[];
  missingSkills: string[];
  improvementTips: string[];
}

export interface EnrichedRole extends Role {
  company: Company;
  match: MatchResult;
}

export interface Application {
  id: string;
  roleId: string;
  status: ApplicationStatus;
  updatedAt: string;
  note: string;
}

export interface RecruiterMessage {
  id: string;
  companyId: string;
  recruiterName: string;
  roleId?: string;
  subject: string;
  body: string;
  receivedAt: string;
  unread: boolean;
}

export interface Filters {
  query: string;
  city: string;
  source: SourceName | 'All';
  roleType: RoleType | 'All';
  workModel: WorkModel | 'All';
  salaryMin?: number;
  deadline?: 'All' | '7 days' | '30 days' | '60 days';
  sortBy: 'match' | 'deadline' | 'relevance';
}
