import type { RoleFitCategory, RoleType, SourceName, WorkModel } from '../../types';

export type SafeJobSourceKind = 'greenhouse' | 'lever' | 'ashby' | 'teamtailor' | 'nav' | 'manual';

export type ImportedRoleType = RoleType | 'Other';

export interface ImportedJobAd {
  id: string;
  title: string;
  company: string;
  location: string;
  country?: string;
  source: SourceName;
  sourceKind: SafeJobSourceKind;
  sourceUrl: string;
  description: string;
  requirements: string[];
  keywords: string[];
  roleType: ImportedRoleType;
  workModel?: WorkModel;
  publishedAt?: string;
  deadline?: string;
  importedAt: string;
  fitCategory?: RoleFitCategory;
  fitReason?: string;
}

export interface JobSourceConfig {
  id: string;
  company: string;
  kind: SafeJobSourceKind;
  boardToken: string;
  url: string;
  enabled: boolean;
  note: string;
}
