# Intern’net business plan: fra idé til scaleup

Dato: 2026-04-30

## 1. Kort konklusjon

Intern’net bør ikke starte som “enda en jobbportal”. Den sterkeste kommersielle posisjonen er:

> Intern’net er et privacy-first career operating system for studenter og nyutdannede: ekte early-career jobber fra trygge ATS-kilder, match/gap-analyse og konkret CV/søknad/intervjutrening mot hver annonse.

Den mest realistiske inntektsstrategien er en trapp:

1. **B2C/freemium kandidatprodukt** for rask validering.
2. **B2B2C campus-/universitetspiloter** for distribusjon og betalingsvilje.
3. **Employer branding og graduate campaigns** når kandidatvolumet er bevist.
4. **Qualified applicants/shortlist** når tillit, compliance og datakvalitet er sterk.
5. **Enterprise SaaS / early-career talent layer** når Intern’net har blitt en kanal arbeidsgivere faktisk trenger.

Ren studentbetaling alene er neppe stort nok eller stabilt nok, men er bra for tidlig validering. Arbeidsgivere og universiteter er mer realistiske betalere over tid.

---

## 2. Hva prototypen faktisk viser i dag

Basert på inspeksjon av prosjektet i `/Users/martinjostad/Desktop/Internnet/app/internnet-mvp`:

### Produktkapabilitet

- Landing med tydelig løfte: “Chat your way into the right role.”
- Early-career fokus: internships, traineeships og graduate roles.
- Trygg kildeposisjon: Greenhouse, Lever og public ATS feeds — ikke risikabel scraping.
- Chatbasert workspace som styrer jobbhub.
- Jobbhub med relevante jobber, matchscore og full annonsetekst.
- CV intelligence: enkel analyse av CV-tekst, skills og gaps.
- Jobbspesifikke handlinger:
  - Forklar om jobben passer.
  - Optimaliser CV.
  - Lag søknadsutkast.
  - Lag intervjutrening.
- Lokal LLM-integrasjon via `npm run llm` og `llama.cpp`.
- Importert lokal jobbdatabase fra offentlige ATS-feeds.
- Teststatus ved inspeksjon:
  - `npm test` passerte: 7 testfiler / 22 tester.
  - `npm run build` passerte.

### Produktmodenhet

Dette er en solid interaktiv MVP-demo, men ikke produksjonsklar markedsplass.

Mangler før kommersiell pilot:

- Auth og reelle brukerprofiler.
- Database/persistens.
- Produksjonsklar jobbimport med deduplisering og oppdateringer.
- PDF/DOCX-CV-parsing.
- Søknadstracker i faktisk UI.
- Betaling/pricing wall.
- Admin-/campusdashboard.
- Employer portal.
- Samtykke, personvernflyt og databehandleropplegg.

---

## 3. Marked og konkurranse

### Konkurrentkategorier

1. **Store jobbplattformer**
   - LinkedIn, Indeed, Glassdoor, FINN, NAV Arbeidsplassen.
   - Sterke på volum, svake på personlig early-career coaching og CV/søknadsworkflow.

2. **Student-/graduate-plattformer**
   - Graduateland, JobTeaser, Handshake, Highered, KarriereStart, StudentTorget.
   - Direkte relevante, men ofte mindre AI-native og mindre koblet til rolle-spesifikk søknadsproduksjon.

3. **Startup-/tech-jobbplattformer**
   - The Hub, Welcome to the Jungle, Wellfound/Otta-lignende.
   - Gode nisjer, men ikke nødvendigvis internship/graduate + nordisk CV-coach.

4. **AI-CV og jobbsøkerverktøy**
   - Teal, Rezi, Kickresume, Huntr, Resume.io, Enhancv.
   - Sterke på CV/søknad, men ofte svakere på kuraterte lokale jobber og ATS-feed-kobling.

5. **Intervju- og karrierecoaching**
   - Big Interview, VMock, Yoodli.
   - Relevant for B2B2C/universitet, men ofte separert fra faktisk jobbmatching.

### Mulig differensiering

Intern’net kan differensiere seg på kombinasjonen:

- Nordisk/Europeisk early-career-spesialisering.
- Trygge, strukturerte ATS-feeds i stedet for risikabel scraping.
- Chat-first opplevelse.
- Jobbannonse → CV-gap → søknad → intervju i én flyt.
- Privacy-first/lokal LLM-vinkel for sensitiv CV-data.
- Forklarbar matchscore og kandidatkontroll.

---

## 4. Verdiforslag per kundegruppe

### A. Kandidater/studenter

