# Intern’net MVP

Interactive prototype for Intern’net: internships, traineeships and graduate roles without the noise.

## Concept

Intern’net is a curated early-career marketplace for students, graduates and young candidates. It aggregates opportunities from sources such as FINN, LinkedIn, Glassdoor, Indeed, university partners and company sites, then removes irrelevant noise by scoring roles against the candidate profile.

This MVP uses realistic mock-data only. It does not scrape LinkedIn, FINN, Glassdoor, Indeed or similar services. The data layer is intentionally isolated so real API integrations can replace mock-data later.

## Built user journeys

- Landing / welcome
- Profile onboarding with simulated CV upload
- AI-style match feed
- Browse/search/filter/sort roles
- Role detail with match explanation, met requirements and missing skills
- Save/apply actions
- Profile editing and profile strength
- Application tracker with status movement
- Simulated recruiter inbox

## Tech stack

- React 19
- TypeScript
- Vite
- Tailwind CSS v4
- Framer Motion
- Lucide icons
- Vitest for matching-engine tests
- Local TypeScript mock database

## Run locally

```bash
cd /Users/martinjostad/internnet-mvp
npm install
npm run dev
```

Open the URL Vite prints, normally:

```text
http://127.0.0.1:5173
```

## Quality checks

```bash
npm run lint
npm test
npm run build
```

All three commands passed during delivery.

## Important files

- `src/App.tsx` — complete interactive prototype UI and state flow
- `src/data/mockData.ts` — mock students, companies, roles, messages and applications
- `src/lib/matching.ts` — deterministic AI-match simulation and filters
- `src/types/index.ts` — product/domain types
- `src/styles.css` — visual system and responsive styles
- `tests/matching.test.ts` — tests for scoring, filtering and tracker movement

## Future API integration points

Replace or augment `src/data/mockData.ts` with adapters for:

- job-source APIs / partner feeds
- university career-center feeds
- employer ATS integrations
- candidate profile/CV parsing
- recruiter messaging

Keep `src/lib/matching.ts` as the first abstraction layer for match scoring, then later replace it with an ML/ranking service.
