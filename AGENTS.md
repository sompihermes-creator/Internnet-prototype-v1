# AGENTS.md — Intern’net MVP

## Project

Intern’net MVP is a local TypeScript/Vite app.

- App path: `/Users/martinjostad/Desktop/Internnet/app/internnet-mvp`
- Dev server: `npm run dev`
- Local URL: `http://127.0.0.1:5173`
- Local LLM server: `npm run llm`
- LLM endpoint: `http://127.0.0.1:8080/v1/chat/completions`
- Local LLM integration: `src/lib/localLlm.ts`

## Required Agent Workflow

For non-trivial changes:

1. Inspect before editing: `package.json`, relevant `src/` files, and current git status.
2. Write a plan under `.hermes/plans/` before multi-file implementation.
3. Use Codex-only subagents for task implementation and independent reviews.
4. Do not introduce extra model providers or API keys unless Martin explicitly asks.
5. Run available verification commands from `package.json`.
6. For UI changes, run the app and verify in browser when possible.
7. For LLM changes, verify both server-available and server-unavailable behavior.
8. Do not commit/push unless explicitly requested.

## Quality Gates

Before saying done:

- Build/typecheck must pass if available.
- Browser console should have no new errors for changed flows.
- No secrets/API keys added.
- No unrelated file churn.
- Final answer must include changed files and verification commands.
