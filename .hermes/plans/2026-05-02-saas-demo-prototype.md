# Intern’net SaaS demo prototype plan — 2026-05-02

## Goal
Make today’s prototype usable as the visual/product basis for a SaaS product demo video that can be sent with outreach to campus partners and employers.

## Demo narrative
1. Student opens Intern’net and starts a guided career/application sprint.
2. Chat collects profile/CV intent and finds relevant early-career roles.
3. Right-side hub shows concrete job matches and actions: match/gap, CV optimization, cover letter, interview training.
4. The same activity becomes a privacy-safe pilot/campaign proof layer for campus/employer: anonymized usage, apply intent, skill gaps, and prepared candidates.

## Scope for today
- Keep the prototype local and demo-friendly; no auth/database/backend expansion today.
- Add visible SaaS/pilot positioning in the welcome and workspace UI.
- Add a “pilot proof” panel with anonymized metrics and stakeholder value, generated from current visible state.
- Add demo-ready copy for campus and employer outreach without mentioning internal tooling/Codex/Hermes/ATS architecture.
- Verify build/lint/tests and browser UX.

## Files expected to change
- `src/App.tsx`
- `src/styles.css`
- possibly tests if required by UI text/structure changes

## Acceptance criteria
- A video viewer understands in under 15 seconds what Intern’net does.
- After a student search, the right hub shows both candidate value and SaaS pilot value.
- Copy is suitable for campus/employer outreach.
- No claims that Intern’net screens/ranks candidates for employers.
- Build, lint, tests pass or failures are documented.
- Browser check confirms no obvious layout/console issues.
