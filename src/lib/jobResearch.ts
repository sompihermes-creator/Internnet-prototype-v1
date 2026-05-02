import type { StudentProfile } from '../types';
import type { ImportedJobAd } from './jobImport/types';

type ResearchProfile = Pick<StudentProfile, 'education' | 'school' | 'graduationYear' | 'skills' | 'desiredRoles' | 'desiredLocations' | 'preferredTypes' | 'workModels' | 'languages'>;

export interface JobResearchPlan {
  searchGoal: string;
  candidateSummary: string;
  targetRoles: string[];
  targetLocations: string[];
  keywords: string[];
  sourceStrategy: string[];
  webQueries?: string[];
}

export interface JobResearchResponse {
  jobs: ImportedJobAd[];
  summary: string;
  plan: JobResearchPlan;
  provider: string;
  model: string;
  searchedSources: string[];
  failures: string[];
}

export async function researchJobsWithCodex(options: {
  userText: string;
  profile: StudentProfile;
  cvText?: string;
}): Promise<JobResearchResponse> {
  const profile: ResearchProfile = {
    education: options.profile.education,
    school: options.profile.school,
    graduationYear: options.profile.graduationYear,
    skills: options.profile.skills,
    desiredRoles: options.profile.desiredRoles,
    desiredLocations: options.profile.desiredLocations,
    preferredTypes: options.profile.preferredTypes,
    workModels: options.profile.workModels,
    languages: options.profile.languages,
  };

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 45_000);

  try {
    const response = await fetch('/api/research-jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        userText: options.userText,
        profile,
        cvText: options.cvText || '',
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data?.error || `Research bridge svarte med HTTP ${response.status}`);
    }

    return data as JobResearchResponse;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('AI-research brukte mer enn 45 sekunder', { cause: error });
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}
