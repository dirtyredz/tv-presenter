# Health & Growing Up: outline for owner review

> Status: WAIVER IN EFFECT (see Owner waiver below): lessons are being drafted and published directly. Superseded text below about owner review, the publish gate and the PIN lock no longer applies. Original status: OUTLINE ONLY. No lesson is drafted, built or published until the owner approves this outline, and every drafted lesson goes to the owner for review before it reaches the TV. Mode: prototype.

## Owner asks (verbatim)
| # | Owner's words | Check |
|---|---|---|
| 6 | "I need a sex education one as well broken up by section" (owner, 2026-12-06 18:50 CT, relayed by Skippy), for the kids, ages "7 to 17"; bands 7-9 / 10-12 / 13-17; medically accurate, age-appropriate, respectful and plain; sources per lesson; owner review of EVERY lesson before publish; per-band parent-PIN lock; diagrams, not photos. | Outline approved; each lesson owner-approved before publish; locked bands hidden until PIN; sources in metadata. |

## Shape
- One catalog section "Health & Growing Up", one row per age band (uses the section/row model from the Sections build). Lessons are normal lesson files: text plus simple SVG diagrams, no photos.
- Lesson metadata (new, optional, content-only): `band`, `sources` (organisation, page title, URL, date read), `review` (`draft` or `approved` plus date). **Build rule: the build and deploy refuse to publish any lesson in this section unless `review` is `approved`.** Drafts live in `content-drafts/` (not served).
- Sources: mainstream only. AAP (HealthyChildren.org), CDC, NHS, Planned Parenthood education pages, ACOG patient pages, WHO adolescent health; for online safety NCMEC (NetSmartz), Internet Watch Foundation, Common Sense Media; for consent and safe-touch language RAINN. Each claim traceable to at least one source; where mainstream sources differ, the lesson states what is well established and the owner decides the wording.
- Tone: calm, plain, correct anatomical names, no shame language, no graphic imagery. Each lesson ends with "Who can I talk to?" and a short talking-points note for the parent.
- Pacing: 6-10 slides per lesson, one idea per slide; the band's title slide says it is best watched with a parent.

## Parent PIN lock (per band)
- Locked bands do not appear in the picker until a parent PIN is entered (a "Parent" card at the end of the section opens a number pad driven by the remote's digits or arrows; unlocking lasts until the app closes or 15 minutes pass without a key).
- Which bands are locked is catalog content (`lock: "parent"`). Proposed default: 13-17 and 10-12 locked, 7-9 open. Owner to confirm.
- The PIN is a soft lock for a shared family TV: it keeps the remote-driven UI from showing the band. It is NOT access control for the files: anyone on the home network who knows the URL could open them. For a hard lock, locked bands are served from a separate path behind a password on the server (an extra step, offered as an option). The PIN hash lives in server config, never in the lesson content or git.

## Outline (lesson titles; owner to cut, add, rename or reorder)
### Ages 7-9: "My Body, My Rules"
1. Body parts have real names (including private parts; why correct names matter)
2. Public and private (what private means; private places and private parts)
3. My body belongs to me (body autonomy; saying no to hugs and tickles, even from family)
4. Safe touch and unsafe touch (how it feels; secrets about touch are never OK)
5. Who are my trusted adults? (naming 3-5; how to tell them; keep telling until someone helps)
6. Growing and changing (kids grow at different speeds; every body is different)
7. Staying clean (hand-washing, bathing, teeth; why hygiene matters)
8. Feelings are OK (naming feelings; calming down; asking for help)

### Ages 10-12: "Growing Up"
1. What is puberty? (why it happens, the timing varies, hormones in plain words)
2. Puberty for all bodies (changes for bodies with ovaries and bodies with testes; what is the same and different)
3. Periods, plainly (what they are, how to prepare, pads, tampons and cups, pain and when to ask a doctor)
4. Erections, wet dreams and voice changes (normal; what to do)
5. Hair, skin, sweat and smell (hygiene routine, deodorant, acne care, shaving basics)
6. Big feelings and moods (hormones and emotions, sleep, stress, how to cope)
7. Friends, crushes and respect (crushes are normal; kindness; no pressure)
8. Staying safe online (strangers, private info, asking before sharing, telling an adult if something feels wrong)
9. Questions kids ask (a plain Q&A: "Is this normal?")

### Ages 13-17: "Sex, Health & Relationships"
1. How reproduction works (anatomy, ovulation, fertilisation, pregnancy at a medical level; diagrams)
2. Consent (freely given, enthusiastic, ongoing, can be withdrawn; pressure, alcohol and drugs; the law in general terms)
3. Healthy and unhealthy relationships (respect, boundaries, warning signs of control or abuse, where to get help)
4. Sexuality and identity (orientation and gender identity explained respectfully; every teen deserves safety and respect)
5. Contraception (methods, how well each works, where to get it, emergency contraception)
6. STIs: protection and testing (common infections, condoms and other protection, vaccines such as HPV, testing, treatment)
7. Pregnancy and your choices (signs, testing, options, who to talk to; medically neutral)
8. Online safety and images (sexting and image sharing, the law and the risks, pressure and sextortion, what to do and how to report)
9. Pornography and what it is not (not realistic education; effects on expectations; how to talk about it)
10. Looking after your mind and body (sleep, body image, eating, mental health, finding a doctor or clinic, confidentiality)

## Open choices for the owner (answer before drafting)
1. Cut, add, rename or reorder any lesson above?
2. Default lock: 7-9 open, 10-12 and 13-17 locked? PIN length (4 digits)?
3. Soft lock only (PIN in the TV picker), or also a hard lock (separate path with a server password)?
4. Keep the "best watched with a parent" note on every title slide and a parent talking-points slide after each lesson?
5. Any values or topics you want handled a particular way (for example your family's stance on contraception, pregnancy options, identity)? Lessons stay medically neutral and factual unless you say otherwise.

## Build order
1. Icon and Sections reinstall (in progress).
2. Metadata fields, the publish gate and the PIN lock (a small code slice with tests).
3. Draft lessons one band at a time into `content-drafts/` with sources; each band goes to the owner for review.
4. Approved lessons move to `content/` and deploy.

## Owner waiver (2026-12-06, evening, relayed by Skippy)
Owner, verbatim: "Im not concerned about locking lessons. I approve of publishing the lessons now i want to teat and see them on the app assap"
- DROPPED: the per-band parent PIN lock (no lock at all).
- DROPPED: the per-lesson review/publish gate (no `review=approved` requirement, no content-drafts holding area).
- Open outline questions defaulted: lesson list exactly as outlined; keep the "best watched with a parent" note on each band title slide and a parent talking-points slide after each lesson; medically neutral and factual content; mainstream sources cited per lesson (on the lesson final Sources slide and in a SOURCES.md beside the lesson); diagrams, not photos.
- Publishing: lessons are content files served by the site, so they go live with a deploy (no TV reinstall); only the icon swap needs a reinstall.

## Chosen scope (lead, 2026-12-06 evening)
- KEPT: all 27 lessons exactly as outlined (8 + 9 + 10), three bands drafted in parallel as content files; sources cited per lesson (final Sources slide + SOURCES.md); a Best-watched-with-a-grown-up line on slide 1 and a Talk-about-it parent slide per lesson; diagrams not photos; medically neutral and factual.
- CUT (owner waiver): parent PIN lock, per-lesson review and publish gate, content-drafts holding folder.
- DEFERRED: hard server-side lock (not requested), independent medical review (owner may ask for it later).
- Delivery: content deploys with deploy.ps1 (no reinstall); catalog section assembled from per-band fragments in docs/health/.
