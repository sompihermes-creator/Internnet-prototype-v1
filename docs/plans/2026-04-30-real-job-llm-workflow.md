# Real Job + Local LLM Workflow Implementation Plan

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task.

**Goal:** Turn Intern’net from a visually convincing prototype into a functional local workflow: upload/read CV, search legally safe real job feeds, inspect full job descriptions, select a job, and send structured CV/application tasks into the local LLM coach.

**Architecture:** Keep the MVP local-first and low-risk. Job data is imported from public structured ATS endpoints into `src/data/importedJobs.json`; the React app uses that data offline at runtime. The left chat pane becomes the action engine: right-side job selections and buttons generate structured prompts to the local Qwen model with CV text + full job description + requirements.

**Tech Stack:** React + TypeScript + Vite, Vitest, local llama.cpp OpenAI-compatible endpoint at `http://127.0.0.1:8080/v1/chat/completions`, Node import script for public ATS feeds.

---

## Current Reality / Problem

Today the app technically imports some real ATS jobs, but the product still feels like a mock because:

- Right-side cards show only short summaries, not the full job description.
- The selected job is not deeply connected to the left LLM workflow.
- Buttons in the optimization panel only show deterministic suggestions; they do not push a real task into the local language model.
- Company names are stored as slugs like `roblox`, not displayed as human-friendly names.
- The welcome screen still says `FINN · LinkedIn · Glassdoor · Indeed`, which contradicts the safe-source strategy.
- CV upload reads text files, but PDF/DOC upload mostly falls back to filename/prototype text.
- Chat search can update selected role, but the LLM call can still receive the previous selected role because React state updates are async.

## Non-negotiable Legal / Risk Guardrails

- Do **not** scrape LinkedIn, FINN, Glassdoor, Indeed, or pages where ToS/API permission is unclear.
- Only use structured, public, employer-controlled endpoints first:
  - Greenhouse public board API
  - Lever public postings API
  - Ashby public postings API if implemented later
  - Teamtailor only if a public endpoint/feed is documented or explicitly allowed
  - Manual/company career links only as normal outbound links, not scraper targets
- Runtime app must not require API keys.
- No secrets in browser.
- LLM must not claim to have live internet access; it should use only imported job data and user CV context.
- Every imported job must keep `sourceUrl` so user can verify/apply at original source.

---

## Acceptance Criteria

When this plan is implemented:

1. The user can upload/paste a CV and the app keeps the CV text available to the local LLM.
2. The user can run a real job import with `npm run import:jobs` and see visible source/company diversity in the UI.
3. The right pane clearly distinguishes:
   - imported real ATS jobs
   - prototype/demo jobs
4. Clicking a job opens a full detail panel with:
   - company name
   - source name
   - original source link
   - full job description
   - requirements/keywords
   - match explanation
5. The selected job detail panel has buttons:
   - `Spør coachen om denne jobben`
   - `Optimaliser CV mot denne jobben`
   - `Lag søknadsutkast`
   - `Lag intervjutrening`
6. Clicking those buttons sends a structured prompt to the left local LLM chat using:
   - full selected job description
   - requirements/keywords
   - CV text
   - profile data
   - exact requested action
7. LLM response appears in the left chat, not only as static text on the right.
8. Search and chat-driven job selection use the same selected role/job object, avoiding stale state.
9. Tests cover the job-detail and prompt-building logic.
10. `npm run import:jobs && npm test && npm run build` passes.

---

## Data Model Changes

### Target shape

Extend `Role` so imported jobs keep enough information for a real workflow:

```ts
export interface Role {
  id: string;
  title: string;
  companyId: string;
  companyName?: string;
  city: string;
  country: string;
  type: RoleType;
  workModel: WorkModel;
  duration: string;
  deadline: string;
  source: SourceName;
  sourceKind?: 'greenhouse' | 'lever' | 'ashby' | 'teamtailor' | 'manual' | 'prototype';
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
}
```

Why:

- `summary` remains short for cards.
- `fullDescription` feeds the detail panel and LLM.
- `companyName` avoids displaying only slugs.
- `sourceKind` and `isImported` let UI label real vs prototype jobs.

---

## Task 1: Add job-detail fields to types and normalization

**Objective:** Preserve full job data from import through the UI.

**Files:**

