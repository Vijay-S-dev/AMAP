# AMAP project review

Reviewed on 12 December 2026 against `main` at `5dfee05`. This review follows worker input from browser capture through intent fusion and event recording, and checks the database setup and CI paths a new contributor relies on.

## Product and architecture

AMAP helps assembly workers navigate digital instructions with gestures, spoken commands, or conventional controls. A supervisor can assign work and respond to assistance requests. An administrator manages the organization, users, and interaction presets. The seeded scenarios let a reviewer explore these roles in a local demo.

| Layer | Responsibility | Code entry point |
|---|---|---|
| Browser | Capture speech and estimate hand landmarks, present workflow steps and feedback | [Worker page](../frontend/app/worker/page.tsx) |
| Input processing | Stream audio to server-side Vosk and resolve candidate intents. The Python AI package and API service implement separate fusion paths. | [Voice hook](../frontend/shared/hooks/useVoiceStream.ts), [AI pipeline](../ai/pipeline.py), [API fusion service](../backend/services/multimodal_service.py) |
| Actions | Validate registered actions and configured prerequisites, then persist an execution event | [Action service](../backend/services/action_execution_service.py) |
| Persistence | Store organizations, work assignments, configuration, and interaction history in PostgreSQL | [Migrations](../database/migrations/), [demo data](../database/seed/) |

## Findings and acceptance criteria

| Priority | Finding and observed effect | Proposed change and acceptance test |
|---|---|---|
| High | **Unrecognized input raises API confidence.** The [reinforcement calculation](../backend/services/multimodal_service.py#L357) excludes unrecognized actions when counting distinct actions, but includes their confidence when multiplying scores. A voice “next step” at 0.60 plus an unknown gesture at 0.95 returned 0.98 for “next step”. Repeating the same voice observation returned 0.84. | Calculate agreement using recognized evidence for the winning action from distinct modalities. Adding an unknown input or duplicating the same observation should preserve the original 0.60. Test genuine cross-modal agreement separately. |
| High | **Migration failure reports success to the shell.** The [CLI entry point](../scripts/migrate.py#L88) discards the runner’s Boolean result. A connection failure printed an error and exited with status 0. Compose chains migration and seeding with `&&`, so seeding can start after a failed migration. | Exit nonzero on failure. Verify both failing and successful migrations via a subprocess, and verify seeding only starts after success. |
| Medium | **Repeated input changes the AI package’s confirmation decision.** In the [Python fusion engine](../ai/intent/fusion.py#L200), one voice “next_step” at 0.30 required confirmation. Two identical observations at the same timestamp kept confidence at 0.30 but cleared the confirmation flag. The HTTP API uses a separate implementation. | Apply the same low-confidence policy in the single-input and fallback paths. Test one observation, a duplicate, and distinct modalities. |
| Medium | **The coverage summary marks passing tests as failed.** The [CI summary filter](../.github/workflows/ci.yml#L91) expects the coverage row to end at “TOTAL” or “py”. Actual rows have numeric columns. Under `pipefail` the empty match exits 1, preventing the platform and HTTP checks from running in that job. | Match the beginning of the TOTAL row and verify its numeric columns reach the job summary. Keep the 85% gate and check that a genuine pytest failure still fails the job. |

## Verification

- **CI at the reviewed commit.** Migrations and seed passed. Backend pytest reported **900 passed, 91.35% coverage**, then the summary command failed. The frontend and Docker jobs succeeded, including the compose login, fusion, and action smoke test. [Original run](https://github.com/Vijay-S-dev/AMAP/actions/runs/42895072350).
- **Local frontend.** Clean dependency install, typecheck, lint, all 142 gesture, audio, and route-access assertions, and the production build passed.
- **Local backend.** All 53 migrations applied in order to a fresh PostgreSQL 16.4 database and demo seeding succeeded. The backend suite reported **876 passed and 24 skipped** without local Vosk models. All six root end-to-end, integration, and security tests passed. All 17 live HTTP and database checks in `scripts/ci_e2e.py` passed. Python sources compiled. The standalone fusion and migration findings above were reproduced locally.
- **Scope.** Physical microphone and camera performance, accessibility conformance with users, and physical equipment integration require independent assessment. A recorded execution event establishes an application outcome.

## Repository cleanup

The two engineering reports now live in [docs/reports](reports/). The experiments and audio samples in [investigation](../investigation/) explain how the team evaluated voice and gesture input, so they remain available. The 23 empty directory placeholders were redundant because every affected directory already contained tracked files or subdirectories. The project README now points visitors to setup, the demo, the architecture, and this review.

## Follow-up on live gestures and speech

The review branch now dispatches gesture events against the current assignment, lockout, and confirmation state. Tracking loss clears the pointer. Default swipe and hold actions are available while a personalized mapping loads.

A Chromium check signed in to the seeded worker page and fed synthetic hand landmarks into its normal frame callback. A pinch clicked a visible button exactly once. A rightward swipe advanced the loaded assignment to step 2 after the API authorized the action and persisted the step. This exercises the path after camera detection.

Voice capture preserves sample timing across audio blocks and reconnects the decoder when the selected language changes. Vosk finalizes each utterance at its endpoint. The command matcher requires word-level evidence for each part of a fuzzy phrase. The workstation prompts for a repeat on low confidence.

With the small English and Hindi models, seven command recordings in the investigation set mapped to their intended actions. The three remaining recordings produced no mapped command. In particular, “open production quality” previously matched a right-click and now stays unrecognized. The recordings do not cover room noise, microphone placement, or individual accents.
