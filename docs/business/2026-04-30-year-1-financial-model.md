# Intern’net år-1 finansiell modell og unit economics

Dato: 2026-04-30  
Fokus: realistisk 12-måneders inntekts-/kostmodell som binder sammen B2C, campuspiloter og employer-kampanjer.

## Kort konklusjon

Intern’net bør styres etter én enkel finansiell tese første år:

> B2C alene validerer produktbruk, men finansierer ikke selskapet. År 1 må derfor kombineres med campuspiloter og noen få employer-kampanjer, samtidig som fast burn holdes lav.

I base-scenarioet under gir 6 280 nye brukere i år 1 bare ca. 16 400 NOK i MRR ved måned 12. De store kontantbidragene kommer fra 4 campusavtaler og 3 employer-kampanjer. Selv da krever modellen omtrent 0,9 MNOK i kapital/egeninnsats første år dersom fastkost øker gradvis.

## Modellantakelser

### Kandidat/B2C

- Nye brukere per måned: 50 → 1 250, totalt 6 280 nye brukere i år 1.
- Gratis → betalt konvertering: 5 %.
- Betalt miks:
  - 65 % velger månedlig Student/Pro til 149 NOK/mnd.
  - 35 % velger 90-dagers pakke til 599 NOK kontant.
- Månedlig churn på abonnement: 25 %.
- B2C er modellert som kontantinntekt; 90-dagers pakker er ikke periodisert regnskapsmessig her.

### Campus/B2B2C

- Måned 4: Mini Sprint, 25 000 NOK.
- Måned 6: Faculty Pilot, 60 000 NOK.
- Måned 9: Faculty Pilot, 60 000 NOK.
- Måned 11: University Sprint, 150 000 NOK.
- Direkte leveransekost er operasjonelle timer à 600 NOK/time.

### Employer

- Måned 8: Employer Proof Sprint, 35 000 NOK.
- Måned 10: Graduate Campaign, 75 000 NOK.
- Måned 12: Graduate Campaign, 75 000 NOK.
- Selges som kampanje/innsikt/prepared apply intent, ikke AI-screening.

### Kostnader

- LLM/hosting/produktkost: 8 NOK per aktiv bruker i grov proxy + 1 500 NOK/mnd basisinfra.
- Operasjonell pilotkost: 600 NOK/time.
- Fastkost øker fra 30 000 NOK/mnd til 220 000 NOK/mnd gjennom året, som proxy for founder runway, kontraktører, utvikling, design, verktøy og go-to-market.

## Base-scenario: måned-for-måned

| Mnd | Nye brukere | Nye betalende | Aktive mnd-ab. | B2C MRR | 90d cash | Campus | Employer | Inntekt | Direkte kost | Brutto | Netto burn | Kumulativt kapitalbehov |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 50 | 2 | 1 | 149 | 599 | 0 | 0 | 748 | 1 680 | -932 | 30 932 | 30 932 |
| 2 | 80 | 4 | 4 | 559 | 599 | 0 | 0 | 1 158 | 1 968 | -810 | 35 810 | 66 742 |
| 3 | 120 | 6 | 7 | 1 015 | 1 198 | 0 | 0 | 2 213 | 2 220 | -7 | 45 007 | 111 749 |
| 4 | 180 | 9 | 11 | 1 655 | 1 797 | 25 000 | 0 | 28 452 | 14 580 | 13 872 | 46 128 | 157 877 |
| 5 | 250 | 12 | 16 | 2 433 | 2 396 | 0 | 0 | 4 829 | 3 048 | 1 781 | 73 219 | 231 095 |
| 6 | 350 | 18 | 24 | 3 613 | 3 594 | 60 000 | 0 | 67 207 | 24 660 | 42 547 | 47 453 | 278 548 |
| 7 | 500 | 25 | 34 | 5 094 | 5 391 | 0 | 0 | 10 485 | 4 560 | 5 925 | 104 075 | 382 623 |
| 8 | 650 | 32 | 47 | 6 949 | 6 589 | 0 | 35 000 | 48 538 | 20 640 | 27 898 | 102 102 | 484 725 |
| 9 | 800 | 40 | 61 | 9 086 | 8 386 | 60 000 | 0 | 77 472 | 27 720 | 49 752 | 100 248 | 584 973 |
| 10 | 950 | 48 | 77 | 11 434 | 10 183 | 0 | 75 000 | 96 617 | 34 800 | 61 817 | 108 183 | 693 157 |
| 11 | 1 100 | 55 | 94 | 13 939 | 11 381 | 150 000 | 0 | 175 320 | 47 880 | 127 440 | 62 560 | 755 716 |
| 12 | 1 250 | 62 | 110 | 16 414 | 13 178 | 0 | 75 000 | 104 592 | 36 960 | 67 632 | 152 368 | 908 084 |

