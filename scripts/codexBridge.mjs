import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOST = process.env.INTERNNET_CODEX_BRIDGE_HOST || '127.0.0.1';
const PORT = Number(process.env.INTERNNET_CODEX_BRIDGE_PORT || 8787);
const HERMES_BASE_URL = process.env.HERMES_API_BASE_URL || 'http://127.0.0.1:8642/v1';
const MODEL = process.env.INTERNNET_CODEX_MODEL || 'gpt-5.5';
const HERMES_API_KEY = process.env.HERMES_API_KEY || process.env.API_SERVER_KEY || '';
const ENABLE_ATS_FEEDS = process.env.INTERNNET_ENABLE_ATS_FEEDS === '1';
const MAX_BODY_BYTES = 100_000;
const ALLOWED_ORIGINS = new Set([
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://localhost:5173',
  'http://localhost:5174',
]);
const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, '..');
const sourcesPath = resolve(projectRoot, 'src/data/jobSources.json');

const SAFE_KINDS = new Set(['greenhouse', 'lever', 'ashby', 'teamtailor', 'nav', 'manual']);
const SKILL_SIGNALS = [
  'Python', 'SQL', 'Excel', 'React', 'TypeScript', 'JavaScript', 'APIs', 'Figma', 'User research', 'Market research', 'Data visualization',
  'Analytics', 'Presentation', 'Strategy', 'Financial modeling', 'Cloud', 'Linux', 'Product', 'Machine learning', 'Data science', 'Communication',
  'Recruiting', 'Recruitment', 'Onboarding', 'HR', 'People Operations', 'Talent Acquisition', 'People & Culture', 'Norwegian', 'English', 'Customer support', 'Operations', 'Rekruttering', 'Personal', 'Administrasjon'
];
const EARLY_CAREER_PATTERNS = [
  /\bintern(ship)?s?\b/i, /\bgraduate(s)?\b/i, /\btrainee(s)?\b/i, /\bentry[-\s]?level\b/i, /\bjunior\b/i,
  /\bnew grad\b/i, /\bearly career\b/i, /\bstudent(s)?\b/i, /\bapprentice(ship)?s?\b/i, /\bsummer\b/i, /\bcampus\b/i,
];