**Problem:** Det er vanskelig å finne relevante internships/graduate-roller, forstå hva man mangler, og skrive gode søknader uten erfaring.

**Løfte:** Last opp/lim inn CV, si hva du vil, få relevante roller, se gaps og få konkret CV/søknad/intervjutrening mot hver annonse.

**Betalingsvilje:** Lav til moderat. Best med freemium, studentpris og tidsbegrenset jobbsøkerpakke.

### B. Universiteter/karrieresentre/linjeforeninger

**Problem:** Karrieresentre har for lite kapasitet til individuell CV- og søknadsveiledning, særlig i søknadssesonger.

**Løfte:** Skalerbar AI-karrierecoach som gir studentene 24/7 hjelp, med anonymisert innsikt i skill gaps og jobbinteresse.

**Betalingsvilje:** Bedre enn B2C, men salgssyklus tregere.

### C. Arbeidsgivere

**Problem:** Early-career rekruttering er dyr, sesongbasert og vanskelig å målrette. Mange søkere er lite forberedt.

**Løfte:** Bedre tilgang til relevante, forberedte kandidater; employer branding mot riktig studentsegment; innsikt i kandidatinteresse.

**Betalingsvilje:** Høyest på sikt, men krever kandidatvolum først.

---

## 5. Inntektsstrømmer og realisme

### 5.1 Kandidatabonnement / freemium

**Mulig pakking:**

- Gratis:
  - Jobbsøk i ATS-feeds.
  - Enkel matchscore.
  - 1 CV-analyse.
  - Begrenset antall AI-handlinger.

- Student Plus:
  - Pris: 79–149 NOK/mnd.
  - Flere CV/søknadsanalyser.
  - Jobbtracker og fristpåminnelser.
  - Flere lagrede jobber.

- Pro Jobbsøker:
  - Pris: 199–399 NOK/mnd.
  - Ubegrenset rollebasert CV-optimalisering.
  - Søknadsutkast.
  - Intervjutrening.
  - Versjonering av CV/søknader.

- 90-dagers jobbsøkerpakke:
  - Pris: 499–799 NOK.
  - Kan være mer realistisk enn abonnement fordi jobbsøk er tidsavgrenset.

**Realisme:**

- Høyest gjennomførbarhet tidlig.
- Lav betalingsvilje og høy churn.
- Bør brukes til å validere behov, ikke være eneste langsiktige modell.

### 5.2 Campus-/universitetspiloter

**Produkt:**

- “Internship Application Sprint” på 8–12 uker.
- Studentlisenser.
- Workshop.
- AI-CV/søknad/intervju.
- Anonymisert rapport til karrieresenter.

**Pris:**

- Pilot: 25 000–75 000 NOK.
- Lite fakultet/linjeforening: 25 000–100 000 NOK/år.
- Universitet/fakultetsavtale: 100 000–500 000 NOK/år.
- Per student: 50–300 NOK/student/år.

**Realisme:**

- Svært relevant, spesielt i Norge/Norden der studenter ofte forventer gratis tjenester.
- Tregere salg, men bedre distribusjon og troverdighet.
- Start med linjeforeninger/fakultet før full universitetssalg.

### 5.3 Employer branding og graduate campaigns

**Produkt:**

- Employer profile.
- Featured internships/graduate roles.
- Målrettet kampanje mot relevante kandidater.
- Webinar/event.
- Talent pool opt-ins.
- Analytics.

**Pris:**

- Employer profile: 10 000–75 000 NOK/år tidlig.
- Campaign package: 50 000–150 000 NOK tidlig.
- Moden pakke: 150 000–300 000 NOK per sesong.
- Sponsored webinar/event: 15 000–100 000 NOK.

**Realisme:**

- En av de beste inntektsstrømmene når kandidatvolumet finnes.
- Lavere compliance-risiko enn AI-screening.
- Krever dokumentert relevant reach og søknadsrate.

### 5.4 Betalte stillingsannonser/promoted jobs

**Pris:**

- Enkel annonse: 1 000–5 000 NOK.
- Internship/graduate pakke: 5 000–25 000 NOK.
- Promoted job: 1 000–10 000 NOK.
- CPC: 2–20 NOK per klikk.

**Realisme:**

- Ikke god hovedmodell tidlig.
- Stillinger finnes allerede gratis i ATS-er.
- Bør være add-on til kampanjer, ikke hovedprodukt.

### 5.5 Qualified applicants / shortlist

**Pris:**

- Qualified applicant: 250–2 000 NOK.
- Shortlist: 10 000–75 000 NOK.
- Internship success fee: 5 000–30 000 NOK.
- Graduate hire: 20 000–100 000 NOK eller 5–15 % av årslønn.

