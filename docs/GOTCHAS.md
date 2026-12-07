# Gotchas

- **Developer Mode (the one physical step per TV):** Apps panel, type 12345 on the remote, switch Developer Mode On, set Host PC IP to this PC (Valhalla), restart the TV. Without it `sdb connect` lists nothing.
- **Certificate expiry (Samsung, yearly):** the Samsung DUID certificate lasts one year. Read the real date with `scripts/tizen/cert.ps1 -Check -Tv familyroom` (exit 1 when not covered or under 30 days left); renew by re-running `cert.ps1` and `-Stage Prepare` + Install. The generic Tizen profile (`-Signer tizen`, parents TV) lives in `%USERPROFILE%	izen-sideload-tvprt`.
- **Samsung sign-in:** use a Samsung password account (not a Google sign-in), run it at Valhalla (the CLI listens for the callback on http://localhost:4794), and turn off Firefox strict tracking protection for the sign-in page, otherwise the callback is blocked. `sign` never waits for a sign-in; it fails and points at `cert.ps1`.
- **DHCP:** TV IPs in `config/tvs.local.json` can move; the Install stage refuses when the model at that IP differs from config. Reserve the addresses on the router.
- **Parents TV (UN43TU7000BXZA, 2020)** took the earlier Jellyfin sideload from the jellyfin repo with the same method; `-Tv parents` reuses it.
- **Shared Tizen Studio:** `%USERPROFILE%\tizen-sideload\studio` (Jellyfin) is only read. The script copies it and repoints `sdk.info` and `tools\.tizen-cli-config`, otherwise the CLI writes the new profile into the shared `studio-data`.
- **Probe:** the wrapper probes the origin with `fetch` in `no-cors` mode; any HTTP response counts as reachable.
- **Hosting health check needs the LAN:** `ssh anu` may route over Tailscale, but `deploy.ps1` checks `http://<build-host-ip>:8097/` directly, so run deploys from Valhalla on the home LAN.
- **PowerShell 5.1 on ANU:** native tools that log to stderr (caddy) fail under `$ErrorActionPreference='Stop'`; `host-anu.ps1` wraps them in `Continue`.
- **Shared modules path:** `src/web/*.js` import `./shared/*.js`, which only exists in the built `dist/site`; preview from `dist/site` (preview.ps1), never open `src/web` directly.
- **Rollback:** `<root>\site.prev` is the previous deploy; swap the folder names back on ANU (no restart needed).