- Modify: `src/types/index.ts`
- Modify: `src/lib/jobImport/normalize.ts`
- Test: `tests/jobImport.test.ts`

**Step 1: Write failing test**

Add assertions to existing import normalization test:

```ts
expect(role.companyName).toBe('Roblox');
expect(role.isImported).toBe(true);
expect(role.sourceKind).toBe('greenhouse');
expect(role.fullDescription).toContain('Work with user research');
```

**Step 2: Run test**

```bash
npm test -- tests/jobImport.test.ts
```

Expected: FAIL because fields do not exist yet.

**Step 3: Implement fields**

In `src/types/index.ts`, add optional fields to `Role`:

```ts
companyName?: string;
sourceKind?: 'greenhouse' | 'lever' | 'ashby' | 'teamtailor' | 'manual' | 'prototype';
isImported?: boolean;
fullDescription?: string;
```

In `normalizeImportedJob`, set:

```ts
companyName: job.company,
sourceKind: job.sourceKind,
isImported: true,
fullDescription: job.description.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(),
summary: cleanDescription.slice(0, 220) || `${job.title} hos ${job.company}`,
```

Use a local `cleanDescription` const so `summary` and `fullDescription` stay consistent.

**Step 4: Run test**

```bash
npm test -- tests/jobImport.test.ts
```

Expected: PASS.

---

## Task 2: Make safe sources visible and remove misleading source claims

**Objective:** UI should show that the app uses safe public ATS feeds, not fake FINN/LinkedIn claims.

**Files:**

- Modify: `src/App.tsx`
- Test: `src/App.llm-entry.test.ts` or new `tests/app-copy.test.tsx` if existing setup supports it

**Step 1: Replace welcome/source copy**

Change:

```tsx
<span className="source-pill">FINN · LinkedIn · Glassdoor · Indeed</span>
```

To:

```tsx
<span className="source-pill">Greenhouse · Lever · Public ATS feeds</span>
```

And change preview/mock source text where necessary to avoid implying LinkedIn/FINN is scraped.

**Step 2: Label each role result**

In `RoleResultCard`, display:

```tsx
<span>
  {hit.role.companyName || hit.role.companyId} · {hit.role.city} · {hit.role.source}
  {hit.role.isImported ? ' · Real ATS' : ' · Demo'}
</span>
```

**Step 3: Verify manually**

Run:

```bash
npm run dev
```

Open `http://127.0.0.1:5173` and verify the labels clearly show real ATS vs demo.

---

## Task 3: Add a full job-detail panel

**Objective:** Clicking a role should let the user read the real imported job description inside the app.

**Files:**

- Modify: `src/App.tsx`
- Possibly modify: `src/index.css` or relevant CSS file if needed

**Step 1: Create `JobDetailPanel` component**

Add below `RoleResultCard`:

```tsx
function JobDetailPanel({ selectedRole }: { selectedRole: Role }) {
  const description = selectedRole.fullDescription || selectedRole.summary;

  return <div className="hub-card job-detail-panel">
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="eyebrow dark">Job details</p>
        <h3>{selectedRole.title}</h3>
        <span>{selectedRole.companyName || selectedRole.companyId} · {selectedRole.city} · {selectedRole.source}</span>
      </div>
      {selectedRole.isImported && <span className="pill">Real ATS</span>}
    </div>

    <a className="source-link" href={selectedRole.externalUrl} target="_blank" rel="noreferrer">
      Åpne original annonse
    </a>

    <div className="mt-4">
      <strong>Krav og nøkkelord</strong>
      <div className="chip-row mt-2">
        {selectedRole.requiredSkills.slice(0, 10).map((skill) => <span className="pill" key={skill}>{skill}</span>)}
      </div>
    </div>

    <div className="mt-4 job-description">
      <strong>Full jobbdescription</strong>
      <p>{description}</p>
    </div>
  </div>;
}
```

**Step 2: Insert it above optimization panel**

In `JobHub`, render:

```tsx
<JobDetailPanel selectedRole={selectedRole} />
<OptimizationPanel ... />
```

**Step 3: Add CSS**

Add styles for readable long text:

```css
.job-description {
  max-height: 360px;
  overflow: auto;
  white-space: pre-wrap;
  line-height: 1.65;
}

.source-link {
  display: inline-flex;
  margin-top: 0.75rem;
  font-weight: 800;
  color: var(--green-dark);
}
```