**Realisme:**

- Økonomisk attraktivt, men risikabelt tidlig.
- Krever tillit, kvalitet, samtykke og compliance.
- Kan fort bli rekrutteringsbyrå i stedet for software.
- Bør testes manuelt med få arbeidsgivere før produktifisering.

### 5.6 Enterprise SaaS / early-career talent layer

**Produkt:**

- Campaign management.
- Talent CRM.
- University relations.
- Candidate nurturing.
- Analytics.
- ATS integration.
- Early-career candidate experience layer.

**Pris:**

- SMB/startup: 10 000–50 000 NOK/år.
- Mid-market: 50 000–250 000 NOK/år.
- Enterprise: 250 000–1 000 000+ NOK/år.

**Realisme:**

- Størst på sikt, men ikke riktig MVP.
- Krever robust sikkerhet, integrasjoner, support og tydelig ROI.

### 5.7 Data og anonymisert innsikt

**Produkt:**

- Skill-gap rapporter.
- Studentinteresse per bransje/geografi.
- Employer benchmarks.
- Graduate market insights.

**Pris:**

- Rapport: 10 000–100 000 NOK.
- Insight-abonnement: 50 000–300 000 NOK/år.

**Realisme:**

- Bra senere som B2B add-on.
- Må være anonymisert, aggregert og samtykkebasert.

---

## 6. Anbefalt roadmap

### Fase 0: Nå til 2 uker — kommersiell hypotesetest

**Mål:** Finne hvem som faktisk bryr seg nok til å bruke/betale.

**Tiltak:**

1. Lag én skarp landing med tre CTA-er:
   - “Prøv gratis som student.”
   - “Pilot for karrieresenter.”
   - “Promoter graduate-program.”
2. Lag 15-min demo-script basert på prototypen.
3. Intervju 20–30 studenter:
   - Hvor finner de internships?
   - Hvor mye tid bruker de?
   - Hva ville de betalt for?
   - Ville de laste opp CV til AI?
4. Intervju 5–10 karrieresentre/linjeforeninger.
5. Intervju 5 arbeidsgivere med internships/graduateprogram.
6. Test betalingsvilje:
   - 99 NOK/mnd.
   - 249 NOK/mnd.
   - 599 NOK for 90 dager.
   - 25 000–75 000 NOK campuspilot.

**Suksesskriterier:**

- 50+ waitlist signups.
- 10+ studenter villige til å betale eller prøve aktivt.
- 2+ varme campuspilot-dialoger.
- 1+ arbeidsgiver som vil diskutere kampanje.

### Fase 1: 0–3 måneder — kandidat-MVP

**Bygg:**

- Auth/profil.
- CV PDF/DOCX parsing.
- Persistens for lagrede jobber og søknader.
- Jobbtracker.
- Import pipeline fra ATS-kilder.
- Betaling eller pre-order.
- GDPR-basics: samtykke, sletting, eksport.

**Monetisering:**

- Freemium.
- Plus: 99 NOK/mnd.
- Pro: 249 NOK/mnd.
- 90-dagers pakke: 599 NOK.

**Metrikker:**

- Aktive brukere per uke.
- Antall lagrede jobber per bruker.
- AI-handlinger per bruker.
- Søknader startet/fullført.
- Konvertering gratis → betalt.
- Retention etter 7/30 dager.

### Fase 2: 3–9 måneder — campus pilots

**Bygg:**

- Admin-koder for campusgrupper.
- Enkelt dashboard med anonymisert innsikt.
- Workshop-materiale.
- “Application sprint” program.

**Monetisering:**

- 25 000–75 000 NOK per pilot.
- 50–300 NOK per student/år ved større avtale.

**Metrikker:**

- Pilotaktivering.
- Studentbruk per uke.
- Studenttilfredshet.
- Søknadsaktivitet.
- Karrieresenterets vurdering av tidsbesparelse.

### Fase 3: 6–18 måneder — employer campaigns

**Bygg:**

- Employer profiles.
- Featured roles.
- Kampanjesider.
- Event/webinar-funksjon.
- Talent pool opt-in.
- Analytics.

**Monetisering:**

- 50 000–150 000 NOK første kampanjepakker.
- 150 000–300 000 NOK når volumet øker.

**Metrikker:**

- Relevant reach.
- Klikk til ATS.
- Apply starts.
- Talent pool opt-ins.
- Cost per relevant applicant.
- Employer renewal.

### Fase 4: 12–24 måneder — marketplace og shortlist

**Bygg:**

