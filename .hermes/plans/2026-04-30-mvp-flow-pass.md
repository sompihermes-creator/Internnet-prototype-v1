# Internnet MVP flow pass

## Goal

Make the core MVP journey more guided and predictable:

1. Welcome
2. Chat questions
3. Job search
4. Results
5. Selected job
6. CV/application/interview actions

## Changes

- Replace the single long starter prompt with a compact step-by-step profile flow.
- Add a small progress strip above the composer so the user knows what to answer next.
- Store partial answers locally in the workspace, derive profile hints from them, and auto-start research when the guided profile is complete.
- Keep explicit job-search messages working immediately, using any guided answers as context.
- Keep existing GPT-5.5 bridge, job research, result cards, selected-job details, and CV/application/interview actions intact.

## Verification

- Run lint, build, and tests.
- Verify in the in-app browser that the workspace starts with guided chat only.
- Verify that multiple short answers can lead into job research without the user writing one perfect first prompt.