**Step 4: Verify**

Search `roblox intern`, click a Roblox job, confirm full text appears and source link opens original ATS job.

---

## Task 4: Extract prompt-building into a pure tested module

**Objective:** Button actions should generate reliable structured prompts for the local LLM.

**Files:**

- Create: `src/lib/llmPrompts.ts`
- Create: `tests/llmPrompts.test.ts`

**Step 1: Write tests**

```ts
import { describe, expect, it } from 'vitest';
import { buildJobActionPrompt } from '../src/lib/llmPrompts';
import type { Role, StudentProfile } from '../src/types';

describe('buildJobActionPrompt', () => {
  it('includes CV text, selected job details and requested action', () => {
    const prompt = buildJobActionPrompt({
      action: 'cover-letter',
      cvText: 'Python, SQL, product internship project',
      profile: {
        id: 'p1', name: 'Maja', email: 'm@example.com', education: 'BSc', school: 'BI', graduationYear: 2026,
        cvName: 'cv.pdf', portfolio: '', skills: ['Python'], desiredRoles: ['Product'], desiredLocations: ['Oslo'],
        desiredIndustries: ['Tech'], preferredTypes: ['Internship'], workModels: ['Hybrid'], languages: ['Norwegian', 'English'],
        experience: [], salaryExpectation: 0,
      },
      role: {
        id: 'r1', title: 'Product Intern', companyId: 'roblox', companyName: 'Roblox', city: 'Oslo', country: 'Norway',
        type: 'Internship', workModel: 'Hybrid', duration: 'Varies', deadline: 'Rolling', source: 'Greenhouse',
        industry: 'Tech', summary: 'Short summary', fullDescription: 'Full job description with user research',
        requirements: ['User research'], requiredSkills: ['User research'], niceToHave: [], languages: ['English'],
        experienceLevel: 'No experience', externalUrl: 'https://example.com', isImported: true, sourceKind: 'greenhouse',
      },
    });

    expect(prompt).toContain('Lag et søknadsutkast');
    expect(prompt).toContain('Full job description with user research');
    expect(prompt).toContain('Python, SQL');
    expect(prompt).toContain('Roblox');
  });
});
```

**Step 2: Implement module**

```ts
import type { Role, StudentProfile } from '../types';

export type JobAction = 'explain-fit' | 'cv-optimization' | 'cover-letter' | 'interview-training';

const actionInstruction: Record<JobAction, string> = {
  'explain-fit': 'Forklar om denne jobben passer kandidaten, med styrker, mangler og neste steg.',
  'cv-optimization': 'Optimaliser CV-en mot denne jobben. Gi konkrete før/etter-punkter og nøkkelord som bør inn.',
  'cover-letter': 'Lag et søknadsutkast på norsk som er spesifikt for jobben. Ikke finn opp erfaring.',
  'interview-training': 'Lag intervjutrening for denne jobben: sannsynlige spørsmål og sterke STAR-svar kandidaten kan øve på.',
};

export function buildJobActionPrompt(options: {
  action: JobAction;
  role: Role;
  profile: StudentProfile;
  cvText: string;
}) {
  const { action, role, profile, cvText } = options;

  return [
    actionInstruction[action],
    '',
    'Bruk kun konteksten under. Ikke lat som du har internett.',
    '',
    `Kandidat: ${profile.name}`,
    `Utdanning: ${profile.education} ved ${profile.school}`,
    `Kandidatens ønskede roller: ${profile.desiredRoles.join(', ')}`,
    '',
    `Valgt jobb: ${role.title}`,
    `Selskap: ${role.companyName || role.companyId}`,
    `Lokasjon: ${role.city}, ${role.country}`,
    `Kilde: ${role.source}`,
    `Original annonse: ${role.externalUrl}`,
    `Krav/nøkkelord: ${role.requiredSkills.join(', ')}`,
    '',
    'Full jobbannonse:',
    role.fullDescription || role.summary,
    '',
    'CV/profiltekst:',
    cvText || 'Ingen CV-tekst lastet inn.',
    '',
    'Svar på norsk, konkret og praktisk. Skill tydelig mellom det som finnes i CV-en og det som mangler.',
  ].join('\n');
}
```

