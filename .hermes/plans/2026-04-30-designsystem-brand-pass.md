# Internnet designsystem brand pass

## Goal

Bring the prototype closer to the supplied Intern net design system images.

## Changes

- Replace the current laptop-style logo with the slanted Intern net symbol.
- Use the wordmark styling from the design system: Montserrat, tight logo letter spacing, black/white/green.
- Rework the welcome page toward the provided chatbot example: white page, centered wordmark, large rounded input, suggestion chips.
- Restyle shared cards, chat, actions, and job hub to feel cleaner and less heavy.
- Add the intended transition: clicking the welcome prompt opens the full workspace, with the chat panel compressing left and the job hub sliding in from the right.
- Keep the existing app behavior and job-search logic intact.
- Follow-up pass from browser comments: keep welcome example text as placeholder only, remove bulky quick prompts from chat, mount the job hub only after a real job search starts, and make profile answers trigger GPT-5.5-backed research.
- Allow the Codex bridge from the current Vite fallback port (`5174`) as well as `5173`.

## Verification

- Run typecheck/build.
- Reload the in-app browser and inspect the welcome/workspace screens.
