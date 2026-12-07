# tv-presenter plan

> Draft by Astra (high, Lorelei), trimmed by plan-trimmer (Sonnet), scope chosen by the lead 2026-12-06. Mode: prototype.

## Chosen scope

Owner asks rows 1 and 2 (below) are both served and neither is narrowed.

**Kept**
- S1 TV skeleton, **simplified**: Tizen wrapper = tiny local page that probes the hosted origin (from `config/deployment.local.json`), then `location.replace`s to it; on failure shows a local fallback where OK retries. Own cert/profile/package ID. `sideload.ps1` Prepare/Install with `-DryRun`. TV IP from `config/tvs.local.json` plus a model check. Family TV (UN65CU8000BXZA) first. Developer Mode is the one flagged physical step.
- **S1 proof gate:** a hosted test page must prove a top-level hosted page receives Return (10009) and can intercept it. If not, add back a thin shell-bridge for key forwarding only.
- S2 presenter + one counting/shapes lesson (ages 5-7), catalog + picker, 1920x1080 scaled stage, arrows/OK/Return/Escape rules, visible Exit, MP4 H.264/AAC video (OK toggles, visible failure message). **reveal.js kept** (owner brief prefers a standard engine), pinned, local, with its keyboard handling and transitions disabled; project code owns input. If it fights the remote in S2, drop to a ~100-line stepper and record it in DECISIONS.
- S3 hosting on **ANU, LAN-only, private** (`<root>\`, checksum-verified portable Caddy, own startup task, subnet-limited firewall rule, noindex). `deploy.ps1 -DryRun`: validate content, copy `dist/` to `site/`, keep one `site.prev`, health-check the served lesson. `Cache-Control: no-cache` on catalog/lesson JSON so edits need no reinstall. Owner workflow = ask an agent in chat; agent writes lesson JSON, previews, deploys.
- S4 photo viewer: `import-photos` (bounded size, EXIF orientation, deterministic order, manifest; re-encode strips metadata; originals untouched; albums gitignored); albums in the picker; manual navigation. Real-photo acceptance stays pending until a source folder is named.
- Validation: independent `validator`, functional only, on the family TV, agent-eye snapshots as evidence (picker, lesson, boundaries, video, album, host-down fallback and retry, lesson edit with no reinstall). Baseline: capability absent (README-only).
- Tests: `content.test.mjs` (schema, relative-path-only media), `input.test.mjs`, sideload dry-run immutability.
- Docs: README (commands, chat-to-lesson workflow), STRUCTURE.md, GOTCHAS (Developer Mode, cert expiry, DHCP, codecs), others as stubs.

**Cut**
- Shell-iframe + `bridge.js` + heartbeat (no evidence mid-session host loss matters). Staged release dirs / auto rollback (one `site.prev` instead). Separate metadata-strip step (re-encode does it). Deep path-traversal test matrix.

**Deferred (to Docket)**
- Parents' TV install and checks. Media-key registration. Photo auto-advance. DUID/MAC resolver (IP + model check for now). Playwright suite. Numeric latency targets (3 timed runs, 60 fps camera, <200 ms): reported as "numeric timing unmeasured". Cloudflare Access, themes, Markdown, transcoding.

**Owner-ask rows:** unchanged. Row 1 -> S1-S3 on the family TV. Row 2 -> S2-S4, content-file authoring, photo mode.

---

## Owner asks (verbatim)

| # | Owner's words (verbatim, with source) | Slice | Real-data acceptance check | Status |
|---|---|---|---|---|
| 1 | “Can I side load an app onto the Family TV that would basically treat it as a presenter PowerPoint presentation through a an HTML website that we host” — owner, 2026-12-06 brief | S1–S3 | Launch the installed app on UN65CU8000BXZA and present the actual hosted lesson using its remote. | kept |
| 2 | “i want to build custom education powerpoints and use it to teach children various subjects, possibly for other things like viewing pictures or whatever thats why i asked for html its versatile” — owner, 2026-12-06 brief | S2–S4 | An agent-authored, ready-to-teach lesson and an album of actual household photographs both work on the TVs; changing content requires no application-code edit. | kept |
| 3 | “Go with the Samsung certificate: prepare a one-time Samsung account sign-in step for a certificate tied to the family-room TV, then sideload the Lessons app as planned. Flag the yearly renewal date in Docket.” — owner, 2026-12-06 18:29 CT (choice card, via Skippy) | S1 (family-TV install) | Lessons app installs and launches on UN65CU8000BXZA signed with the Samsung cert; renewal-date Docket item exists with the real cert expiry. Cert and password in the vault, never in the repo. | kept |
| 4 | “This will need a better logo” — owner, 2026-12-06 18:46 CT (with a photo of the plain yellow tile in My Apps, via Skippy) | S1 (app icon) | A designed icon (bold, readable at TV distance, kid-friendly, fits the rounded tile) shows in My Apps on the family TV; owner picks from 2-3 options first. | kept |
| 5 | Owner, voice-typed, 2026-12-06 18:48 CT (relayed by Skippy): wants the education app broken up into sections, starting with "Alphabet and Numbers" and "Lessons"; sections defined in catalog content so more can be added by editing the catalog; up/down between sections, left/right within one; seed an Alphabet set (A-Z, one letter per slide with a picture word) and a Numbers set (1-10). | S2 (picker/catalog) | Family TV picker shows the two sections; remote up/down/left/right moves as described; Alphabet and Numbers lessons play on the TV; a new section can be added by editing catalog.json only. | kept |
| 6 | “I need a sex education one as well broken up by section” — owner, 2026-12-06 18:50 CT (relayed by Skippy), for the kids, ages "7 to 17"; age bands 7-9 / 10-12 / 13-17; medically accurate, age-appropriate, respectful and plain; sources cited per lesson; every lesson reviewed by the owner before publishing; per-band parent-PIN lock; diagrams not photos. | docs/plans/health-education.md | Outline approved by owner; each lesson owner-approved before it is published; locked bands hidden on the TV until the PIN is entered; sources in lesson metadata. | kept |

## Goal

Deliver a private, LAN-hosted HTML presenter with a sideloaded Samsung TV launcher, remote-controlled lesson picker, educational lessons, and photo slideshows. Prove the smallest vertical slice on the family TV first, then complete media/photo support and verify the parents’ TV.

Diagnosis: none (new prototype; no reported defect or existing implementation).

## Placement

The repository contains a README and Docket configuration, with no application code or existing callers. `CLAUDE.md`, `STRUCTURE.md`, architecture, gotchas, and decisions documents are absent. No extraction is initially needed; keep new code files below approximately 800 lines.

Use vanilla JavaScript and a pinned reveal.js dependency, bundled for the older TV. Reveal supplies slide lifecycle, sizing, and slideshow behavior; project code owns content loading, picker navigation, and remote semantics. This avoids building a presentation engine while keeping the application small. Disable Reveal’s competing keyboard handlers and transitions for predictable remote behavior. See [Reveal configuration](https://revealjs.com/config/) and [auto-slide support](https://revealjs.com/auto-slide/).

| File or path | Responsibility and placement |
|---|---|
| `package.json`, `package-lock.json`, `.gitignore` | Reproducible dependencies and commands; exclude build output, logs, private albums, certificates, and credentials. |
| `src/web/index.html`, `src/web/main.js` | Browser entry and composition of picker, content loader, and presenter. |
| `src/web/picker.js` | Lesson/album selection, visible focus, and return-to-home state. |
| `src/web/presenter.js` | Reveal adapter and presentation lifecycle; no filesystem or Tizen operations. |
| `src/web/media.js` | Video playback, failure messages, pause-on-leave, and playback cleanup. |
| `src/web/theme.css` | Television typography, focus indicators, safe margins, and viewport scaling. |
| `src/content/lesson.js` | Shared lesson validation and safe media-path rules, used by build and browser. |
| `src/input/commands.js` | Shared key-to-command mapping and navigation semantics. |
| `src/transport/bridge.js` | Narrow packaged-shell/hosted-frame message contract and readiness protocol. |
| `src/tizen/index.html`, `src/tizen/shell.js`, `src/tizen/shell.css` | Packaged fullscreen frame, local fallback screen, input ownership, retry, and host readiness monitoring. |
| `src/tizen/config.xml`, `src/tizen/icon.png` | App identity, local startup file, TV profile, minimum privileges, and launcher asset. |
| `src/build/build.mjs` | Produce hosted assets and the unsigned wrapper directory; generate bundled URL configuration from deployment settings. |
| `src/content/import-photos.mjs` | Turn a local image folder into a validated album and web-ready media copies. |
| `config/deployment.local.json`, `config/tvs.local.json` | Host origin and nonsecret deployment settings; named TVs with DUID/MAC identity and current IP hints. |
| `content/catalog.json`, `content/lessons/counting-and-shapes/lesson.json`, adjacent `media/` | Agent-authored teaching content independent of runtime code. Catalog lists lessons and albums. |
| `content/albums/` | Locally generated household albums; private contents excluded from git by default. |
| `scripts/content/preview.ps1`, `scripts/content/import-photos.ps1` | Logged authoring entry points. Preview serves the built artifact on localhost. |
| `scripts/hosting/deploy.ps1`, `scripts/hosting/Caddyfile.template` | Isolated ANU static hosting, installation/update of its own startup task, deployment, health check, and rollback. |
| `scripts/tizen/sideload.ps1`, `scripts/tizen/resolve-target.ps1` | Prepare/sign/install/run stages and identity-checked selection of the ready SDB target. |
| `tests/content.test.mjs`, `tests/input.test.mjs`, `tests/presenter.spec.mjs`, `tests/sideload.test.ps1` | Content, navigation, browser integration, and deployment-script checks. |
| `README.md`, `STRUCTURE.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/FEATURES.md`, `docs/GOTCHAS.md` | Operational commands, layout contract, architecture, decisions, supported behavior, and recovery limitations. |

Build output belongs in ignored `dist/`; Tizen tooling, certificates, passwords, and signed packages belong in a dedicated directory outside the checkout. Do not modify the Jellyfin or tv-tuneup repositories.

**Hosting choice**

| Option | Assessment |
|---|---|
| Valhalla | Authoring and preview host. Its intermittent availability makes it unsuitable as the default lesson server. |
| **ANU — recommended** | Always on, established TV-to-LAN connectivity, and an explicit isolation policy. Use `<root>\`. |
| Folkvangr | Viable fallback: existing documentation identifies an always-on Windows host at `<other-host-ip>`, reached by SSH/SCP. It already carries household AI/voice services and uses Wi-Fi. |
| Cloudflare Pages | Useful later for off-LAN use, but private delivery requires verified Access protection for every deployment hostname and a workable TV authentication flow. The public `dirtyredz.com` deployment is not a private-hosting template. |

Serve ANU over LAN HTTP on a verified free port, provisionally `8097`. Bind its LAN interface and restrict the project’s firewall rule to the household subnet. No public tunnel, router forwarding, telemetry, external fonts, CDN dependencies, or third-party embeds. Add `noindex` as defense in depth; network isolation provides privacy.

Use a checksum-verified portable Caddy binary and a project-specific hidden startup task with restart behavior and logs. Do not change machine PATH, Plex, `E:\`, `C:\ProgramData\CommandDeckCI`, `cd-ci`, or existing services. The tradeoff is dependence on one LAN host and unencrypted access within the trusted household network.

## Sequence

1. **S1 — essential: establish the deployable TV skeleton.**

   Follow the Docket workflow before implementation: filtered inspection, `docket guide` before the first item mutation, claim the worktree’s item, and release it when finished. Do not treat open notes as authoritative requirements.

   Build a packaged local shell displaying a minimal hosted readiness page. Keep Tizen API calls in the shell: hosted pages and remote iframes do not have equivalent Tizen API access. This boundary also preserves the fallback screen when the server is unavailable. See [Samsung hosted application limitations](https://developer.samsung.com/smarttv/develop/faq/hosted-applications.html?device=htv).

   Generate the shell’s URL configuration from `config/deployment.local.json`; do not bury an IP literal in application logic. Permit only that origin in package network policy and CSP. Declare internet and TV input privileges, local startup content, TV profile, and stable application identity. URL-origin changes require rebuilding/re-signing the wrapper; ordinary lesson updates do not. See [Samsung application configuration](https://developer.samsung.com/smarttv/develop/guides/fundamentals/configuring-tv-applications.html).

   Adapt the Jellyfin Prepare/Install workflow with a separate author certificate, profile, package ID, and scratch directory. Preserve the author identity for upgrades. `Prepare` builds and signs the project’s own package; rebuilding removes obsolete signatures before re-signing.

   Resolve each TV by DUID/MAC before SDB connection. Treat `.151` and `.155` as hints. After `sdb connect <resolved-ip>:26101`, derive the CLI target from the ready device’s model-name row; do not pass the IP/port as `tizen -t`.

   Perform the family-TV certificate/install compatibility check early. Parents’ successful generic-certificate Jellyfin install is evidence for that TV only.

   **Unavoidable prerequisite:** if family-TV Developer Mode is off, Apps → `1 2 3 4 5` → Developer Mode On → Valhalla’s LAN IP → actual restart. Standby is insufficient. Attempt supported automation with existing access; otherwise this is the explicitly flagged physical TV step.

   Acceptance: the installed family-TV shell displays the hosted readiness page and shows a local, remote-operable fallback when the endpoint is unavailable.

2. **S2 — essential: complete one teaching lesson end to end.**

   Add a catalog, a visible-focus home screen, and one ready-to-teach counting/shapes lesson. Assume ages 5–7 initially. Use JSON with version, ID, title, and typed slides containing text, image, or video references; allow no arbitrary executable HTML. Keep media beside the lesson.

   Bundle Reveal and application code locally. Target Chromium 69 syntax and compatible CSS, including dependency output; do not assume transpilation supplies missing browser APIs. Samsung documents Chromium M69 for 2020 TVs and M94 for 2023 TVs. Both physical sets remain acceptance targets. See [Samsung web engine specifications](https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html).

   Use a 1920×1080 logical stage with proportional viewport scaling, readable text, safe margins, and uncropped images. Verify the actual app viewport on both UHD televisions; do not claim native 4K rendering merely because the panel is 4K.

   Establish these controls:

   - Picker: arrows move focus; OK opens the selection.
   - Lesson: Right/Down/OK advance; Left/Up/Return go back.
   - Return on the first slide returns to the picker; Return at the picker stays there.
   - The last slide remains visible with a clear completion state.
   - Provide an explicit Exit choice; preserve system Home/Exit behavior.

   Handle arrow codes `37–40`, OK `13`, and Return `10009`, with Escape for desktop preview. Register supported media keys in the packaged shell; basic navigation keys do not require registration. See [Samsung remote control](https://developer.samsung.com/smarttv/develop/guides/user-interaction/remote-control.html).

   Keep input focus in the shell during packaged playback and forward semantic commands to the hosted presenter. Prevent duplicate dispatch from Reveal, iframe focus, or key repeat. Validate message source, allowed origin where available, and message shape; the hosted child must account explicitly for the packaged parent’s opaque origin.

   Use an application-ready handshake rather than iframe `load` as proof of success. Show the local fallback after five seconds without readiness, with OK to retry. Detect a lost hosted runtime through a lightweight heartbeat; avoid a general RPC framework.

   Acceptance: launch from the TV app launcher, choose the actual lesson, navigate its entire contents, return to the picker, and repeat without accidental app exit.

3. **S3 — essential: make hosting and lesson updates repeatable.**

   Deploy validated static releases beneath `<root>\releases\`. Stage a complete release, check its catalog and referenced files, switch the server configuration to that release, and health-check the actual served lesson. Preserve the previous release for rollback.

   A failed deployment must leave or restore the previous usable release. Use versioned assets and revalidated catalog/lesson responses so lesson changes do not require reinstalling the TV application.

   All PowerShell entry points accept `-DryRun`, log their actions without secrets, return meaningful exit codes, and end with `OK` or `FAILED`. Dry-run must perform no downloads, writes, device actions, task registration, or deployment.

   Document the owner workflow: ask an agent in chat → agent writes/updates lesson JSON and media → agent validates and previews → agent deploys. No owner coding, portal operation, or routine approval step.

   Acceptance: edit the real lesson’s title or slide content, deploy it, and see the update on both TVs without rebuilding the wrapper. Confirm the app works while Valhalla is unavailable.

4. **S4 — essential: finish video, photographs, and second-TV acceptance.**

   Add HTML video using a conservative initial delivery format: MP4 containing H.264 video and AAC audio, at up to 1080p. Verify playback on each actual model; container extension alone does not prove codec compatibility. Samsung’s capabilities vary by platform and model. See [Samsung media specifications](https://developer.samsung.com/smarttv/develop/specifications/media-specifications.html?device=htv).

   Attempt playback on slide entry and handle rejection visibly. Preserve OK as next-slide navigation; use media Play/Pause for playback, with a visible remote-selectable Play action when needed. Register Play/Pause `10252`, Play `415`, Pause `19`, and Stop `413` when supported. Pause outgoing video and release playback resources on leaving the lesson. Do not promise audible autoplay; Reveal also documents browser autoplay restrictions. See [Reveal media behavior](https://revealjs.com/media/).

   Import an actual household photo folder into a normal album manifest. Apply deterministic ordering, orientation correction, bounded image dimensions, and metadata removal to deployment copies while preserving originals. The static browser consumes the generated manifest; it does not enumerate server directories.

   Photo slideshows default to manual navigation. Optional auto-advance is an album setting in seconds; manual navigation pauses it, Play/Pause toggles it, and leaving the album cancels its timer. Reuse the existing presenter.

   Install and validate the same package on the parents’ TV using its separate identity. Run the complete navigation, media, failure/recovery, and scaling checks on both sets.

   Acceptance: real photographs display in order, auto-advance can be stopped, actual video plays with working controls, and both TVs recover from host loss without trapping the user.

5. **S5 — optional: enhancements after acceptance.**

   Cloudflare Access hosting, richer themes, Markdown ingestion, and automatic media transcoding may follow independently.

   Out of scope: PowerPoint file import/export, browser-based authoring, learner accounts, grading, cloud photo synchronization, offline lesson caching, native 4K video guarantees, and Samsung Store publication.

## Tests

- `tests/content.test.mjs`: valid shipped lesson, malformed schema, duplicate IDs, missing media, path traversal/external URLs, and deterministic photo ordering.
- `tests/input.test.mjs`: picker versus lesson mappings, first/last-slide boundaries, Return consumption, repeat suppression, and media-key behavior.
- `tests/presenter.spec.mjs`: picker-to-lesson flow, shell/frame handshake, invalid messages, video autoplay rejection, media cleanup, photo timer cancellation, unavailable host, retry, and successful recovery.
- `tests/sideload.test.ps1`: both stages’ dry-run immutability, protected-path rejection, DUID mismatch, unready/multiple SDB devices, model-target parsing, precise certificate-error handling, and exit codes.

Mocks may verify failure branches, but they cannot establish TV acceptance. Desktop tests cannot establish Tizen compatibility or perceived latency.

Do not copy the existing Jellyfin script’s broad certificate-error matching blindly; match known certificate/permit failures without classifying unrelated output as certificate rejection.

## Verification

No build, test, installation, or deployment has been performed during planning. The repository has no documented build commands yet; implement and document these entry points:

| Purpose | Command |
|---|---|
| Install pinned dependencies | `npm ci` |
| Validate content and run automated checks | `npm test` |
| Produce hosted and wrapper output | `npm run build` |
| Preview locally | `powershell -File scripts/content/preview.ps1` |
| Check deployment without mutation | `powershell -File scripts/hosting/deploy.ps1 -DryRun` |
| Deploy to ANU | `powershell -File scripts/hosting/deploy.ps1` |
| Check package preparation | `powershell -File scripts/tizen/sideload.ps1 -Stage Prepare -DryRun` |
| Build/sign package | `powershell -File scripts/tizen/sideload.ps1 -Stage Prepare` |
| Check target installation | `powershell -File scripts/tizen/sideload.ps1 -Stage Install -Tv familyroom -DryRun` |
| Install/run on each TV | `powershell -File scripts/tizen/sideload.ps1 -Stage Install -Tv familyroom`, then repeat with `-Tv parents` |
| Check tracked work before pushing | `dk check` |

Use the existing tv-tuneup CLI for remote commands and identity discovery rather than creating another websocket client. Preserve client name `TV Tuneup` and existing token lookup; never expose tokens in logs. Launch through Tizen tooling or visible launcher navigation because tv-tuneup documents unreliable websocket app listing/launching.

Confirm on each television: legibility, focus, all navigation boundaries, video/audio, photo orientation, host-down fallback, recovery, content updates, and behavior after a TV restart. Confirm ANU’s listener and firewall remain LAN-only and that existing services remain healthy.

## Validation

- **Claim:** Both household TVs can present the actual hosted teaching lesson and household photo album using their remotes, with responsive launch and slide navigation.
- **Metric:** Functional pass/fail; launcher activation to interactive picker in milliseconds; lesson selection to fully rendered first slide in milliseconds; next-slide input to stable visible slide in milliseconds.
- **Method:** Independent `validator`, using `the validator agent definition`, records SHA, package hash, content hashes, TV identity, firmware if available, network conditions, and evidence paths. The implementer installs the candidate; the validator independently observes and operates it. Use the exact deployed teaching lesson and actual household album, never synthetic load fixtures or implementer-supplied timing results.
  
  For each TV, start with the app closed. Capture its launcher and activate the app; select the lesson; traverse ten slide changes, returning through the deck if necessary; exercise Return at the first slide and picker. Play the actual video and traverse the photo album with auto-advance enabled and paused. Test host failure against an isolated validation endpoint, restore it, and retry without reinstalling.

  Use `node src/camera/snapshot.mjs shot` from `~/projects/agent-eye` for visible-state evidence, using its current configuration. Snapshot before every OK/ENTER and after menu-opening actions. Use existing tv-tuneup commands in small batches.

  For latency, record continuous video at at least 60 fps containing both the physical input actuation and the TV screen. Count frames from actuation to the defined visible result and report frame-rate uncertainty. Still photographs, websocket acknowledgements, browser timing logs, and subjective impressions do not establish input-to-display latency. Owner observation may establish visible behavior when camera access is unavailable; numerical timing remains unmeasured.
- **Runs:** Three complete timed runs per implemented SHA on each TV; one deterministic functional sequence per SHA on each TV. Before implementation, record that the README-only baseline lacks the capability.
- **Target:** Functional checks pass on both TVs; median launch-to-picker and selection-to-first-slide each below 3,000 ms; every measured next-slide transition, including timing uncertainty, below 200 ms.
- **Baseline:** pending.

This is a new capability with absolute performance targets, not a measured speed improvement over existing code. The orchestrator must record unavailable baseline timings as not applicable, not zero. Its validator dispatch must explicitly carry this real-TV method; default desktop/fake-data validation cannot establish these claims. Missing TV access, real album data, or adequate timing capture produces an incomplete or INCONCLUSIVE result for the affected check.

## Docs

- `README.md`: quickstart, chat-to-lesson workflow, preview/deployment commands, and explicit prototype status.
- `STRUCTURE.md`: enforced `## Layout` bullets describing the source responsibilities and generated/private directories.
- `docs/ARCHITECTURE.md`: packaged shell → hosted presenter → content/media boundary and command bridge.
- `docs/DECISIONS.md`: ANU LAN hosting, Reveal adoption, JSON content, Chromium 69 compatibility floor, and configuration/re-sign tradeoff.
- `docs/FEATURES.md`: supported controls, lesson types, photo slideshow behavior, and tested TV matrix.
- `docs/GOTCHAS.md`: Developer Mode, DHCP identity, certificate retention/expiry, firmware recovery, autoplay/codecs, and camera measurement limits.

Record these reference discrepancies without changing neighboring repositories:

- `tv-tuneup/docs/TV-CONTROL.md` says the parents’ TV is unpaired; `config/tvs.local.json` says `paired: true`. Revalidate existing access rather than scheduling a new approval.
- `machines.md` omits Folkvangr; its host facts come from `local-llm/README.md`.
- Jellyfin’s documented successful sideload applies to the parents’ TV, not yet the family TV.

## Open questions / assumptions

- **Output limitation:** this session is read-only. The plan is supplied here for the orchestrator to save as `docs/plans/tv-presenter.md`; no plan or handoff file was written.
- **Lesson scope:** assume ages 5–7 and a short counting/shapes lesson. Agents write the content. This is a concrete first lesson, not a restriction on future subjects.
- **Real photographs:** the brief supplies no album path. Locate an already-authorized household photo source through available context; if none exists, the source path is required input. Keep photo acceptance pending rather than substituting generated pictures.
- **Certificates:** generic Tizen signing is the first route because it worked for the parents’ TV. If the family TV requires Samsung-specific certification, use an already available valid profile and permits where possible. New Samsung-account authentication would conflict with the no-owner-authorization constraint and must be reported as a blocker, not silently added to the workflow. Samsung documents account and DUID prerequisites for its certificate route. See [Samsung certificate creation](https://developer.samsung.com/smarttv/develop/tools/additional-tools/vscode/creating-certificates.html).
- **Longevity:** inspect actual certificate expiry dates and document renewal/re-signing. Preserve the author identity. Firmware updates may remove the app or reset Developer Mode; do not promise permanent installation or automatic recovery from a physical Developer Mode requirement.
- **Remote access:** reuse existing pairing. Revoked tokens may block agent-driven TV verification; do not create another client identity or assume an authorization prompt can be bypassed.
- **Hosting authorization:** the brief’s explicit hosting scope and “no owner authorization steps” govern this task; do not introduce the older generic first-use ANU approval gate.
- **Prototype success:** a desktop demonstration or successful `.wgt` installation alone is insufficient. Completion requires the actual family-TV lesson demonstration, followed by the remaining essential media/photo and parents-TV checks.
### Owner waiver (2026-12-06, relayed by Skippy)
Owner said (verbatim): "Phone will not be needed for every check, bypass that check". Effect: the agent-eye camera check is no longer required for routine checks; the validator may check the hosted site in a browser at the TV's 1920x1080 viewport instead. Numeric input-to-display latency stays "unmeasured".