**Step 3: Run tests**

```bash
npm test -- tests/llmPrompts.test.ts
```

Expected: PASS.

---

## Task 5: Let right-side buttons send tasks into the left LLM chat

**Objective:** Make the selected job actions actually drive the language model.

**Files:**

- Modify: `src/App.tsx`
- Modify: `src/lib/localLlm.ts`
- Use: `src/lib/llmPrompts.ts`

**Step 1: Add action callback prop to `JobHub`**

```ts
onJobAction: (action: JobAction, role: Role) => void;
```

Pass through to `OptimizationPanel` or new `JobActionsPanel`.

**Step 2: Create `JobActionsPanel`**

```tsx
function JobActionsPanel({ selectedRole, onJobAction }: { selectedRole: Role; onJobAction: (action: JobAction, role: Role) => void }) {
  return <div className="hub-card">
    <div className="hub-card-title"><WandSparkles size={18}/><strong>Send til coach</strong></div>
    <div className="quick-actions stacked">
      <button onClick={() => onJobAction('explain-fit', selectedRole)}>Spør coachen om denne jobben</button>
      <button onClick={() => onJobAction('cv-optimization', selectedRole)}>Optimaliser CV mot denne jobben</button>
      <button onClick={() => onJobAction('cover-letter', selectedRole)}>Lag søknadsutkast</button>
      <button onClick={() => onJobAction('interview-training', selectedRole)}>Lag intervjutrening</button>
    </div>
  </div>;
}
```

**Step 3: Implement shared `askCoach` function**

Right now `send()` has all LLM logic inline. Extract it:

```ts
const askCoach = async (text: string, roleForContext = selectedRole) => {
  if (!text || isThinking) return;
  const userMessage: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text };
  const nextMessages = [...messages, userMessage];
  setMessages(nextMessages);
  setInput('');
  setIsThinking(true);

  try {
    const reply = await createLocalLlmChatReply({
      userText: text,
      history: nextMessages,
      profile,
      selectedRole: roleForContext,
      cvText,
    });
    setMessages((current) => [...current, { id: `a-${Date.now()}`, role: 'assistant', text: reply }]);
  } catch (error) {
    const fallback = createChatReply(text, profile, roleForContext);
    const detail = error instanceof Error ? error.message : 'ukjent feil';
    setMessages((current) => [...current, {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: `${fallback}\n\nPS: Lokal språkmodell svarte ikke (${detail}). Start modellen med “npm run llm”.`,
    }]);
  } finally {
    setIsThinking(false);
  }
};
```

**Step 4: Make send use `askCoach`**

When chat text is job-search-like:

```ts
const hits = searchRoleAds(text, availableRoles, profile);
const nextSelectedRole = hits[0]?.role || selectedRole;
setSearchResults(hits);
if (hits[0]) setSelectedRole(nextSelectedRole);
await askCoach(text, nextSelectedRole);
```

This fixes stale selected-role context.

**Step 5: Implement `handleJobAction`**

```ts
const handleJobAction = async (action: JobAction, role: Role) => {
  setSelectedRole(role);
  const prompt = buildJobActionPrompt({ action, role, profile, cvText });
  await askCoach(prompt, role);
};
```

**Step 6: Verify**

- Start LLM: `npm run llm`
- Start app: `npm run dev`
- Select a real ATS job.
- Click `Lag søknadsutkast`.
- Confirm left chat shows user prompt/action and then local LLM response.

---

## Task 6: Improve CV ingestion honestly for MVP

**Objective:** Make CV input functional without pretending PDF/DOC parsing works perfectly in browser.

**Files:**

- Modify: `src/App.tsx`
- Optional create: `src/lib/cvText.ts`
- Test: `tests/cvText.test.ts`

**Recommended MVP scope:**

- Support `.txt` and `.md` fully in browser.
- For `.pdf`, `.doc`, `.docx`, show honest message:
  - “Denne MVP-en kan ikke lese PDF/DOC direkte i nettleseren ennå. Lim inn CV-tekst, eller last opp .txt/.md.”
- Add a textarea/action for `Lim inn CV-tekst`.

**Step 1: Add helper**

```ts
export function canReadCvInBrowser(fileName: string) {
  return /\.(txt|md)$/i.test(fileName);
}
```

