import type { Role, StudentProfile } from '../types';
import { searchRoleAds, type RoleSearchHit } from './coach';
import { deriveProfileFromText } from './profileFromText';

export type ChatIntent = 'job_search' | 'job_action' | 'cv_update' | 'general_chat';

const includesAny = (text: string, terms: string[]) => terms.some((term) => text.includes(term));

const jobSearchTerms = [
  'finn', 'søk', 'søk etter', 'relevante jobber', 'jobb', 'jobber', 'stilling', 'stillinger', 'rolle', 'roller',
  'internship', 'internships', 'intern', 'praksis', 'trainee', 'graduate', 'entry-level', 'entry level', 'sommerjobb',
];

const jobActionTerms = [
  'søknad', 'søknadsbrev', 'cover letter', 'application', 'optimaliser', 'optimalisere', 'forbedre min cv', 'improve my cv', 'cv mot', 'cv-en min mot', 'min cv mot',
  'intervju', 'intervjuforberedelse', 'intervjutrening', 'passer denne', 'den valgte jobben', 'denne stillingen',
];

const cvUpdateTerms = ['cv:', 'lim inn cv', 'her er cv', 'cv-tekst'];

const profileAnswerTerms = [
  'jeg utdanner', 'utdanner meg', 'jeg studerer', 'studerer', 'student', 'bachelor', 'master', 'studie', 'studieprogram',
  'går ', 'år', 'karrierenivå', 'er 2', 'er 3', 'ønsker', 'vil jobbe', 'jeg kan', 'skills', 'språk', 'norsk', 'engelsk',
];

const profileContextTerms = [
  'oslo', 'bergen', 'trondheim', 'stavanger', 'norge', 'remote', 'hybrid', 'hr', 'ledelse', 'rekruttering',
  'people operations', 'people & culture', 'talent', 'onboarding', 'excel', 'kommunikasjon', 'marketing', 'økonomi',
  'analyse', 'data', 'software', 'utvikler', 'design', 'salg', 'internship', 'trainee', 'graduate',
];

function looksLikeSearchProfileAnswer(text: string) {
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  return wordCount >= 5 && includesAny(text, profileAnswerTerms) && includesAny(text, profileContextTerms);
}

export function detectChatIntent(message: string): ChatIntent {
  const text = message.toLowerCase();

  if (text.trim().startsWith('cv:') || includesAny(text, cvUpdateTerms)) return 'cv_update';
  if (includesAny(text, jobActionTerms)) return 'job_action';
  if (includesAny(text, jobSearchTerms)) return 'job_search';
  if (looksLikeSearchProfileAnswer(text)) return 'job_search';

  return 'general_chat';
}

function resultLine(hit: RoleSearchHit, index: number) {
  const role = hit.role;
  const sourceLabel = role.isImported ? 'Real ATS' : 'Demo';
  return `${index + 1}. ${role.title} — ${role.companyName || role.companyId} (${role.city}, ${role.source}, ${sourceLabel}) URL: ${role.externalUrl}`;
}

export function buildChatSearchQuery(userText: string, profile: StudentProfile, cvText: string) {
  const lower = userText.toLowerCase();
  const expandedTerms = [
    lower.includes('internship') || lower.includes('praksis') ? 'intern intern' : '',
    lower.includes('ai') || lower.includes('kunstig intelligens') ? 'machine learning ml applied scientist software' : '',
    lower.includes('software') || lower.includes('utvikler') ? 'software engineer developer programming' : '',
    lower.includes('oslo') ? 'oslo norway' : '',
  ];

  const shouldUseCvForSearch = cvText.length > 120 || lower.includes('cv') || lower.includes('profil');

  return [
    userText,
    ...expandedTerms,
    profile.education,
    profile.skills.join(' '),
    shouldUseCvForSearch ? cvText : '',
  ].filter(Boolean).join(' ');
}

export function buildChatJobSearch(options: {
  userText: string;
  roles: Role[];
  profile: StudentProfile;
  cvText: string;
}) {
  const { userText, roles, profile, cvText } = options;
  const intent = detectChatIntent(userText);
  const derivedProfile = deriveProfileFromText(profile, `${cvText}\n${userText}`);
  const query = buildChatSearchQuery(userText, derivedProfile, cvText);
  const rankedHits = searchRoleAds(query, roles, derivedProfile);
  const realAtsHits = rankedHits.filter((hit) => hit.role.isImported);
  const hits = (realAtsHits.length ? realAtsHits : rankedHits).slice(0, 8);
  const selectedRole = hits[0]?.role;
  const topResults = hits.slice(0, 3);
  const profileSummary = `${derivedProfile.education}; ${derivedProfile.desiredRoles.slice(0, 3).join(', ')}; ${derivedProfile.desiredLocations.slice(0, 3).join(', ')}`;

  const assistantSummary = topResults.length
    ? `Jeg fant ${hits.length} relevante jobber basert på chatten din (${profileSummary}). Beste matcher: ${topResults.map((hit) => `${hit.role.title} hos ${hit.role.companyName || hit.role.companyId}`).join('; ')}. Jeg har oppdatert jobbene til høyre — klikk en rolle for full annonse, CV-optimalisering og søknadsutkast.`
    : 'Jeg fant ingen gode treff i de importerte ATS-jobbene akkurat nå. Prøv å nevne rolle, by, fagområde eller last inn flere kilder med npm run import:jobs.';

  const llmPrompt = [
    'Bruk disse konkrete jobbresultatene fra Intern’net-jobbsøket. Ikke gi bare generelle tips.',
    'Du skal forklare treffene kort, anbefale hvor brukeren bør starte, og be brukeren åpne jobbene til høyre for full annonse/CV/søknad.',
    'Ikke lat som du har søkt mer på internett enn resultatlisten under. Ikke finn opp jobber.',
    '',
    `Brukerens melding: ${userText}`,
    `Kandidat: ${profile.name}`,
    `Utdanning: ${derivedProfile.education} ved ${derivedProfile.school}`,
    `Skills/profil: ${derivedProfile.skills.join(', ')}`,
    `Tolkede målroller: ${derivedProfile.desiredRoles.join(', ')}`,
    `Tolkede lokasjoner: ${derivedProfile.desiredLocations.join(', ')}`,
    `CV-tekst: ${cvText || 'Ingen CV-tekst lastet inn.'}`,
    '',
    'Konkrete jobbresultater:',
    topResults.length ? topResults.map(resultLine).join('\n') : 'Ingen treff.',
    '',
    'Svar på norsk. Start med “Jeg fant …”. Bruk maks 6 punkter. Nevn konkrete jobbtitler og selskaper fra listen.',
  ].join('\n');

  return { intent, query, hits, selectedRole, assistantSummary, llmPrompt, derivedProfile };
}
