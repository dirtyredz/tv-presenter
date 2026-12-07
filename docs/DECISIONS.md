# Decisions

- **2026-12-06 Host on ANU, LAN only.** Always-on box; Caddy 2.11.9 portable (zip SHA-512 pinned in `config/deployment.local.json`) under `<root>`, bound to <build-host-ip>:8097, firewall rule limited to <lan-subnet>, hidden SYSTEM startup task at BelowNormal. Tradeoff: one host, plain HTTP inside the home network.
- **2026-12-06 Launcher redirects, no iframe bridge.** The packaged page probes the origin and `location.replace`s to it, so the hosted page owns keys directly (Return 10009 proven by `keytest.html`). Origin changes need a re-signed launcher; lesson and app changes do not.
- **2026-12-06 reveal.js 6.0.2, pinned and local.** Used for slide lifecycle and 1920x1080 scaling only; its keyboard, touch, hash, controls and transitions are off and `src/input/commands.js` owns navigation. Its dist parses as ES2018; fallback if it ever fights the remote is a ~100-line stepper.
- **2026-12-06 ES2018 floor, no transpiler.** Tizen 2020 = Chromium 69. The site build parses every shipped script with acorn at ES2018 and fails otherwise. Avoid post-69 APIs (optional chaining, `??`, `Object.fromEntries`, `globalThis`).
- **2026-12-06 Lessons are JSON data.** Typed slides (text, image, video), allow-listed fields, relative media paths only, rendered with `textContent`. Only files referenced by the catalog and lessons are published.
- **2026-12-06 Video OK toggles playback.** On video slides OK pauses/plays (plan's Chosen scope); Right/Down still advance. Elsewhere OK advances.
- **2026-12-06 End slide.** A generated "The End" slide closes every lesson; Right stays there, OK returns to the picker.
- **2026-12-06 Revalidate app code too.** Caddy sends `Cache-Control: no-cache` on JSON and also on HTML/JS/CSS so a deploy reaches the TV without stale cached code (ETag keeps it cheap). Media keeps default caching.
- **2026-12-06 Samsung DUID certificate for the 2023 TV.** The generic Tizen cert fails there ("Invalid certificate chain", install exit 3). `sideload.ps1` now signs with the Apps2Samsung CLI (pinned v3.3.1, sha256 checked) by default; `-Signer tizen` keeps the old path for the 2020 parents TV.
