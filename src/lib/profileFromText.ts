import type { StudentProfile } from '../types';

const uniq = <T,>(items: T[]) => [...new Set(items.filter(Boolean))];
const has = (text: string, pattern: RegExp) => pattern.test(text);

const SKILL_PATTERNS: Array<[string, RegExp]> = [
  ['Python', /\bpython\b/i],
  ['SQL', /\bsql\b/i],
  ['Excel', /\bexcel\b/i],
  ['React', /\breact\b/i],
  ['TypeScript', /\btypescript\b|\bts\b/i],
  ['JavaScript', /\bjavascript\b|\bjs\b/i],
  ['Figma', /\bfigma\b/i],
  ['APIs', /\bapis?\b/i],
  ['Machine Learning', /\bmachine learning\b|\bml\b|\bai\b|kunstig intelligens/i],
  ['Data analysis', /dataanalyse|data analysis|analytics|analyse/i],
  ['Market research', /markedsanalyse|market research|research/i],
  ['User research', /user research|brukerinnsikt|intervju/i],
  ['Recruiting', /rekruttering|recruiting|talent acquisition/i],
  ['HR', /\bhr\b|human resources|people operations|personalledelse/i],
  ['Employment law', /arbeidsrett|employment law/i],
  ['Onboarding', /onboarding|opplæring/i],
  ['Communication', /kommunikasjon|communication|formidling/i],
  ['Presentation', /presentasjon|presentation/i],
  ['Strategy', /strategi|strategy/i],
];

const ROLE_PATTERNS: Array<[string, RegExp]> = [
  ['HR Intern', /\bhr\b|human resources|people operations|rekruttering|personalledelse/i],
  ['People Operations Intern', /people operations|talent|recruiting|onboarding/i],
  ['Software Engineer Intern', /software|utvikler|programmering|informatikk|computer science/i],
  ['AI Intern', /\bai\b|machine learning|kunstig intelligens|\bml\b/i],
  ['Product Intern', /product|produkt|pm\b/i],
  ['Business Analyst Intern', /business|økonomi|strategy|analyse|analytics/i],
  ['Marketing Intern', /marketing|markedsføring|growth/i],
];

const INDUSTRY_PATTERNS: Array<[string, RegExp]> = [
  ['Human Resources', /\bhr\b|human resources|people operations|talent|rekruttering/i],
  ['Technology', /software|informatikk|tech|it\b|\bai\b|machine learning/i],
  ['Business', /business|økonomi|strategy|consulting/i],
  ['Marketing', /marketing|markedsføring|growth/i],
];

const LOCATION_PATTERNS: Array<[string, RegExp]> = [
  ['Oslo', /\boslo\b/i],
  ['Bergen', /\bbergen\b/i],
  ['Trondheim', /\btrondheim\b/i],
  ['Stavanger', /\bstavanger\b/i],
  ['Remote', /remote|fjern|hjemmekontor/i],
  ['London', /\blondon\b/i],
  ['Berlin', /\bberlin\b/i],
  ['Paris', /\bparis\b/i],
  ['Copenhagen', /copenhagen|københavn/i],
  ['Stockholm', /stockholm/i],
];

function inferEducation(text: string, fallback: string) {
  const lower = text.toLowerCase();
  const degree = lower.includes('master') ? 'Master' : lower.includes('bachelor') ? 'Bachelor' : '';
  const field = [
    ['HR', /\bhr\b|human resources|personalledelse/i],
    ['informatikk', /informatikk|computer science|software/i],
    ['økonomi/administrasjon', /økonomi|business|administrasjon/i],
    ['markedsføring', /markedsføring|marketing/i],
    ['psykologi', /psykologi|psychology/i],
  ].find(([, pattern]) => (pattern as RegExp).test(text))?.[0] as string | undefined;

  if (degree && field) return `${degree} i ${field}`;
  if (degree) return degree;
  return fallback;
}

export function deriveProfileFromText(base: StudentProfile, text: string): StudentProfile {
  const skills = SKILL_PATTERNS.filter(([, pattern]) => has(text, pattern)).map(([skill]) => skill);
  const desiredRoles = ROLE_PATTERNS.filter(([, pattern]) => has(text, pattern)).map(([role]) => role);
  const desiredIndustries = INDUSTRY_PATTERNS.filter(([, pattern]) => has(text, pattern)).map(([industry]) => industry);
  const desiredLocations = LOCATION_PATTERNS.filter(([, pattern]) => has(text, pattern)).map(([location]) => location);
  const wantsInternship = /internship|internships|intern|praksis|sommerjobb/i.test(text);
  const wantsGraduate = /graduate|trainee|entry[-\s]?level|junior/i.test(text);

  return {
    ...base,
    education: inferEducation(text, base.education),
    cvName: text.length > 80 ? base.cvName || 'CV/profiltekst' : base.cvName,
    skills: uniq([...base.skills, ...skills]),
    desiredRoles: uniq([...desiredRoles, ...base.desiredRoles]).slice(0, 8),
    desiredLocations: uniq([...desiredLocations, ...base.desiredLocations]).slice(0, 8),
    desiredIndustries: uniq([...desiredIndustries, ...base.desiredIndustries]).slice(0, 8),
    preferredTypes: uniq([
      ...(wantsInternship ? ['Internship' as const] : []),
      ...(wantsGraduate ? ['Graduate role' as const, 'Traineeship' as const, 'Entry-level' as const] : []),
      ...base.preferredTypes,
    ]),
  };
}

export function summarizeProfileDelta(profile: StudentProfile) {
  return [
    `Utdanning: ${profile.education}`,
    `Roller: ${profile.desiredRoles.slice(0, 4).join(', ')}`,
    `Steder: ${profile.desiredLocations.slice(0, 4).join(', ')}`,
    `Skills: ${profile.skills.slice(0, 6).join(', ')}`,
  ].join(' · ');
}
