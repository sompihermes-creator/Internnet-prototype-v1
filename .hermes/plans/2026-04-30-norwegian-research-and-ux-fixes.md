# Norwegian research + UX fixes

## User problems

1. Research currently checks a narrow set of international ATS boards (e.g. Roblox/Datadog) and therefore misses Oslo/Norway opportunities that a normal ChatGPT-style web search would surface.
2. Long chat messages make the whole page taller, pushing the right job hub out of view.
3. The initial right side shows irrelevant baked-in jobs before the user has asked anything.
4. Clicking a job keeps the full result list above the selected job description, forcing the user to scroll past irrelevant content.
5. Future verification should dogfood for user experience issues, not just technical green tests.

## Implementation approach

### A. Research

- Keep no-scraping rule for LinkedIn/FINN and no new API keys.
- Add a discovery layer that lets Codex suggest targeted public search URLs and Norwegian company/source targets for the query.
- Add curated Norwegian/Oslo source discovery metadata and public search links, not hidden scraping.
- Use safe structured APIs where available (Greenhouse/Lever allowlist), and supplement with direct public search links that users can click for Norwegian job searches.
- When exact ATS results are weak, show honest "no exact match yet" plus targeted Norwegian search links, instead of international irrelevant roles as primary.

### B. Layout/UX

- Make app workspace height fit viewport.
- Left chat pane should have its own scrollable transcript area.
- Right side should not be pushed down by long chat; both columns should remain visible.
- Initial right side should be an empty helpful state or hidden until first user prompt; no irrelevant preloaded jobs.
- Job click should switch right panel from list mode to detail mode, with a clear Back button.
- Detail mode should show selected job immediately, not below the full list.

### C. Verification

- Run lint, tests and build.
- Start/refresh `npm run dev:codex`.
- Browser dogfood:
  - initial state has no irrelevant job list
  - long chat scrolls inside left pane
  - first prompt triggers right-side research/results
  - right side remains visible
  - selecting a job opens detail mode with Back to results
  - console has no JS errors

## Files likely touched

- `src/App.tsx`
- `src/styles.css`
- `src/lib/jobResearch.ts`
- `scripts/codexBridge.mjs`
- tests if assertions need updating
