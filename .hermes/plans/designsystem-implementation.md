# Plan: implementere Intern’net designsystem

## Mål
Bruke det foreløpige designsystemet fra `Designsystem - Intern net.zip` i MVP-en uten å endre produktlogikk.

## Designfunn
- Font: Montserrat for logo, header, chat og innhold.
- Palett: `#00C925`, `#00AA00`, `#000000`, `#FFFFFF`.
- Formspråk: minimalistisk sort/hvit base, grønn aksent, store fete overskrifter, mye luft.
- Logo/symbol: geometriske skrå parallellogrammer, helst som SVG/CSS, med tekstlogo `Intern´net` og letter-spacing `-1.11px`.
- Chatbot-eksempel: hvit flate, stor sentrert velkomst, stor avrundet input, pill-formede prompt chips, myke skygger.

## Endringer
1. Oppdater globale design tokens i `src/styles.css` til designsystem-fargene og Montserrat.
2. Bytt eksisterende logo til en ny `Logo`-komponent med SVG/CSS-symbol og korrekt tekstlogo.
3. Juster welcome-skjermen mot designsystemet: hvit/minimal base, stor Montserrat-typografi, skrå grønne brand-elementer, chatbot-følelse.
4. Juster workspace/chat og job hub-komponentene med nye tokens: grønn CTA, sorte/hvite flater, tydelige pills, grønn focus state.
5. Behold all funksjonalitet og eksisterende state/logikk.

## Verifisering
- `npm run build`
- `npm run lint` hvis tilgjengelig og ikke blokkert av eksisterende config.
- Start `npm run dev` og sjekk appen i browser på `http://127.0.0.1:5173`.
- Sjekk browser console for nye feil.
