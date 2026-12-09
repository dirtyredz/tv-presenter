# Structure

Static, LAN-hosted slide presenter for Samsung Tizen TVs. A sideloaded launcher (`src/tizen`) redirects to the
presenter (`src/web`) served from ANU; lesson content is data under `content/`.

## Layout

- `config/` - `*.example.json` checked in (placeholders); the real `deployment.local.json` (hosted origin, app ids, build-host hosting, pinned Caddy) and `tvs.local.json` (TVs) are gitignored copies. Scripts read them via `scripts/owner/local-config.ps1`, the wrapper build reads `deployment.local.json`; `TVP_CONFIG_SUFFIX=example` reads the examples.
- `content/` - teaching content as files: `catalog.json` lists sections of lessons (v2; v1 flat list still accepted); `lessons/<id>/lesson.json` + `media/`.
- `src/web/` - hosted presenter: `main.js` (input + mode switch), `picker.js`, `presenter.js` (reveal.js adapter, per-slide fit-to-1080 via `--fit`, "Slide N of M" cue), `media.js` (video), `theme.css`, `keytest.html`. Imports shared modules from `./shared/` (the built layout).
- `src/input/` - `commands.js`: key-to-command mapping, picker/lesson navigation rules, repeat filter (shared with tests; shipped as `shared/commands.js`).
- `src/content/` - `lesson.js`: lesson/catalog validation (`sectionsOf`, `catalogLessons`) and safe media paths (shared with the browser as `shared/lesson.js`); `check-content.mjs`: Node file check used by build and tests.
- `src/build/` - `build.mjs` entry (`wrapper`, `site`); `wrapper.mjs`, `site.mjs` (copies app, reveal.js, validated content; ES2018 parse check); `serve.mjs` local preview server.
- `src/tizen/` - packaged launcher: probes the origin, `location.replace`s to it, local retry screen.
- `scripts/owner/` - shared PowerShell plumbing (logging, final OK/FAILED line, `local-config.ps1` config reader).
- `scripts/content/` - `preview.ps1` (build + serve on localhost); `generate-abc-numbers.mjs` (writes the alphabet and numbers lessons); `generate-ai-gifs.mjs` (AI for Teens animated GIFs: SVG frames rasterised with headless Edge, encoded with ffmpeg); `place-ai-images.mjs` (converts generated PNG illustrations to 1280px JPEGs in a lesson's media folder).
- `scripts/hosting/` - `deploy.ps1` (Valhalla side), `host-anu.ps1` (runs on ANU), `Caddyfile.template`.
- `scripts/tizen/` - `cert.ps1` (Samsung certificate), `sideload.ps1` Prepare/Install, `a2s-cli.ps1` (Apps2Samsung CLI helpers) and the dry-run test.
- `tests/` - `node --test` suites: content validation, input rules.
- `docs/` - `DECISIONS.md`, `FEATURES.md`, `GOTCHAS.md`, `plans/`, `items/` (Docket).
- `dist/` - build output (ignored): `wrapper/`, `site/`.
- `.tmp/` - scratch (ignored): owner-run logs, Caddy download cache, deploy staging.
