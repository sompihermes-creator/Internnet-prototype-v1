import type { Role, StudentProfile } from '../types';
import { calculateMatch } from './matching';

const KNOWN_SKILLS = [
  'Python', 'Excel', 'SQL', 'React', 'TypeScript', 'Figma', 'Git', 'APIs', 'Market research',
  'Data visualization', 'Strategy', 'Presentation', 'Financial modeling', 'User research', 'Cloud', 'Linux', 'Norwegian', 'English',
  'HR', 'Recruiting', 'People Operations', 'Onboarding', 'Communication', 'Employment law', 'Data analysis', 'Machine Learning',
];

const TARGET_SIGNALS = ['Product', 'Venture', 'Analytics', 'Strategy', 'Software', 'UX', 'Business development', 'Graduate', 'HR', 'People Operations'];

const norm = (value: string) => value.toLowerCase();
const STOPWORDS = new Set(['jeg', 'har', 'med', 'for', 'til', 'og', 'the', 'and', 'innen', 'relevante', 'finn', 'søk', 'etter', 'min', 'mitt']);

function tokenizeSearch(query: string) {
  return norm(query)
    .split(/[^a-zæøå0-9+#.]+/i)
    .map((token) => token.trim())
    .filter((token) => token && !STOPWORDS.has(token) && (token.length > 2 || token === 'ai' || token === 'ml'));
}

function textHasToken(text: string, token: string) {
  if (token === 'ai' || token === 'ml') return new RegExp(`\\b${token}\\b`, 'i').test(text);
  return text.includes(token);
}

export interface CvAnalysis {
  summary: string;
  detectedSkills: string[];
  targetSignals: string[];
  gaps: string[];
  proofPoints: string[];
}

export interface RoleSearchHit {
  role: Role;
  score: number;
  sourceUrl: string;
  searchRationale: string[];
}

export interface OptimizationPlan {
  headline: string;
  cvBullets: string[];
  coverLetterAngle: string;
  missingKeywords: string[];
  applicationChecklist: string[];
}

export function analyzeCvText(cvText: string): CvAnalysis {
  const text = norm(cvText);
  const detectedSkills = KNOWN_SKILLS.filter((skill) => {
    const skillText = norm(skill);
    if (skill === 'Market research') return text.includes('market research') || text.includes('markedsanalyse') || text.includes('research');
    if (skill === 'Data visualization') return text.includes('data visualization') || text.includes('dashboard') || text.includes('visualisering');
    if (skill === 'People Operations') return text.includes('people operations') || text.includes('people ops');
    if (skill === 'Employment law') return text.includes('employment law') || text.includes('arbeidsrett');
    if (skill === 'Machine Learning') return text.includes('machine learning') || /\bml\b/.test(text) || /\bai\b/.test(text);
    return new RegExp(`(^|[^a-zæøå0-9])${skillText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-zæøå0-9]|$)`, 'i').test(text);
  });
  const targetSignals = TARGET_SIGNALS.filter((signal) => text.includes(norm(signal)) || (signal === 'Product' && text.includes('product management')) || (signal === 'Venture' && text.includes('venture capital')) || (signal === 'HR' && /\bhr\b|human resources|personalledelse/.test(text)) || (signal === 'People Operations' && /people operations|rekruttering|onboarding|talent/.test(text)));
  const gaps = ['SQL', 'Figma', 'Financial modeling', 'React'].filter((skill) => !detectedSkills.includes(skill)).slice(0, 3);
  const proofPoints = [
    text.includes('startup') ? 'Startup experience / entrepreneurial signal' : '',
    text.includes('dashboard') ? 'Built an analytical dashboard' : '',
    text.includes('case') ? 'Case/project experience' : '',
  ].filter(Boolean);

  return {
    summary: detectedSkills.length
      ? `CV-en viser ${detectedSkills.slice(0, 4).join(', ')} og ${targetSignals.length ? targetSignals.join(' / ') : 'early-career'} retning.`
      : 'Last opp eller lim inn mer CV-tekst for å hente ut skills, prosjekter og retning.',
    detectedSkills,
    targetSignals,
    gaps,
    proofPoints,
  };
}

export function searchRoleAds(query: string, roles: Role[], profile: StudentProfile): RoleSearchHit[] {
  const q = norm(query);
  const tokens = tokenizeSearch(q);

  return roles
    .map((role) => {
      const haystack = norm([
        role.title, role.companyId, role.companyName || '', role.city, role.country, role.industry, role.type, role.workModel, role.source, role.sourceKind || '',
        role.summary, ...role.requiredSkills, ...role.requirements,
        role.fullDescription || '',
      ].join(' '));
      const tokenHits = tokens.filter((token) => textHasToken(haystack, token)).length;
      const titleHits = tokens.filter((token) => textHasToken(norm(role.title), token)).length;
      const companyHits = tokens.filter((token) => textHasToken(norm(`${role.companyId} ${role.companyName || ''}`), token)).length;
      const cityHits = tokens.filter((token) => textHasToken(norm(`${role.city} ${role.country}`), token)).length;
      const match = calculateMatch(profile, role);
      const fitAdjustment = role.fitCategory === 'Exact internship match' ? 32
        : role.fitCategory === 'Student/early-career match' ? 20
          : role.fitCategory === 'Relevant but not internship' ? -10
            : role.fitCategory === 'Likely too senior' ? -55
              : role.fitCategory === 'Adjacent/weak match' ? -35
                : 0;
      const uncappedScore = match.score + tokenHits * 9 + titleHits * 32 + companyHits * 45 + cityHits * 8 + (role.isImported ? 6 : 0) + (role.featured ? 4 : 0) + fitAdjustment;
      const fitCap = role.fitCategory === 'Exact internship match' ? 99
        : role.fitCategory === 'Student/early-career match' ? 82
          : role.fitCategory === 'Relevant but not internship' ? 78
            : role.fitCategory === 'Likely too senior' ? 44
              : role.fitCategory === 'Adjacent/weak match' ? 52
                : Number.POSITIVE_INFINITY;
      const score = Math.min(uncappedScore, fitCap);
      const searchRationale = [
        role.fitReason || (tokenHits ? `Matcher ${tokenHits} søkeord fra “${query}”.` : 'Ikke en direkte tekstmatch, men relevant via profilscore.'),
        `${role.city} / ${role.country} er relevant lokasjonssignal.`,
        `${role.source}-annonse med ${role.requiredSkills.slice(0, 3).join(', ')} som nøkkelord.`,
      ];
      return { role, score, sourceUrl: role.externalUrl, searchRationale };
    })
    .filter((hit) => tokens.length === 0 || hit.score >= 45 || tokens.some((token) => norm(hit.role.title).includes(token)))
    .sort((a, b) => b.score - a.score);
}

export function createOptimizationPlan(profile: StudentProfile, role: Role, cvText: string): OptimizationPlan {
  const analysis = analyzeCvText(cvText || profile.skills.join(' '));
  const match = calculateMatch(profile, role);
  const missingKeywords = role.requiredSkills.filter((skill) => !analysis.detectedSkills.includes(skill));
  const strongest = role.requiredSkills.filter((skill) => analysis.detectedSkills.includes(skill)).slice(0, 3);

  return {
    headline: `Optimaliser CV og søknad for ${role.title}`,
    cvBullets: [
      `Åpn CV-en med en tydelig profil: “${profile.education} candidate targeting ${role.title.toLowerCase()} roles in ${role.industry}.”`,
      `Flytt ${strongest.length ? strongest.join(', ') : profile.skills.slice(0, 3).join(', ')} opp i første tredjedel av CV-en.`,
      `Skriv ett konkret prosjektpunkt med effekt: problem → handling → resultat, knyttet til ${role.companyId}.`,
      missingKeywords[0] ? `Legg inn bevis for ${missingKeywords[0]} eller ta et lite prosjekt som viser det før søknad.` : 'Du dekker kjerneordene godt; fokuser på presise resultater og relevans.',
    ],
    coverLetterAngle: `Vinkle søknaden mot ${role.companyId}: hvorfor ${role.industry}, hvorfor ${role.city}, og hvordan profilen din løser behovene i annonsen. Nåværende match: ${match.score}.`,
    missingKeywords,
    applicationChecklist: [
      'Speil 4–6 nøkkelord fra annonsen i CV og søknad.',
      'Legg mest relevant prosjekt øverst under erfaring/prosjekter.',
      'Skriv en kort, spesifikk motivasjon for selskapet — ikke generisk studenttekst.',
      'Avslutt med tilgjengelighet, lokasjon og ønsket arbeidsmodell.',
    ],
  };
}

export function createCoverLetterDraft(profile: StudentProfile, role: Role, cvText: string): string {
  const analysis = analyzeCvText(cvText || profile.skills.join(' '));
  const matched = role.requiredSkills.filter((skill) => analysis.detectedSkills.includes(skill) || profile.skills.includes(skill)).slice(0, 4);
  const missing = role.requiredSkills.filter((skill) => !matched.includes(skill)).slice(0, 3);
  const company = role.companyName || role.companyId;

  return [
    `Søknadsutkast – ${role.title} hos ${company}`,
    '',
    `Hei ${company},`,
    '',
    `Jeg søker på ${role.title} fordi rollen kombinerer ${role.industry.toLowerCase()} med konkrete problemstillinger jeg ønsker å jobbe med som ${profile.education}-student. Annonsen deres fremhever ${role.requiredSkills.slice(0, 3).join(', ')}, og det gjør rollen spesielt relevant for profilen min.`,
    '',
    matched.length
      ? `Jeg kan allerede vise til ${matched.join(', ')} fra CV/profilen min. I søknaden ville jeg konkretisert dette med ett prosjekt eller én erfaring der jeg forklarer problem, handling og resultat.`
      : `CV-en min bør tydeliggjøre mer direkte bevis for kravene deres. Før søknad ville jeg løftet frem relevante prosjekter, kurs eller erfaring som viser ${role.requiredSkills.slice(0, 3).join(', ')}.`,
    '',
    `Det som motiverer meg med ${company}, er muligheten til å lære i et reelt team og bidra tidlig. Jeg kan bidra med struktur, læringsvilje og evnen til å oversette studentprosjekter til praktisk verdi for teamet.`,
    '',
    missing.length ? `Før innsending bør jeg styrke søknaden med tydeligere bevis for: ${missing.join(', ')}.` : 'Kjerneordene i annonsen er godt dekket; neste steg er å gjøre eksemplene mer konkrete.',
    '',
    'Vennlig hilsen,',
    profile.name,
  ].join('\n');
}

export function createCvReviewDraft(profile: StudentProfile, role: Role, cvText: string): string {
  const plan = createOptimizationPlan(profile, role, cvText);
  const analysis = analyzeCvText(cvText);
  return [
    `CV-review mot ${role.title}`,
    '',
    `Kort vurdering: ${analysis.summary}`,
    '',
    'Viktigste forbedringer:',
    ...plan.cvBullets.map((bullet, index) => `${index + 1}. ${bullet}`),
    '',
    `Manglende nøkkelord fra annonsen: ${plan.missingKeywords.join(', ') || 'ingen kritiske'}.`,
    `Søknadsvinkel: ${plan.coverLetterAngle}`,
  ].join('\n');
}

export function createChatReply(message: string, profile: StudentProfile, selectedRole?: Role): string {
  const text = norm(message);
  const role = selectedRole;

  if (text.includes('optimaliser') || text.includes('cv') || text.includes('søknad') || text.includes('application')) {
    if (!role) return 'Velg en rolle i huben til høyre, så lager jeg en konkret CV- og søknadsoptimalisering for akkurat den annonsen.';
    const plan = createOptimizationPlan(profile, role, profile.skills.join(' '));
    return `CV-plan for ${role.title}: ${plan.cvBullets.slice(0, 2).join(' ')} Manglende nøkkelord: ${plan.missingKeywords.join(', ') || 'ingen kritiske'}.`;
  }

  if (text.includes('tren') || text.includes('lære') || text.includes('kompetanse') || text.includes('forbedre')) {
    const target = role?.title || profile.desiredRoles[0] || 'din neste rolle';
    return `Her er en treningsplan for ${target}: 1) bygg ett konkret caseprosjekt, 2) dokumenter resultatet i CV/portfolio, 3) legg til de 2 viktigste nøkkelordene fra annonsene du søker på, 4) tren intervjusvar med STAR-format.`;
  }

  if (text.includes('finn') || text.includes('jobb') || text.includes('rolle') || text.includes('internship')) {
    return 'Jeg søker etter roller ved å tolke profilen din mot stillingsannonser i huben. Prøv et søk som “product oslo internship” eller “venture analyst London”, så rangerer jeg annonsene og forklarer hvordan du bør posisjonere deg.';
  }

  return 'Fortell meg hva du kan, hvilken rolle du vil ha, eller lim inn en stillingsannonse. Jeg kan lage treningsplan, finne relevante roller og optimalisere CV/søknad mot valgt annonse.';
}
