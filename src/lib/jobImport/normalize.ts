import type { Role } from '../../types';
import type { ImportedJobAd, ImportedRoleType, SafeJobSourceKind } from './types';

const SAFE_JOB_SOURCE_KINDS: SafeJobSourceKind[] = ['greenhouse', 'lever', 'ashby', 'teamtailor', 'nav', 'manual'];

const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'company';

const unique = (values: string[]) => Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));

const cleanJobText = (value: string) => value
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const splitLocation = (location: string, explicitCountry?: string) => {
  const parts = location.split(',').map((part) => part.trim()).filter(Boolean);
  const city = parts[0] || 'Remote';
  const country = explicitCountry || parts[parts.length - 1] || (city.toLowerCase() === 'remote' ? 'Remote' : 'Unknown');
  return { city, country };
};

const toRoleType = (roleType: ImportedRoleType): Role['type'] => {
  if (roleType === 'Other') return 'Entry-level';
  return roleType;
};

const inferExperienceLevel = (roleType: ImportedRoleType): Role['experienceLevel'] => {
  if (roleType === 'Internship' || roleType === 'Traineeship') return 'No experience';
  if (roleType === 'Graduate role' || roleType === 'Entry-level') return 'Some project experience';
  return 'Some project experience';
};

export function isSafeJobSource(sourceKind: string): sourceKind is SafeJobSourceKind {
  return SAFE_JOB_SOURCE_KINDS.includes(sourceKind as SafeJobSourceKind);
}

export function normalizeImportedJob(job: ImportedJobAd): Role {
  const { city, country } = splitLocation(job.location, job.country);
  const requiredSkills = unique([...job.requirements, ...job.keywords]).slice(0, 8);
  const cleanDescription = cleanJobText(job.description);

  return {
    id: job.id,
    title: job.title,
    companyId: slugify(job.company),
    companyName: job.company,
    city,
    country,
    type: toRoleType(job.roleType),
    workModel: job.workModel || (job.location.toLowerCase().includes('remote') ? 'Remote' : 'Hybrid'),
    duration: job.roleType === 'Internship' ? 'Varies' : 'Permanent / program',
    deadline: job.deadline || 'Rolling',
    source: job.source,
    sourceKind: job.sourceKind,
    isImported: true,
    industry: 'Imported job feed',
    summary: cleanDescription.slice(0, 220) || `${job.title} hos ${job.company}`,
    fullDescription: cleanDescription || `${job.title} hos ${job.company}`,
    requirements: unique(job.requirements).slice(0, 8),
    requiredSkills: requiredSkills.length ? requiredSkills : ['Communication', 'Problem solving'],
    niceToHave: unique(job.keywords).filter((keyword) => !requiredSkills.includes(keyword)).slice(0, 4),
    languages: job.description.toLowerCase().includes('norwegian') || job.description.toLowerCase().includes('norsk') ? ['Norwegian', 'English'] : ['English'],
    experienceLevel: inferExperienceLevel(job.roleType),
    externalUrl: job.sourceUrl,
    featured: job.roleType === 'Internship' || job.roleType === 'Graduate role',
    fitCategory: job.fitCategory,
    fitReason: job.fitReason,
  };
}

export function normalizeImportedJobsToRoles(jobs: ImportedJobAd[]): Role[] {
  const seen = new Set<string>();

  return jobs
    .filter((job) => isSafeJobSource(job.sourceKind))
    .filter((job) => {
      const key = `${slugify(job.company)}:${slugify(job.title)}:${slugify(job.location)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map(normalizeImportedJob);
}