function sendJson(req, res, status, payload) {
  const body = status === 204 ? '' : JSON.stringify(payload);
  const origin = req.headers.origin;
  const allowOrigin = origin && ALLOWED_ORIGINS.has(origin) ? origin : 'http://127.0.0.1:5173';
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function cleanMessages(messages) {
  if (!Array.isArray(messages)) throw new Error('messages must be an array');
  return messages.slice(-8).map((message) => {
    const role = message?.role;
    const content = typeof message?.content === 'string' ? message.content.slice(0, 8000) : '';
    if (!['system', 'user', 'assistant'].includes(role) || !content.trim()) {
      throw new Error('invalid message format');
    }
    return { role, content };
  });
}

async function callHermesCodex(messages, maxTokens) {
  const response = await fetch(`${HERMES_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(HERMES_API_KEY ? { Authorization: `Bearer ${HERMES_API_KEY}` } : {}),
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.25,
      top_p: 0.9,
      max_tokens: Math.min(Math.max(Number(maxTokens) || 500, 120), 1600),
      stream: false,
    }),
  });

  const raw = await response.text();
  let data;
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = { raw };
  }

  if (!response.ok) {
    const detail = data?.error?.message || data?.message || raw || `${response.status} ${response.statusText}`;
    throw new Error(`Hermes API svarte ${response.status}: ${String(detail).slice(0, 500)}`);
  }

  const text = data?.choices?.[0]?.message?.content || data?.output_text || data?.content?.[0]?.text;
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Hermes Codex returnerte tomt svar');
  }
  return text.trim();
}

const norm = (value = '') => String(value).toLowerCase();
const stableId = (...parts) => parts.join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 120);
const stripHtml = (value = '') => value
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const detectSkills = (text) => SKILL_SIGNALS.filter((skill) => norm(text).includes(norm(skill)) || (skill === 'APIs' && norm(text).includes('api'))).slice(0, 8);

function inferRoleType(title, description) {
  const text = `${title} ${description}`;
  if (/\bintern(ship)?s?\b|\bpraktik(k)?\b|\bpraksis\b|\bsummer\b|\bsommerjobb\b/i.test(text)) return 'Internship';
  if (/\btrainee(s)?\b|\btraineeprogram\b/i.test(text)) return 'Traineeship';
  if (/\bgraduate(s)?\b|\bnew grad\b|\bnyutdannet\b/i.test(text)) return 'Graduate role';
  if (/\bjunior\b|\bentry[-\s]?level\b|\bearly career\b|\bapprentice(ship)?s?\b|\bstudent(s)?\b|\bcampus\b|\bdeltid\b|\bpart[-\s]?time\b/i.test(text)) return 'Entry-level';
  return 'Other';
}

function greenhouseToImported(source, rawJob) {
  const description = stripHtml(rawJob.content || rawJob.description || '');
  const location = rawJob.location?.name || 'Remote';
  const metadataText = (rawJob.metadata || []).map((item) => item.value).filter((value) => typeof value === 'string').join(' ');
  const text = `${rawJob.title} ${description}`;
  const skills = detectSkills(text);
  return {
    id: stableId('research', 'greenhouse', source.boardToken, rawJob.id || rawJob.internal_job_id || rawJob.title, location),
    title: rawJob.title,
    company: rawJob.company_name || source.company,
    location,
    source: 'Greenhouse',
    sourceKind: 'greenhouse',
    sourceUrl: rawJob.absolute_url || `https://boards.greenhouse.io/${source.boardToken}`,
    description,
    requirements: skills,
    keywords: skills,
    roleType: inferRoleType(rawJob.title, metadataText || description),
    workModel: norm(location).includes('remote') ? 'Remote' : 'Hybrid',
    publishedAt: rawJob.first_published || rawJob.updated_at,
    importedAt: new Date().toISOString(),
  };
}

function leverToImported(source, rawJob) {
  const categories = rawJob.categories || {};
  const categoryText = Object.values(categories).filter(Boolean).join(' ');
  const description = stripHtml([rawJob.descriptionPlain, rawJob.lists?.map((list) => `${list.text} ${list.content}`).join(' '), rawJob.additionalPlain].filter(Boolean).join(' '));
  const location = categories.location || rawJob.workplaceType || 'Remote';
  const text = `${rawJob.text || rawJob.title} ${description}`;
  const skills = detectSkills(text);
  return {
    id: stableId('research', 'lever', source.boardToken, rawJob.id || rawJob.hostedUrl || rawJob.text, location),
    title: rawJob.text || rawJob.title || 'Untitled role',
    company: source.company,
    location,
    source: 'Lever',
    sourceKind: 'lever',
    sourceUrl: rawJob.hostedUrl || rawJob.applyUrl || source.url,
    description,
    requirements: skills,
    keywords: skills,
    roleType: inferRoleType(rawJob.text || rawJob.title || '', categoryText || description),
    workModel: norm(location).includes('remote') || norm(rawJob.workplaceType).includes('remote') ? 'Remote' : 'Hybrid',
    publishedAt: rawJob.createdAt ? new Date(rawJob.createdAt).toISOString() : undefined,
    importedAt: new Date().toISOString(),
  };
}

function firstLocationName(source = {}) {
  const loc = Array.isArray(source.locationList) ? source.locationList[0] : undefined;
  if (!loc) return 'Norge';
  return [loc.city, loc.county].filter(Boolean).join(', ') || loc.municipal || 'Norge';
}

function compactObjectText(value) {
  if (!value) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map(compactObjectText).filter(Boolean).join(' · ');
  if (typeof value === 'object') return Object.values(value).map(compactObjectText).filter(Boolean).join(' · ');
  return '';
}

function navToImported(rawHit) {
  const source = rawHit?._source || rawHit || {};
  const descriptionBits = [
    source.title,
    source.businessName,
    source.employer?.name,
    compactObjectText(source.generatedSearchMetadata),
    ...(Array.isArray(source.occupationList) ? source.occupationList.map((item) => item.title || item.name) : []),
    ...(Array.isArray(source.categoryList) ? source.categoryList.map((item) => item.name || item.title) : []),
  ];
  const description = stripHtml(descriptionBits.filter(Boolean).join(' · '));
  const location = firstLocationName(source);
  const title = source.title || 'Uten tittel';
  const company = source.businessName || source.employer?.name || 'Ukjent arbeidsgiver';
  const uuid = source.uuid || rawHit?._id || stableId(title, company, location);
  const text = `${title} ${description} ${location}`;
  const skills = detectSkills(text);
  return {
    id: stableId('research', 'nav', uuid),
    title,
    company,
    location,
    country: 'Norway',
    source: 'NAV Arbeidsplassen',
    sourceKind: 'nav',
    sourceUrl: `https://arbeidsplassen.nav.no/stillinger/stilling/${uuid}`,
    description: description || `${title} hos ${company}. Åpne NAV-lenken for full annonsetekst.`,
    requirements: skills,
    keywords: skills,
    roleType: inferRoleType(title, description),
    workModel: norm(text).includes('remote') || norm(text).includes('fjern') ? 'Remote' : 'On-site',
    publishedAt: source.published,
    deadline: source.expires,
    importedAt: new Date().toISOString(),
  };
}

function compactTerms(values = []) {
  return [...new Set(values.flatMap((value) => String(value || '').split(/[;,/]|\s+og\s+|\s+eller\s+/i)).map((value) => value.trim()).filter((value) => value.length > 1))];
}

function cleanNavQuery(query) {
  return String(query || '')
    .replace(/site:\S+/gi, ' ')
    .replace(/\b(AND|OR)\b/gi, ' ')
    .replace(/[()"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildNorwegianQueries(plan) {
  const modelQueries = compactTerms(Array.isArray(plan.webQueries) ? plan.webQueries : [])
    .map(cleanNavQuery)
    .filter((query) => query.length > 3)
    .map((query) => /oslo|norge|norway|bergen|trondheim|stavanger/i.test(query) ? query : `${query} Oslo`);
  if (modelQueries.length) return [...new Set(modelQueries)].slice(0, 12);

  const roles = compactTerms([...(plan.targetRoles || []), ...(plan.keywords || [])]);
  const locations = compactTerms(plan.targetLocations || []).filter(Boolean);
  const wantsOslo = locations.some((loc) => /oslo/i.test(loc)) || /oslo/i.test(`${plan.searchGoal} ${plan.candidateSummary}`);
  const locs = wantsOslo ? ['Oslo'] : (locations.length ? locations.slice(0, 2) : ['Oslo']);
  const roleSeeds = roles.filter((term) => /hr|people|rekrutt|talent|onboarding|personal|intern|trainee|graduate|student|summer|sommer|business|utvikling|analyse|marketing|økonomi/i.test(term)).slice(0, 6);
  const defaults = ['internship', 'trainee', 'graduate', 'student', 'sommerjobb'];
  const norwegianHr = ['HR', 'rekruttering', 'Talent Acquisition', 'People Operations', 'People & Culture'];
  const seeds = [...new Set([...roleSeeds, ...defaults, ...norwegianHr])].slice(0, 10);
  const queries = [];
  for (const seed of seeds) {
    for (const loc of locs) queries.push(`${seed} ${loc}`);
  }
  queries.push('internship Oslo', 'trainee Oslo', 'graduate Oslo', 'rekruttering Oslo', 'HR Oslo');
  return [...new Set(queries)].slice(0, 14);
}

async function fetchNavJobs(plan) {
  const queries = buildNorwegianQueries(plan);
  const jobs = [];
  const searched = [];
  const failures = [];

  const results = await Promise.all(queries.map(async (query) => {
    const url = `https://arbeidsplassen.nav.no/stillinger/api/search?q=${encodeURIComponent(query)}`;
    try {
      const payload = await fetchJson(url);
      return { query, hits: payload?.hits?.hits || [] };
    } catch (error) {
      return { query, error };
    }
  }));

  for (const result of results) {
    if ('error' in result) {
      failures.push(`NAV Arbeidsplassen (${result.query}): ${result.error instanceof Error ? result.error.message : 'ukjent feil'}`);
      continue;
    }
    searched.push(`NAV Arbeidsplassen: ${result.query}`);
    for (const hit of result.hits.slice(0, 8)) jobs.push(navToImported(hit));
  }

  const seen = new Set();
  return {
    jobs: jobs.filter((job) => {
      const key = `${job.company}:${job.title}:${job.location}`.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }),
    searched,
    failures,
  };
}

function createSearchLinkSuggestions(plan) {
  const queries = buildNorwegianQueries(plan).slice(0, 6);
  return queries.map((query) => ({
    id: stableId('manual-search', query),
    title: `Søk videre: ${query}`,
    company: 'Direkte søk',
    location: query.match(/oslo/i) ? 'Oslo' : 'Norge',
    country: 'Norway',
    source: 'Manual',
    sourceKind: 'manual',
    sourceUrl: `https://www.google.com/search?q=${encodeURIComponent(`${query} site:arbeidsplassen.nav.no/stillinger OR site:finn.no/job OR site:karrierestart.no`)}`,
    description: `Åpner et vanlig web-søk etter ${query}. Dette er ikke scraping; det er en klikkbar research-lenke brukeren kan følge videre.`,
    requirements: [],
    keywords: query.split(/\s+/).filter(Boolean),
    roleType: /trainee/i.test(query) ? 'Traineeship' : /graduate/i.test(query) ? 'Graduate role' : 'Internship',
    workModel: 'Hybrid',
    importedAt: new Date().toISOString(),
  }));
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { 'User-Agent': 'Internnet-MVP/0.1 safe-ai-research' } });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    return response.json();
  } finally {
    clearTimeout(timeout);
  }
}