**Step 2: Update `handleFile`**

If unreadable type:

```ts
setMessages((current) => [...current, {
  id: `cv-${Date.now()}`,
  role: 'assistant',
  text: `CV valgt: ${file.name}. Denne MVP-en kan lese .txt/.md direkte. For PDF/DOC: lim inn CV-tekst i chatten, så bruker jeg den mot jobbene.`,
}]);
return;
```

**Step 3: Add a quick action**

Add button: `Lim inn CV-tekst` that puts a prompt in chat input:

```ts
'Lim inn CV-tekst her: erfaring, prosjekter, skills og utdanning…'
```

**Future phase, not now:** Add real PDF parsing via backend/local script using `pymupdf` or browser `pdfjs-dist`. Do not add heavy dependencies until MVP workflow is working.

---

## Task 7: Expand real source diversity safely

**Objective:** Make the job list feel real by adding more legally safe sources without risky scraping.

**Files:**

- Modify: `src/data/jobSources.json`
- Modify if needed: `scripts/importJobs.mjs`

**Step 1: Add more Greenhouse/Lever companies**

Choose companies with public ATS APIs and relevant student/graduate roles. Examples to test manually:

- Greenhouse boards:
  - `roblox`
  - `datadog`
  - `duolingo`
  - `ramp`
  - `notion`
  - `figma`
- Lever boards:
  - `spotify`
  - `vercel`
  - `linear`

Important: test each endpoint before enabling. If it returns 404 or no useful early-career roles, leave disabled with a note.

**Step 2: Command to test endpoint**

```bash
node -e "fetch('https://boards-api.greenhouse.io/v1/boards/roblox/jobs?content=true').then(r=>console.log(r.status))"
```

**Step 3: Keep import capped**

Keep `.slice(0, 30)` per source until UI performance is known.

**Step 4: Add source summary in UI**

Show counts by source/company:

```tsx
Real ATS jobs: 26 · Greenhouse: 26 · Lever: 0 active early-career
```

This will make it obvious real sources are connected.

---

## Task 8: Add tests for prompt-action workflow

**Objective:** Prevent regressions where right-side buttons stop feeding the LLM context.

**Files:**

- Create or modify: `tests/llmPrompts.test.ts`
- Optional: add component test if current setup supports React Testing Library later

**Tests:**

1. `buildJobActionPrompt` includes full job description.
2. `buildJobActionPrompt` includes CV text.
3. `buildJobActionPrompt` includes source URL.
4. `buildJobActionPrompt` changes instruction by action type.
5. No prompt says “I searched the internet”.

---

## Task 9: Final verification workflow

Run from `/Users/martinjostad/internnet-mvp`:

```bash
npm run import:jobs
npm test
npm run build
```

Expected:

- Import reports number of jobs written.
- All tests pass.
- Build completes.

Manual verification:

```bash
npm run llm
```

In another terminal:

```bash
npm run dev
```

Open:

```text
http://127.0.0.1:5173
```

Manual checklist:

- Start workspace.
- Confirm source copy says Greenhouse/Lever/Public ATS, not FINN/LinkedIn scraping.
- Search `roblox intern` or another imported company/query.
- Click a real ATS role.
- Confirm full job description is visible.
- Confirm original source link exists.
- Click `Optimaliser CV mot denne jobben`.
- Confirm left chat sends a detailed prompt and local LLM answers.
- Click `Lag søknadsutkast`.
- Confirm answer references the selected job and CV context.

---

## Implementation Order Summary

1. Preserve full job data in `Role`.
2. Make real-vs-demo source labels visible.
3. Add full job detail panel.
4. Build tested prompt generator.
5. Wire job action buttons to local LLM chat.
6. Fix stale selected-role bug in chat search flow.
7. Make CV ingestion honest and usable for `.txt/.md` + pasted text.
8. Add more safe public ATS sources.
9. Run import/tests/build/manual verification.

---

## Definition of Done

The feature is done when a user can say:

> “I uploaded/pasted my CV, found a real imported public ATS job, opened the full description, clicked a button, and got the local LLM to optimize my CV or draft a tailored application based on that exact job.”

And the developer can prove it with:

```bash
npm run import:jobs && npm test && npm run build
```
