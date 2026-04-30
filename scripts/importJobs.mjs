import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, '..');
const sourcesPath = resolve(projectRoot, 'src/data/jobSources.json');
const outputPath = resolve(projectRoot, 'src/data/importedJobs.json');

const SAFE_KINDS = new Set(['greenhouse', 'lever', 'ashby', 'teamtailor', 'manual']);
const EARLY_CAREER_PATTERNS = [
  /\bintern(ship)?s?\b/i,
  /\bgraduate(s)?\b/i,
  /\btrainee(s)?\b/i,
  /\bentry[-\s]?level\b/i,
  /\bjunior\b/i,
  /\bnew grad\b/i,
  /\bearly career\b/i,
  /\bstudent(s)?\b/i,
  /\bapprentice(ship)?s?\b/i,
  /\bsummer\b/i,
  /\bcampus\b/i,
];
const SKILL_SIGNALS = [
  'Python', 'SQL', 'Excel', 'React', 'TypeScript', 'JavaScript', 'APIs', 'Figma', 'User research', 'Market research', 'Data visualization',
  'Analytics', 'Presentation', 'Strategy', 'Financial modeling', 'Cloud', 'Linux', 'Product', 'Machine learning', 'Data science', 'Communication'
];

const stripHtml = (value = '') => value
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
const norm = (value = '') => value.toLowerCase();
const stableId = (...parts) => parts.join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 120);
const isClearlyNotStudentFriendly = (job) => /\b(senior|principal|staff|director|vp|vice president|manager)\b/i.test(job.title) && job.roleType !== 'Internship';
const isSamplePosting = (job) => /sample|instruction/i.test(job.title);
const detectSkills = (text) => SKILL_SIGNALS.filter((skill) => norm(text).includes(norm(skill)) || (skill === 'APIs' && norm(text).includes('api'))).slice(0, 8);

function inferRoleType(title, description) {
  const text = `${title} ${description}`;
  if (/\bintern(ship)?s?\b/i.test(text) || /\bsummer\b/i.test(text)) return 'Internship';
  if (/\btrainee(s)?\b/i.test(text)) return 'Traineeship';
  if (/\bgraduate(s)?\b/i.test(text) || /\bnew grad\b/i.test(text)) return 'Graduate role';
  if (/\bjunior\b/i.test(text) || /\bentry[-\s]?level\b/i.test(text) || /\bearly career\b/i.test(text) || /\bapprentice(ship)?s?\b/i.test(text) || /\bstudent(s)?\b/i.test(text) || /\bcampus\b/i.test(text)) return 'Entry-level';
  return 'Other';
}

function greenhouseToImported(source, rawJob) {
  const description = stripHtml(rawJob.content || rawJob.description || '');
  const location = rawJob.location?.name || 'Remote';
  const metadataText = (rawJob.metadata || []).map((item) => item.value).filter((value) => typeof value === 'string').join(' ');
  const text = `${rawJob.title} ${description}`;
  const skills = detectSkills(text);
  return {
    id: stableId('greenhouse', source.boardToken, rawJob.id || rawJob.internal_job_id || rawJob.title, location),
    title: rawJob.title,
    company: rawJob.company_name || source.company,
    location,
    source: 'Greenhouse',
    sourceKind: 'greenhouse',
    sourceUrl: rawJob.absolute_url || `https://boards.greenhouse.io/${source.boardToken}`,
    description,
    requirements: skills,
    keywords: skills,
    roleType: inferRoleType(rawJob.title, metadataText),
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
    id: stableId('lever', source.boardToken, rawJob.id || rawJob.hostedUrl || rawJob.text, location),
    title: rawJob.text || rawJob.title || 'Untitled role',
    company: source.company,
    location,
    source: 'Lever',
    sourceKind: 'lever',
    sourceUrl: rawJob.hostedUrl || rawJob.applyUrl || source.url,
    description,
    requirements: skills,
    keywords: skills,
    roleType: inferRoleType(rawJob.text || rawJob.title || '', categoryText),
    workModel: norm(location).includes('remote') || norm(rawJob.workplaceType).includes('remote') ? 'Remote' : 'Hybrid',
    publishedAt: rawJob.createdAt ? new Date(rawJob.createdAt).toISOString() : undefined,
    importedAt: new Date().toISOString(),
  };
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'Internnet-MVP/0.1 safe-public-ats-import' } });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.json();
}

async function main() {
  const sources = JSON.parse(await readFile(sourcesPath, 'utf8'));
  const imported = [];
  const failures = [];

  for (const source of sources.filter((item) => item.enabled)) {
    if (!SAFE_KINDS.has(source.kind)) {
      failures.push(`${source.id}: skipped unsafe source kind ${source.kind}`);
      continue;
    }

    try {
      const payload = await fetchJson(source.url);
      const rawJobs = Array.isArray(payload) ? payload : payload.jobs || [];
      const normalized = rawJobs
        .map((job) => source.kind === 'greenhouse' ? greenhouseToImported(source, job) : leverToImported(source, job))
        .filter((job) => job.roleType !== 'Other' || EARLY_CAREER_PATTERNS.some((pattern) => pattern.test(job.title)))
        .filter((job) => !isClearlyNotStudentFriendly(job) && !isSamplePosting(job))
        .filter((job) => job.sourceUrl.startsWith('https://'))
        .slice(0, 30);
      imported.push(...normalized);
      console.log(`${source.id}: imported ${normalized.length}/${rawJobs.length}`);
    } catch (error) {
      failures.push(`${source.id}: ${error.message}`);
    }
  }

  const seen = new Set();
  const deduped = imported.filter((job) => {
    const key = `${job.company}:${job.title}:${job.location}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  await writeFile(outputPath, `${JSON.stringify(deduped, null, 2)}\n`);
  console.log(`Wrote ${deduped.length} jobs to ${outputPath}`);
  if (failures.length) {
    console.warn('Import warnings:');
    failures.forEach((failure) => console.warn(`- ${failure}`));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
