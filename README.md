# tv-presenter

HTML slide presenter for the family Samsung TV: custom education lessons for the kids, photo viewing, and more.
Prototype. The TV runs a tiny sideloaded launcher that opens the presenter hosted on ANU
(`http://<build-host-ip>:8097/`, LAN only). Lessons are JSON files; changing them needs no app reinstall.

## Setup: copy the example configs

Real TV addresses, device ids and the build host stay out of git. Copy each example and edit it for your network:

```
copy config	vs.example.json config	vs.local.json              (TV ips, model numbers, Samsung DUIDs)
copy configdeployment.example.json configdeployment.local.json (hosted origin, ssh host, install root, subnet)
```

`*.local.json` is gitignored. The build, `deploy.ps1` and the Tizen scripts fail with "copy config/X.example.json to config/X.local.json and edit" when it is missing. Set `TVP_CONFIG_SUFFIX=example` to run build and dry runs against the examples.

## Commands

| Purpose | Command |
|---|---|
| Install pinned dependencies | `npm ci` |
| Validate content + input rules | `npm test` |
| Build `dist/wrapper` (Tizen widget) and `dist/site` (hosted presenter) | `npm run build` (or `node src/build/build.mjs site`) |
| Preview on this PC | `powershell -File scripts/content/preview.ps1` then open http://localhost:8098/ (arrows, Enter = OK, Escape = Return) |
| Deploy to ANU (test, build, upload, health check) | `powershell -File scripts/hosting/deploy.ps1` (`-DryRun` prints the plan) |
| One-time Samsung certificate for a TV (browser sign-in) | `powershell -File scripts/tizen/cert.ps1 -Tv familyroom` (`-Check` reads coverage and expiry) |
| Package/sign the TV launcher | `powershell -File scripts/tizen/sideload.ps1 -Stage Prepare` (`-Signer tizen` for the parents TV) |
| Install on a TV | `powershell -File scripts/tizen/sideload.ps1 -Stage Install -Tv familyroom` |

Every script takes `-DryRun`, logs to `.tmp/owner-runs/`, and ends with `OK` or `FAILED`.

## Remote controls

- Picker: each catalog section is a titled row of cards. Up/Down move between sections (and onto Exit, the last row), Left/Right move within a row (no wrap), OK opens. Exit closes the app. Return stays on the picker, which remembers the last card.
- Lesson: Right/Down/OK = next, Left/Up/Return = back. Return on the first slide goes to the picker.
- Video slide: plays on arrival; OK pauses/plays; Right moves on.
- Every lesson ends on a "The End" slide; OK there goes back to the picker.

## Chat-to-lesson workflow

1. Ask an agent in chat for a lesson ("a 10-slide lesson on the planets for ages 5-7").
2. The agent writes `content/lessons/<id>/lesson.json` and its `media/` files, and adds the lesson to a section in `content/catalog.json`.
3. The agent runs `npm test` (schema, media present, no external URLs) and previews it locally.
4. The agent runs `scripts/hosting/deploy.ps1`; the TV shows the new lesson the next time the picker loads.

Lesson format (`version` 1; text is plain text, `\n` breaks lines; no HTML):

```json
{ "version": 1, "id": "counting-and-shapes", "title": "Counting & Shapes", "ages": "5-7",
  "slides": [
    { "type": "text",  "title": "Hello", "body": "Line one\nLine two" },
    { "type": "image", "title": "A circle", "src": "media/circle.svg", "alt": "A blue circle", "caption": "Round!" },
    { "type": "video", "title": "Count along", "src": "media/count-along.mp4", "caption": "..." } ] }
```

Media paths are relative to the lesson folder. Images: png, jpg, svg, webp, gif. Video: MP4 (H.264 + AAC).

## Catalog and sections

`content/catalog.json` is the only file to edit to add a section or list a lesson. Section order and lesson order are file order; nothing is hard-coded.

```json
{ "version": 2, "title": "Learn",
  "sections": [
    { "id": "alphabet-and-numbers", "title": "Alphabet & Numbers",
      "lessons": [ { "id": "alphabet", "title": "The Alphabet", "ages": "4-6", "cover": "media/cover.svg" } ] } ] }
```

Lesson ids are unique across the whole catalog; every section needs at least one lesson; each lesson folder and cover must exist (`npm test` checks). The old flat form (`"version": 1` with `"lessons"`) still works and shows as one section.

`content/lessons/alphabet` (A-Z, one letter per slide with a picture word) and `content/lessons/numbers` (1-10) were produced by `node scripts/content/generate-abc-numbers.mjs`. The generated `lesson.json` and SVG files are the content: edit them by hand freely; rerunning the script overwrites them.

## TV launcher (S1)

- **Owner step (once per TV, then yearly):** run `scripts/tizen/cert.ps1 -Tv familyroom`. A browser opens for the Samsung sign-in; use a Samsung password account (not Google), at Valhalla, and approve. The 2023 TV only accepts the Samsung DUID certificate, made by the pinned Apps2Samsung CLI (fetched and hash-checked by the script). Everything else is scripted.
- `-Stage Prepare` builds the wrapper, zips it and signs `%USERPROFILE%	izen-sideload-tvpoutessons.wgt` with the samsung certificate (fails with a pointer to `cert.ps1` when the tv is not covered). `-signer tizen` uses the generic tizen cert instead (own copy of tizen studio, profile `tvpresenter`); certs never enter the repo.
- `-Stage Install -Tv familyroom|parents` connects over sdb, checks the TV model against `config/tvs.local.json`, installs and launches.
- `scripts/tizen/sideload.test.ps1` checks the dry runs of both scripts change nothing.
- `/keytest.html` on the hosted site proves a top-level hosted page receives and can intercept Return (10009).
