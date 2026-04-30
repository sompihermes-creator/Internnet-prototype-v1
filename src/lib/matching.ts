import { companies } from '../data/mockData';
import type { Application, ApplicationStatus, EnrichedRole, Filters, MatchResult, Role, StudentProfile } from '../types';

const normalize = (value: string) => value.trim().toLowerCase();
const includesNormalized = (list: string[], value: string) => list.map(normalize).includes(normalize(value));
const overlaps = (a: string[], b: string[]) => a.filter((item) => includesNormalized(b, item));

export function calculateMatch(profile: StudentProfile, role: Role): MatchResult {
  const matchedSkills = overlaps(profile.skills, role.requiredSkills);
  const missingSkills = role.requiredSkills.filter((skill) => !includesNormalized(profile.skills, skill));
  const roleDesired = profile.desiredRoles.some((desired) => normalize(role.title).includes(normalize(desired.split(' ')[0])) || normalize(desired).includes(normalize(role.title.split(' ')[0])));
  const cityDesired = includesNormalized(profile.desiredLocations, role.city) || includesNormalized(profile.desiredLocations, role.country);
  const industryDesired = includesNormalized(profile.desiredIndustries, role.industry);
  const typeDesired = profile.preferredTypes.includes(role.type);
  const workModelDesired = profile.workModels.includes(role.workModel);
  const languageMatches = overlaps(profile.languages, role.languages);
  const salaryOk = !role.salaryMax || role.salaryMax >= profile.salaryExpectation;
  const experienceSignal = profile.experience.length > 0 || role.experienceLevel === 'No experience';

  const skillScore = role.requiredSkills.length ? (matchedSkills.length / role.requiredSkills.length) * 36 : 0;
  const score = Math.round(Math.min(100,
    skillScore +
    (roleDesired ? 13 : 3) +
    (cityDesired ? 12 : 2) +
    (industryDesired ? 10 : 2) +
    (typeDesired ? 9 : 1) +
    (workModelDesired ? 7 : 1) +
    (languageMatches.length ? 7 : 0) +
    (salaryOk ? 3 : 0) +
    (experienceSignal ? 3 : 0)
  ));

  const projectedScore = Math.min(100, score + Math.min(14, missingSkills.length * 5 + (cityDesired ? 0 : 3)));

  const reasons = [
    matchedSkills.length ? `You match ${matchedSkills.length} of ${role.requiredSkills.length} core skills: ${matchedSkills.join(', ')}.` : 'Your current skills do not yet overlap with the core skill list.',
    cityDesired ? `${role.city} is one of your preferred locations.` : `${role.city} is outside your preferred locations.`,
    industryDesired ? `${role.industry} aligns with your target industries.` : `${role.industry} is adjacent to your target industries.`,
    typeDesired ? `${role.type} matches your selected opportunity type.` : `${role.type} is not in your primary preference list.`,
    workModelDesired ? `${role.workModel} matches your work model preference.` : `${role.workModel} is less aligned with your work model preference.`,
  ];

  const metRequirements = role.requirements.filter((requirement) => {
    const n = normalize(requirement);
    return profile.skills.some((skill) => n.includes(normalize(skill))) || profile.languages.some((lang) => n.includes(normalize(lang))) || (n.includes('analytics') && profile.skills.some((skill) => normalize(skill).includes('data'))) || (n.includes('startup') && profile.experience.some((exp) => normalize(exp).includes('startup'))) || (n.includes('business') && profile.education.toLowerCase().includes('business')) || (n.includes('strategy') && includesNormalized(profile.skills, 'Strategy'));
  });

  const improvementTips = missingSkills.slice(0, 3).map((skill) => `Add ${skill} to your profile or upload a project using it to improve this match.`);
  if (!cityDesired) improvementTips.push(`Add ${role.city} or ${role.country} as an open location if you are flexible.`);
  if (!roleDesired) improvementTips.push(`Add “${role.title}” or a similar role to your target roles.`);

  return {
    score,
    projectedScore,
    reasons,
    metRequirements,
    missingSkills,
    improvementTips,
  };
}

export function enrichRoles(roles: Role[], profile: StudentProfile): EnrichedRole[] {
  return roles.map((role) => {
    const company = companies.find((item) => item.id === role.companyId);
    if (!company) throw new Error(`Missing company for role ${role.id}`);
    return { ...role, company, match: calculateMatch(profile, role) };
  }).sort((a, b) => b.match.score - a.match.score);
}

export function filterRoles(roles: EnrichedRole[], filters: Filters): EnrichedRole[] {
  const query = normalize(filters.query);
  const now = new Date('2026-04-29T00:00:00');
  const maxDeadlineDays = filters.deadline === '7 days' ? 7 : filters.deadline === '30 days' ? 30 : filters.deadline === '60 days' ? 60 : undefined;

  const filtered = roles.filter((role) => {
    const searchable = [role.title, role.company.name, role.city, role.country, role.industry, role.source, ...role.requiredSkills].join(' ').toLowerCase();
    if (query && !searchable.includes(query)) return false;
    if (filters.city !== 'All' && role.city !== filters.city) return false;
    if (filters.source !== 'All' && role.source !== filters.source) return false;
    if (filters.roleType !== 'All' && role.type !== filters.roleType) return false;
    if (filters.workModel !== 'All' && role.workModel !== filters.workModel) return false;
    if (filters.salaryMin && (!role.salaryMax || role.salaryMax < filters.salaryMin)) return false;
    if (maxDeadlineDays !== undefined) {
      const diff = (new Date(role.deadline).getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      if (diff > maxDeadlineDays) return false;
    }
    return true;
  });

  return filtered.sort((a, b) => {
    if (filters.sortBy === 'deadline') return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    if (filters.sortBy === 'relevance') return Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || b.match.score - a.match.score;
    return b.match.score - a.match.score;
  });
}

export function moveApplication(applications: Application[], applicationId: string, status: ApplicationStatus): Application[] {
  return applications.map((application) => application.id === applicationId ? { ...application, status, updatedAt: new Date().toISOString().slice(0, 10) } : application);
}

export function profileStrength(profile: StudentProfile): { score: number; suggestions: string[] } {
  const checks = [
    { ok: Boolean(profile.cvName), suggestion: 'Upload a CV so recruiters can evaluate you faster.' },
    { ok: profile.skills.length >= 8, suggestion: 'Add at least 8 skills, including tools like SQL, Figma or React.' },
    { ok: profile.desiredRoles.length >= 3, suggestion: 'Add 3–5 target roles to improve recommendation precision.' },
    { ok: Boolean(profile.portfolio), suggestion: 'Add a portfolio, GitHub, Notion case page or LinkedIn URL.' },
    { ok: profile.experience.length >= 2, suggestion: 'Add projects, volunteer work or case competitions as experience signals.' },
  ];
  const passed = checks.filter((check) => check.ok).length;
  return {
    score: Math.round((passed / checks.length) * 100),
    suggestions: checks.filter((check) => !check.ok).map((check) => check.suggestion),
  };
}
