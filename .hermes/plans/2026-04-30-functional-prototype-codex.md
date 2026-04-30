# Functional Intern’net Prototype + Codex Bridge Implementation Plan

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task.

**Goal:** Make the prototype actually demonstrate Intern’net’s value proposition: chat controls the job hub, real public ATS internships appear, CV text influences recommendations, and the app can generate grounded CV/cover-letter outputs against a selected job.

**Architecture:** Keep the existing React/Vite look. Add a tiny localhost-only Node bridge that forwards app-specific chat prompts to the already-running Hermes API server, so Hermes uses existing Codex OAuth internally and no Codex token/API key is exposed to the browser. Improve deterministic fallbacks so the prototype remains useful if the bridge/gateway is unavailable.

**Tech Stack:** React, Vite, TypeScript, Vitest, Node http bridge, Hermes API server at `http://127.0.0.1:8642/v1`, public Greenhouse/Lever ATS feeds.

---

### Task 1: Add localhost Codex bridge and Vite proxy

**Objective:** Replace the Qwen-only browser fetch path with an app-specific `/api/codex-chat` endpoint that forwards to Hermes API server using existing Codex OAuth.

**Files:**
- Create: `scripts/codexBridge.mjs`
- Create: `scripts/devWithCodex.mjs`
- Modify: `vite.config.ts`
- Modify: `package.json`
- Modify: `src/lib/localLlm.ts`

**Implementation notes:**
- The browser must not see Codex OAuth tokens.
- Bridge binds only to `127.0.0.1`, default port `8787`.
- Vite dev proxy maps `/api` to `http://127.0.0.1:8787`.
- Bridge accepts only `POST /api/codex-chat`.
- Bridge validates small JSON body `{ messages, maxTokens }`, constructs OpenAI-compatible request, calls `http://127.0.0.1:8642/v1/chat/completions` with `model: gpt-5.5`, returns `{ text, provider: 'hermes-codex' }`.
- Keep `npm run llm` for legacy Qwen, but add `npm run codex-bridge` and `npm run dev:codex`.

**Verification:**
- `npm run build`
- `npm test`
- If gateway is running, `node scripts/codexBridge.mjs` then curl POST should return either Codex text or a clear upstream error.

### Task 2: Make chat update profile/search state visibly

**Objective:** Make the left chat actually control right-side results for messages like “jeg har bachelor i HR og ser etter internships”.

**Files:**
- Create/modify: `src/lib/profileFromText.ts`
- Modify: `src/lib/chatOrchestrator.ts`
- Modify: `src/App.tsx`
- Add/update tests: `tests/chatOrchestrator.test.ts`, `tests/profileFromText.test.ts`

**Implementation notes:**
- Derive profile signals from chat/CV text: education, skills, target roles, desired locations, industries.
- Store `workingProfile` in React state instead of always using static `defaultProfile`.
- On job search chat, merge text-derived profile into `workingProfile`, search with merged profile, update `query`, `searchResults`, `selectedRole`, and show a status line in the job hub explaining the last chat search.
- HR/business profile should prefer People/HR/business/operations internships if available, otherwise closest real ATS internships.

**Verification:**
- Test that HR internship text changes derived profile and search prompt.
- Browser test: type HR bachelor internship query; right pane updates, selected job changes, assistant names concrete job results.

### Task 3: Improve real job import viability

**Objective:** Increase real job coverage while avoiding risky scraping and false positives.

**Files:**
- Modify: `src/data/jobSources.json`
- Modify: `scripts/importJobs.mjs`
- Modify: `src/lib/jobImport/types.ts` if needed
- Update tests: `tests/jobImport.test.ts`

**Implementation notes:**
- Disable Duolingo/Spotify for now if they produce zero early-career hits.
- Add tested public ATS sources: Cloudflare, Airbnb, Okta, Palantir, Mistral AI.
- Strengthen filtering: negative terms for senior/manager/director/recruiter and 2+ years; strong title signals for intern/graduate/new grad/trainee/working student.
- Fix skill extraction so Excel is not detected inside “excellent”.
- Explicit parser dispatch only supports greenhouse/lever/manual; skip unsupported safe kinds until parser exists.

**Verification:**
- `npm run import:jobs`
- Inspect counts and sample titles.
- `npm test`

### Task 4: Make CV upload/profiling honest and useful

**Objective:** CV upload should update analysis and matching; unsupported PDFs/DOCX should provide a clear paste fallback instead of pretending.

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/lib/coach.ts`
- Modify: `src/lib/cvText.ts` if needed
- Add/update tests: `tests/coach.test.ts`, `tests/profileFromText.test.ts`

**Implementation notes:**
- Remove demo CV initial text or label it explicitly as sample.
- For `.txt/.md`, read text and merge derived profile into `workingProfile`.
- For PDF/DOC/DOCX, keep accept list but explain paste fallback clearly.
- Right-side CV panel should show detected education/skills/gaps and that matching now uses the uploaded/pasted CV.

**Verification:**
- Upload/paste CV text and see skills/profile/search change.
- Tests for profile extraction from CV-like text.

### Task 5: Make cover-letter/CV outputs work even without model

**Objective:** Job action buttons should produce valuable grounded output even if Codex bridge is down.

**Files:**
- Modify: `src/lib/coach.ts`
- Modify: `src/lib/llmPrompts.ts`
- Modify: `src/App.tsx`
- Add/update tests: `tests/coach.test.ts`, `tests/llmPrompts.test.ts`

**Implementation notes:**
- Add deterministic `createCoverLetterDraft(profile, role, cvText)` and `createCvReviewDraft(...)` fallbacks.
- For cover-letter action, increase model max tokens to a useful length via client option.
- Add a right-side generated document panel with copy button/state if feasible without changing the look too much.

**Verification:**
- Click “Lag søknadsutkast” for selected real job; chat or panel contains a concrete letter referencing company/title/requirements.
- Build/test pass.

### Task 6: Final integration and browser verification

**Objective:** Prove the value proposition end-to-end.

**Files:**
- All touched files.

**Verification:**
- `npm run import:jobs`
- `npm test`
- `npm run build`
- Start gateway if needed.
- Start `npm run dev:codex` or separate `npm run codex-bridge` + `npm run dev`.
- Browser flow:
  1. Start workspace.
  2. Type: “Jeg har bachelor i HR og ser etter internships innen people/operations i Oslo eller remote.”
  3. Confirm right job hub changes to concrete real jobs where possible.
  4. Paste/upload CV text.
  5. Select job.
  6. Generate cover letter/CV optimization.
  7. Check console errors.
