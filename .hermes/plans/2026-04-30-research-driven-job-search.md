# Research-driven job search prototype

## User request
Endre Intern’net slik at jobb-huben ikke starter med en ferdig liste som senere bare rangeres. Flyten skal starte med relevante avklaringsspørsmål, la språkmodellen lage en research-plan, hente relevante funn fra trygge kilder, og koble funnene til høyre panel. Resten av CV/søknad/valgt-jobb flyten beholdes.

## Scope
1. Opening/chat UX
   - Første assistentmelding skal være en kort spørsmålsrekke: utdanning, år i utdanning, alder/karrierenivå, ønsket by/land, rolle/fagområde, språk/arbeidsmodell, CV/skills.
   - Quick actions skal speile dette.
   - Høyre panel skal vise “AI research” status, ikke late som listen allerede er fasit.

2. Research pipeline
   - Frontend kaller nytt research-endepunkt via Vite proxy/bridge.
   - Bridge ber Hermes Codex lage en strukturert research-plan fra kandidatprofilen.
   - Bridge søker deretter kun trygge, strukturerte offentlige ATS-feeds fra allowlist (Greenhouse/Lever-kilder i `jobSources.json`). Ingen LinkedIn/FINN scraping.
   - Bridge normaliserer/ranker resultater, ber Codex oppsummere anbefalingene, og returnerer funn + research-plan + begrunnelse.

3. UI integration
   - Chat job-search intent trigget av svar på spørsmål starter research.
   - Høyre side oppdateres med research-funnene, kilder/URL-er og valgt beste match.
   - Jobbdetalj, CV-optimalisering, søknadsbrev og intervjutrening bruker valgt research-funn som før.
   - Behold fallback til eksisterende importerte/demo-data hvis live research feiler.

4. Verification
   - Lint, tests, build.
   - Browser test med HR/Oslo prompt.
   - Sjekk at høyre panel viser research-status og konkrete lenker.

## Safety
- Ingen nye API-nøkler.
- Ingen scraping av LinkedIn/FINN/Indeed.
- Ingen secrets i kode/logg.
- Dette er lokal MVP/prototype, ikke production backend.
