# Life Skills lessons (ages 4-17)

Mode: prototype. Content only (lesson files served by the site; no code change, no TV reinstall).

## Owner asks (verbatim)
| # | Owner's words | Check |
|---|---|---|
| 7 | "Do it, i will not be reviewing them, so get them up on the sote asap" (owner, 2026-12-06 evening, relayed by Skippy), about the proposed "Life Skills" set below. | Lessons exist for every topic listed, one picker row per age band, sources per lesson, live on the TV site; owner review gate WAIVED (same waiver as the health lessons). |

Relayed spec: same format as the health lessons: sources cited per lesson, diagrams not photos, a "Talk about it" parent slide, medically/legally factual and neutral, US-centric. 8-10 slides per lesson. One picker row per age band.

## Owner waiver
Owner, verbatim: "Do it, i will not be reviewing them, so get them up on the sote asap". No per-lesson owner review and no publish gate; lessons go live with a deploy. Independent medical/legal review is DEFERRED (owner may ask later).

## Topics
- **Little ones (4-6)** `ls46-*`: feelings and naming emotions; safety basics (your name, parent's number, address, calling 911, lost in a store); body safety, gentle ("my body belongs to me", tell a grown-up); manners and sharing; daily routines (teeth, hand-washing, dressing).
- **7-9** `ls79-*`: money basics (coins, saving vs spending, needs vs wants); online safety; kitchen and home safety (stove, knives, medicine, cleaning products); friendship skills (teasing, including others, bullying); first aid basics (cuts, nosebleeds, burns, when to get an adult).
- **10-12** `ls1012-*`: money (budgeting/allowance, interest, ads and in-app purchases); media literacy (fake news, edited photos, influencer ads); social media and phones (screen time, group chats, screenshots are forever); mental health (stress, anxiety, sleep, who to talk to); life skills (basic cooking, laundry, reading a recipe).
- **13-17, part A** `ls1317a-*`: personal finance (paycheck, taxes/W-2, credit scores and cards, student loans, bank account); adulting (appointments, phone calls, forms, resume, interviews); car and driving (costs, insurance, after an accident, being pulled over).
- **13-17, part B** `ls1317b-*`: substances (alcohol, vaping, cannabis, fentanyl; factual, harm-reduction only where mainstream sources support it, e.g. never use alone, naloxone); legal basics (your rights, contracts, renting); mental health in depth (depression, self-harm, helping a friend, 988); household and car maintenance.
Each semicolon-separated topic is one lesson (so 5 lessons for 4-6, 7-9 and 10-12; 3 for 13-17 part A; 4 for part B).

## Chosen scope (lead)
- KEPT: every listed topic, one lesson each; sources per lesson; Talk-about-it slide; SVG diagrams only.
- CUT: owner review gate, parent PIN, draft holding area (waived).
- DEFERRED: independent professional review.
- Delivery: five parallel drafters (46, 79, 1012, 1317a, 1317b), each in its own worktree/branch; the lead integrates band by band: merge, assemble the catalog section, `npm test`, build, `deploy.ps1`, 1920x1080 fit sweep.

## Drafter brief (standing)
Follow the existing health lessons as the format reference: `content/lessons/h79-4-safe-unsafe-touch/` (lesson.json, SOURCES.md, media/*.svg) and `docs/health/79-catalog-entries.json`. Lesson files: `content/lessons/<id>/lesson.json` (version 1, id = folder name, title, ages, slides[] of type text|image|video(no video)), media as SVG 1200x675 in `media/` (cover.svg required: the catalog cover). SVG style: cream/white background, Arial, large bold labels, simple flat shapes, no photos, no tiny text. Slide 1 = title + one line of what it covers (for ages 4-9 add "Best watched with a grown-up."). 8-10 slides, one idea per slide, short lines (max ~12 words per line, 5 lines per slide) because the TV shows big text; reading level matches the band. Last two slides: "Talk about it" (parent talking points / questions to ask) and "Sources". Write original wording; never copy source text. Facts must come from mainstream sources you actually fetched (e.g. CDC, AAP/HealthyChildren, Red Cross, NHS, Ready.gov, SAMHSA, NIDA, 988lifeline.org, FTC, CFPB/consumerfinance.gov, IRS, NHTSA, Common Sense Media, ConnectSafely, StopBullying.gov, PBS Kids, Sesame, KidsHealth/Nemours); US-centric (911, 988, Poison Control 1-800-222-1222, state-law differences stated as 'varies by state'). `SOURCES.md` per lesson: table of claim -> organisation, page title, URL, date read (2026-12-06), plus a line for anything not from a source. Neutral, factual tone; no shaming; harm-reduction content only where mainstream sources support it. Anything you are unsure of or could not source: leave it out and list it under 'Flagged' in SOURCES.md. Catalog fragment: `docs/life-skills/<band>-catalog-entries.json` (array of {id,title,ages,cover:"media/cover.svg"}). Fast gate only: `npm test` (it validates every lesson and media path). No code changes outside content/ and docs/life-skills/. Commit on your branch only; never push or merge. Report: branch, SHA, lesson count, slide counts, flagged items.