### År-1 summer

- Total inntekt: ca. 618 000 NOK.
- Direkte kost: ca. 221 000 NOK.
- Bruttobidrag før fastkost: ca. 397 000 NOK.
- MRR ved måned 12: ca. 16 400 NOK.
- Kumulativt kapitalbehov/burn: ca. 908 000 NOK.

## Sensitivitet

| Scenario | Årsinntekt | MRR mnd 12 | Kumulativt kapitalbehov år 1 |
|---|---:|---:|---:|
| Downside: bare kandidat + 1 mini campus | 112 715 | 8 224 | 1 264 951 |
| Base: 4 campus + 3 employer proof/campaign | 617 632 | 16 414 | 908 084 |
| Upside: sterk campus/employer + bedre konvertering | 911 279 | 26 314 | 751 387 |
| Lean base: samme salg, lavere fastkost | 617 632 | 16 414 | 516 584 |

## Hva modellen sier strategisk

1. **Studentabonnement er ikke nok i år 1.** Selv med brukervekst til 1 250 nye brukere i måned 12 og 5 % konvertering, blir MRR lav. B2C bør måles som produkt-/retensjonsvalidering, ikke hovedfinansiering.
2. **Campus er beste tidlige kontantmotor.** Campusavtaler har lavere compliance-risiko enn employer-screening og skaper distribusjon.
3. **Employer-kampanjer er attraktive, men må selges som læring + attention.** Uten dokumentert kandidatvolum blir de vanskelige å prise som ren performance.
4. **Fastkost er den største risikoen.** Lean base reduserer kapitalbehov med nesten 400 000 NOK sammenlignet med base. Tidlige ansettelser/kontraktører bør knyttes til signerte piloter.
5. **År 1 bør optimalisere for bevis, ikke maksimal ARR.** De viktigste bevisene er: aktiv studentbruk, betalte campuspiloter, employer LOI/betalt proof sprint og dokumentert prepared apply intent.

## KPIer som bør styre økonomien

### Kandidat

- Nye registrerte/waitlist per uke.
- Aktiveringsrate: CV lagt inn + minst én rolle åpnet.
- Prepared apply intent: rolle åpnet + AI-handling + ATS-klikk/selvrapportert søknad.
- Gratis → betalt konvertering.
- Andel som velger 90-dagers pakke.
- 30-dagers retention i søknadssesong.

### Campus

- Demoer booket per 10 outreach.
- Pilot close-rate.
- Aktive studenter per pilot.
- Søknadsflows per aktiv student.
- Operasjonelle timer per pilot.
- Partnerens renewal-/utvidelsesintensjon.

### Employer

- Relevant reach.
- Role detail opens.
- AI-handlinger per rolle.
- ATS-klikk.
- Self-reported applied / plan to apply.
- Opt-in talent pool.
- Kost per prepared apply intent.

## Beslutningsregler

- **B2C betalt:** Fortsett med studentbetaling hvis minst 3–5 % konverterer fra aktiv bruker til betalt og 90-dagers pakke har tydelig interesse. Hvis ikke: behold gratis kandidatprodukt og flytt betalingspress til campus.
- **Campus:** Prioriter campus hvis 1 av de første 10 relevante outreach-kontaktene gir betalt pilot eller sterk LOI. Hvis 3+ demoer bookes, øk salgsinnsatsen.
- **Employer:** Ikke bygg employer-dashboard før minst én aktør betaler 35 000 NOK eller signerer LOI på proof sprint.
- **Fastkost:** Ikke øk månedlig fast burn over 75 000–100 000 NOK før minst to betalte B2B-piloter er signert.

## Praktisk anbefalt pricing-test

Test tre betalingsankre samtidig, men med tydelig prioritet:

1. **Campus Mini Sprint: 25 000 NOK** — hovedtest for tidlig B2B2C.
2. **90-dagers kandidatpakke: 599 NOK** — valider betalingsvilje uten abonnementfriksjon.
3. **Employer Proof Sprint: 35 000 NOK** — bare etter at demo kan vise kandidatworkflow og enkel rapport.

Hvis bare ett spor får traction: velg campus først, fordi det både betaler og distribuerer kandidatproduktet.

## Produktimplikasjon

Neste prototypeforbedring med størst økonomisk effekt er ikke mer avansert AI, men enkel instrumentering av kommersielle bevis:

- eventlogg for rolle åpnet, AI-handling, ATS-klikk og “jeg søkte”;
- pilot-/campaign-id på bruker eller økt;
- eksportbar CSV/JSON for pilotrapport;
- enkel 90-dagers Pro CTA;
- statusfelt for søknad: vurderer / startet / sendt.

Dette gjør at campus- og employer-kjøpere kan se verdi uten at Intern’net bygger full adminportal tidlig.
