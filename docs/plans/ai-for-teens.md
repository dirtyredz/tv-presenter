# Plan: AI for Teens lesson series (light, content)

## Owner asks (verbatim)

| # | Ask | Closure evidence |
|---|---|---|
| 1 | "Develop some lesson plans that goes on the TV presenter for a teenagers learning about AI software development utilizing AI responsibly Etc" | 6 lessons in catalog section `ai-for-teens` (ids ai1..ai6, 13-14 slides each), hosted catalog.json lists them (checked after deploy 2026-12-08) |
| 2 | "Include penty of images and gifs" | 8-9 image slides per lesson, 30 illustrations + 12 own GIFs + SVG diagrams; `npm test` verifies every media file exists |
| 3 | "Using chatgpt" | 30 illustrations generated with ChatGPT Images via the Codex subscription (no API key); recorded in each SOURCES.md |

## Chosen scope

Goal: six lessons (what AI is; building with AI; mini project; honest use; safety/privacy; careers), each ending with a discussion slide and Sources slide, TV-readable, deployed to ANU. Two helper scripts (`generate-ai-gifs.mjs`, `place-ai-images.mjs`) make the media reproducible. No presenter code changes.
Out of scope: physical-TV GIF playback check (Docket, P3), review of lesson prose beyond the fast gate.

## Acceptance / verification

Fast gate: `npm test` (19/19), `scripts/hosting/deploy.ps1` health checks (all lesson.json and /catalog.json 200), hosted catalog lists the section.

## Validation

Validation: none (content-only lessons, no behaviour or metric claim; the presenter code is unchanged and the shipped content is checked by `npm test` and the deploy health check; FEATURES.md states "TV GIF playback unchecked").