- Kandidatsamtykke for deling.
- Kvalifisert interesse/opt-in.
- Shortlist workflow.
- Employer dashboard.
- Manuell QA før automatisering.

**Monetisering:**

- Shortlist: 10 000–75 000 NOK.
- Qualified applicant: 250–2 000 NOK.
- Setup + lavere success fee.

**Risiko:**

- Bias/compliance.
- Kvalitet.
- Operasjonell belastning.

### Fase 5: 24+ måneder — scaleup/SaaS

**Bygg:**

- ATS-integrasjoner.
- Early-career CRM.
- Enterprise security.
- Multi-university/employer network.
- Analytics products.

**Monetisering:**

- 100 000–1 000 000+ NOK/år per enterprise-kunde.
- Kampanjeretainers.
- Analytics.
- Shortlist/performance add-ons.

---

## 7. Strategiske risikoer og mottiltak

### Risiko 1: Lav studentbetaling

**Mottiltak:** Freemium, campus deals, tidsbegrensede pakker, tydelig ROI og organisk distribusjon.

### Risiko 2: Job board-kommoditisering

**Mottiltak:** Selg workflow og outcomes, ikke annonser. Differensier med match/gap, coaching og søknadsproduksjon.

### Risiko 3: AI/privacy/compliance

**Mottiltak:** Kandidatcoaching først, ikke arbeidsgiver-screening. Forklarbar scoring, samtykke, sletting, GDPR-by-design.

### Risiko 4: Kylling-og-egg

**Mottiltak:** Bruk åpne ATS-feeds for supply før arbeidsgiverbetaling. Bygg kandidatverdi uavhengig av employer-salg.

### Risiko 5: Sesongvariasjon

**Mottiltak:** 90-dagers pakker, campusårsavtaler, flere land/bransjer og kontinuerlig karrierebygging.

### Risiko 6: For tidlig enterprise

**Mottiltak:** Ikke bygg full ATS. Hold arbeidsgiverproduktet som campaign/talent layer før enterprise SaaS.

---

## 8. Første revenue-eksperimenter

### Eksperiment A: Student paid pilot

- Landingsside med “Få 90 dager Intern’net Pro for 599 NOK”.
- Mål: 20 betalende eller forhåndsinteresserte studenter.
- Validerer B2C-betalingsvilje.

### Eksperiment B: Linjeforening/campus sprint

- Tilby 8 ukers søknadssprint til 25 000 NOK.
- Inkluder workshop + studenttilgang + anonymisert rapport.
- Mål: 1 betalt pilot eller intensjonsavtale.

### Eksperiment C: Employer graduate campaign

- Pitch til 5 selskaper med internships/graduateprogram.
- Pakke: featured employer + webinar + målrettet studenttrafikk.
- Pris tidlig: 50 000 NOK.
- Mål: 1 LOI eller betalt kampanje.

### Eksperiment D: CV/application workflow

- La 20 studenter bruke prototypen på ekte annonser.
- Mål:
  - 80 % fullfører minst én rollebasert CV/søknad.
  - 50 % sier de ville brukt dette ukentlig i søknadsperioden.
  - 20 % ville betalt 99+ NOK/mnd.

---

## 9. Anbefalt pitch

### Kort pitch

Intern’net hjelper studenter å finne relevante internships og graduate-roller fra trygge ATS-kilder, forstå hvorfor de matcher, og gjøre CV, søknad og intervjutrening konkret mot hver annonse.

### Investor-/partnerpitch

Early-career jobbsøking er fragmentert: stillinger ligger spredt, studenter vet ikke hva de matcher, og karrieresentre klarer ikke gi individuell hjelp til alle. Intern’net samler trygge offentlige ATS-roller og gjør hver annonse om til en konkret søknadsworkflow: matchscore, skill gaps, CV-optimalisering, søknadsutkast og intervjutrening — med privacy-first AI. Først vinner vi kandidatworkflowen, deretter distribuerer vi gjennom campuspartnere og monetiserer arbeidsgivere som vil nå relevante, forberedte early-career kandidater.

---

## 10. Prioritert anbefaling

1. **Posisjoner Intern’net som career operating system, ikke jobbportal.**
2. **Start med kandidat-MVP og freemium/betalt jobbsøkerpakke.**
3. **Bruk campuspiloter som første seriøse B2B-inntekt.**
4. **Vent med employer-salg til kandidatvolumet kan dokumenteres, men start samtaler tidlig.**
5. **Ikke bygg AI-screening for arbeidsgivere før compliance og tillit er på plass.**
6. **Gjør personvern og trygge ATS-kilder til en tydelig del av merkevaren.**