function parseJsonObject(text) {
  const cleaned = text.replace(/```json|```/g, '').trim();
  try { return JSON.parse(cleaned); } catch { /* fall through to object extraction */ }
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (match) {
    try { return JSON.parse(match[0]); } catch { /* fall through to fallback plan */ }
  }
  return {};
}

function fallbackPlan(userText, profile = {}) {
  return {
    searchGoal: userText || 'Finn relevante internships og graduate-roller',
    candidateSummary: `${profile.education || 'Student'} søker ${profile.desiredRoles?.join(', ') || 'internships'}`,
    targetRoles: profile.desiredRoles?.length ? profile.desiredRoles : ['Internship', 'Graduate role', 'Trainee'],
    targetLocations: profile.desiredLocations?.length ? profile.desiredLocations : ['Oslo', 'Remote', 'Europe'],
    keywords: [...new Set([...(profile.skills || []), ...(profile.desiredRoles || []), userText].filter(Boolean).join(' ').split(/[^A-Za-zÆØÅæøå0-9+#.-]+/).filter((term) => term.length > 2))].slice(0, 14),
    webQueries: ['internship Oslo', 'trainee Oslo', 'graduate Oslo', 'HR internship Oslo', 'People Operations Oslo', 'rekruttering Oslo'],
    sourceStrategy: ['Use AI-generated Norwegian web/search terms and public NAV Arbeidsplassen results. Do not use old imported ATS demo sources.'],
  };
}

function flattenPlanValues(value) {
  if (Array.isArray(value)) return value.flatMap(flattenPlanValues);
  if (value && typeof value === 'object') return Object.values(value).flatMap(flattenPlanValues);
  if (typeof value === 'string' || typeof value === 'number') return [String(value)];
  return [];
}

function normalizePlan(plan, userText, profile) {
  const fallback = fallbackPlan(userText, profile);
  return {
    ...fallback,
    ...plan,
    searchGoal: typeof plan.searchGoal === 'string' ? plan.searchGoal : fallback.searchGoal,
    candidateSummary: typeof plan.candidateSummary === 'string' ? plan.candidateSummary : JSON.stringify(plan.candidateSummary || fallback.candidateSummary),
    targetRoles: flattenPlanValues(plan.targetRoles).length ? flattenPlanValues(plan.targetRoles).slice(0, 12) : fallback.targetRoles,
    targetLocations: flattenPlanValues(plan.targetLocations).length ? flattenPlanValues(plan.targetLocations).slice(0, 8) : fallback.targetLocations,
    keywords: flattenPlanValues(plan.keywords).length ? flattenPlanValues(plan.keywords).slice(0, 30) : fallback.keywords,
    webQueries: flattenPlanValues(plan.webQueries).length ? flattenPlanValues(plan.webQueries).slice(0, 14) : fallback.webQueries,
    sourceStrategy: flattenPlanValues(plan.sourceStrategy).length ? flattenPlanValues(plan.sourceStrategy).slice(0, 8) : fallback.sourceStrategy,
  };
}

async function createResearchPlan({ userText, profile, cvText }) {
  try {
    const content = await callHermesCodex([
      { role: 'system', content: 'Du lager research-planer for trygge jobb-/internship-søk. Returner KUN gyldig JSON, ingen markdown. Ikke finn opp konkrete jobber. Feltene targetRoles, targetLocations, keywords, webQueries og sourceStrategy må være arrays med strenger. webQueries skal være konkrete norske søkestrenger modellen vil kjøre mot offentlige web-/NAV-kilder.' },
      { role: 'user', content: `Lag en research-plan for denne kandidaten. JSON keys: searchGoal, candidateSummary, targetRoles, targetLocations, keywords, webQueries, sourceStrategy.\n\nBrukermelding: ${String(userText).slice(0, 2000)}\nProfil: ${JSON.stringify(profile).slice(0, 3000)}\nCV tekst: ${String(cvText || '').slice(0, 2500)}\n\nBruk norske/offentlige web-søk og NAV Arbeidsplassen først. Ikke bruk gamle importerte ATS-demoer. Ingen LinkedIn/FINN scraping.` },
    ], 450);
    const parsed = parseJsonObject(content);
    return normalizePlan(parsed, userText, profile);
  } catch {
    return fallbackPlan(userText, profile);
  }
}

function opportunityFit(job, plan) {
  const text = norm(`${job.title} ${job.company} ${job.location} ${job.description} ${job.roleType} ${job.keywords?.join(' ')}`);
  const intent = norm(`${plan.searchGoal} ${plan.candidateSummary} ${plan.targetRoles?.join(' ')} ${plan.keywords?.join(' ')}`);
  const wantsStudentRole = /intern|internship|praksis|praktik|trainee|graduate|student|sommerjobb|junior|entry|early career|nyutdannet/i.test(intent);
  const wantsHr = /\bhr\b|people operations|people & culture|talent acquisition|rekruttering|recruiting|recruitment|onboarding|employer branding|personal/i.test(intent);
  const isExplicitStudentRole = job.roleType === 'Internship' || job.roleType === 'Traineeship' || job.roleType === 'Graduate role';
  const isEarlyCareer = isExplicitStudentRole || job.roleType === 'Entry-level' || EARLY_CAREER_PATTERNS.some((pattern) => pattern.test(text));
  const isHrRelevant = /\bhr\b|rekruttering|rekrutterings|recruiting|recruitment|talent acquisition|people operations|people & culture|personal|onboarding|employer branding/i.test(text);
  const isHrTitle = /\bhr\b|rekruttering|rekrutterings|recruiting|recruitment|talent acquisition|people operations|people & culture|personal|onboarding|employer branding/i.test(norm(job.title));
  const isSenior = /\bsenior\b|\bsr\.?\b|\blead\b|\bprincipal\b|\bstaff\b|\bdirector\b|\bhead of\b|\bvp\b|vice president|\bsjef\b|leder|manager|business partner|seniorrådgiver|rådgiver\/seniorrådgiver/i.test(text);
  const titleHasStudentSignal = EARLY_CAREER_PATTERNS.some((pattern) => pattern.test(job.title));

  if (wantsStudentRole && isSenior && !titleHasStudentSignal) {
    return { category: 'Likely too senior', reason: 'Ser ut som senior/lederrolle, ikke studentrettet internship.', adjustment: -75 };
  }
  if (isExplicitStudentRole && isHrTitle) {
    return { category: 'Exact internship match', reason: 'Studentrettet HR-/People-rolle.', adjustment: 45 };
  }
  if (isExplicitStudentRole) {
    return wantsHr
      ? { category: 'Adjacent/weak match', reason: 'Student-/trainee-/graduate-format, men svak HR-/People-match.', adjustment: -12 }
      : { category: 'Student/early-career match', reason: 'Student-/trainee-/graduate-format, men fagmatch må sjekkes.', adjustment: 30 };
  }
  if (wantsStudentRole && isSenior) return { category: 'Likely too senior', reason: 'Ser ut som senior/lederrolle, ikke studentrettet internship.', adjustment: -65 };
  if (isEarlyCareer && isHrRelevant) {
    return { category: 'Student/early-career match', reason: 'Tidlig-karriere signaler og HR-/People-relevans.', adjustment: 28 };
  }
  if (isHrRelevant) {
    return { category: 'Relevant but not internship', reason: 'Faglig relevant HR-/People-treff, men ikke merket som internship/trainee/graduate.', adjustment: wantsStudentRole ? 18 : 12 };
  }
  if (wantsStudentRole && isEarlyCareer) {
    return wantsHr
      ? { category: 'Adjacent/weak match', reason: 'Tidlig-karriere signal, men svak HR-/People-match.', adjustment: -28 }
      : { category: 'Student/early-career match', reason: 'Tidlig-karriere signal, men svakere fagmatch.', adjustment: 10 };
  }
  return { category: 'Adjacent/weak match', reason: 'Svakere match mot ønsket rolle og karrierenivå.', adjustment: wantsStudentRole ? -35 : -10 };
}

function enrichJobFit(job, plan) {
  const fit = opportunityFit(job, plan);
  return { ...job, fitCategory: fit.category, fitReason: fit.reason };
}

function scoreJob(job, plan) {
  const haystack = norm(`${job.title} ${job.company} ${job.location} ${job.description} ${job.keywords?.join(' ')}`);
  const keywords = [...(plan.keywords || []), ...(plan.targetRoles || []), ...(plan.targetLocations || [])].map(norm).filter((term) => term.length > 2);
  const keywordScore = keywords.reduce((score, term) => score + (haystack.includes(term) ? 10 : 0), 0);
  const roleScore = EARLY_CAREER_PATTERNS.some((pattern) => pattern.test(`${job.title} ${job.description}`)) ? 25 : 0;
  const locationScore = (plan.targetLocations || []).some((loc) => norm(job.location).includes(norm(loc)) || norm(loc).includes(norm(job.location))) ? 24 : 0;
  const titleScore = (plan.targetRoles || []).some((role) => norm(job.title).includes(norm(role).replace(/ intern(ship)?/g, ''))) ? 15 : 0;
  const norwayScore = job.sourceKind === 'nav' || /norway|norge|oslo|bergen|trondheim|stavanger/i.test(`${job.country || ''} ${job.location}`) ? 35 : 0;
  const osloScore = /oslo/i.test(job.location) ? 28 : 0;
  const norwegianHrScore = /\bhr\b|rekruttering|rekrutterings|recruiting|recruitment|talent acquisition|people|personal|onboarding/i.test(`${job.title} ${job.description}`) ? 22 : 0;
  const internationalPenalty = job.sourceKind !== 'nav' && /oslo|norge|norway/i.test(`${plan.targetLocations?.join(' ')} ${plan.searchGoal}`) && !/oslo|norge|norway/i.test(`${job.location} ${job.country || ''}`) ? -35 : 0;
  return keywordScore + roleScore + locationScore + titleScore + norwayScore + osloScore + norwegianHrScore + internationalPenalty + opportunityFit(job, plan).adjustment;
}

async function researchJobs(body) {
  const userText = typeof body.userText === 'string' ? body.userText.slice(0, 4000) : '';
  const profile = body.profile && typeof body.profile === 'object' ? body.profile : {};
  const cvText = typeof body.cvText === 'string' ? body.cvText.slice(0, 5000) : '';
  const plan = await createResearchPlan({ userText, profile, cvText });
  const sources = JSON.parse(await readFile(sourcesPath, 'utf8'));
  const imported = [];
  const failures = [];
  const searchedSources = [];

  const navResearch = await fetchNavJobs(plan);
  imported.push(...navResearch.jobs);
  failures.push(...navResearch.failures);
  searchedSources.push(...navResearch.searched);

  for (const source of sources.filter((item) => ENABLE_ATS_FEEDS && item.enabled && !/roblox/i.test(item.company || item.id || ''))) {
    if (!SAFE_KINDS.has(source.kind)) {
      failures.push(`${source.id}: unsafe source kind skipped`);
      continue;
    }
    try {
      const payload = await fetchJson(source.url);
      const rawJobs = Array.isArray(payload) ? payload : payload.jobs || [];
      const normalized = rawJobs
        .map((job) => source.kind === 'greenhouse' ? greenhouseToImported(source, job) : leverToImported(source, job))
        .filter((job) => job.sourceUrl.startsWith('https://'))
        .filter((job) => !/sample|instruction/i.test(job.title))
        .filter((job) => !/\b(senior|principal|staff|director|vp|vice president)\b/i.test(job.title) || job.roleType === 'Internship')
        .map((job) => ({ job, score: scoreJob(job, plan) }))
        .filter((item) => item.score > 0 || EARLY_CAREER_PATTERNS.some((pattern) => pattern.test(item.job.title)))
        .sort((a, b) => b.score - a.score)
        .slice(0, 8)
        .map((item) => item.job);
      imported.push(...normalized);
      searchedSources.push(`${source.company} (${source.kind})`);
    } catch (error) {
      failures.push(`${source.company}: ${error instanceof Error ? error.message : 'ukjent feil'}`);
    }
  }

  const seen = new Set();
  let jobs = imported
    .sort((a, b) => scoreJob(b, plan) - scoreJob(a, plan))
    .filter((job) => {
      const key = `${job.company}:${job.title}:${job.location}`.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 12)
    .map((job) => enrichJobFit(job, plan));

  const strongJobs = jobs.filter((job) => ['Exact internship match', 'Student/early-career match', 'Relevant but not internship'].includes(job.fitCategory) && scoreJob(job, plan) >= 20);
  if (!strongJobs.length) jobs = createSearchLinkSuggestions(plan).map((job) => enrichJobFit(job, plan));

  let summary = jobs.length
    ? `Jeg researchet ${searchedSources.length} kilder/søk, inkludert NAV Arbeidsplassen for norske treff, og fant ${jobs.length} muligheter eller relevante videre-søk. Beste funn: ${jobs.slice(0, 3).map((job) => `${job.title} hos ${job.company}`).join('; ')}.`
    : 'Jeg fant ingen sterke live-treff i de trygge kildene akkurat nå. Jeg viser målrettede norske søkelenker i stedet for å late som internasjonale treff er relevante.';

  return { jobs, summary, plan, provider: 'hermes-codex', model: MODEL, searchedSources, failures };
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    sendJson(req, res, 403, { error: 'Origin not allowed' });
    return;
  }

  if (req.method === 'OPTIONS') {
    sendJson(req, res, 204, {});
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    sendJson(req, res, 200, { ok: true, provider: 'hermes-codex', hermesBaseUrl: HERMES_BASE_URL, model: MODEL });
    return;
  }

  if (req.method !== 'POST' || !['/api/codex-chat', '/api/research-jobs'].includes(req.url || '')) {
    sendJson(req, res, 404, { error: 'Not found' });
    return;
  }

  try {
    const body = JSON.parse(await readBody(req));
    if (req.url === '/api/research-jobs') {
      const payload = await researchJobs(body);
      sendJson(req, res, 200, payload);
      return;
    }
    const messages = cleanMessages(body.messages);
    const text = await callHermesCodex(messages, body.maxTokens);
    sendJson(req, res, 200, { text, provider: 'hermes-codex', model: MODEL });
  } catch (error) {
    sendJson(req, res, 502, { error: error instanceof Error ? error.message : 'Unknown bridge error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[internnet-codex-bridge] listening on http://${HOST}:${PORT}`);
  console.log(`[internnet-codex-bridge] forwarding to ${HERMES_BASE_URL}/chat/completions with model ${MODEL}`);
});
