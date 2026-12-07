<#
.SYNOPSIS
  Runs ON ANU (copied there and invoked over ssh by deploy.ps1; not an owner entry point, so its dry run
  is deploy.ps1 -DryRun). Installs what deploy.ps1 uploaded to <Root>\incoming and keeps the
  tv-presenter Caddy host running.

.DESCRIPTION
  1. Refuses when the port is held by anything other than this project's caddy.exe.
  2. caddy.exe from incoming (if uploaded) -> <Root>\tools\caddy.exe after its SHA-256 matches -CaddySha256.
  3. site.zip -> site.new, then site -> site.prev (one kept), site.new -> site.
  4. Firewall rule "tv-presenter-caddy": inbound TCP <Port> from <Subnet> only, for this caddy.exe only.
  5. Hidden startup task "tv-presenter-caddy" (SYSTEM, BelowNormal, restart on failure); restarted when
     caddy.exe or the Caddyfile changed or it is not listening.
  Touches only <Root> (the root passed in), its own task and its own firewall rule.
  Prints "HOST OK" at the end; any failure throws (non-zero exit).
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)][string]$Root,
  [Parameter(Mandatory)][int]$Port,
  [Parameter(Mandatory)][string]$Subnet,
  [Parameter(Mandatory)][string]$CaddySha256
)
Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'
$name = 'tv-presenter-caddy'
$incoming = Join-Path $Root 'incoming'
$caddy = Join-Path $Root 'tools\caddy.exe'
$caddyfile = Join-Path $Root 'Caddyfile'
$site = Join-Path $Root 'site'
$logDir = Join-Path $Root 'logs'
$log = Join-Path $logDir 'host-anu.log'
foreach ($d in @('tools', 'logs')) { New-Item -ItemType Directory -Path (Join-Path $Root $d) -Force | Out-Null }
Set-Content -LiteralPath (Join-Path $Root 'README.md') -Encoding UTF8 -Value @"
# tv-presenter-ci (owned by the tv-presenter repo)

LAN-only static host for the family TV lesson presenter: http://<ANU LAN IP>:$Port/
Managed by tv-presenter ``scripts/hosting/deploy.ps1`` (run from Valhalla); do not edit by hand.

- site\        served files (current deploy); site.prev\ = the deploy before it
- tools\caddy.exe  portable Caddy, SHA-256 checked on every deploy
- Caddyfile    rendered from scripts/hosting/Caddyfile.template
- logs\        caddy.log, access.log (rolled) and host-anu.log
- Task Scheduler: "$name" (SYSTEM, at startup, hidden, BelowNormal, restarts on failure)
- Firewall: "$name" inbound TCP $Port from $Subnet only

Remove: Unregister-ScheduledTask $name; Remove-NetFirewallRule -DisplayName $name; stop caddy.exe from tools\; delete this folder.
"@

function Say([string]$Text) {
  $line = '{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Text
  Write-Output $line
  Add-Content -LiteralPath $log -Value $line -Encoding UTF8
}

function Get-OurCaddy {
  @(Get-CimInstance Win32_Process -Filter "Name='caddy.exe'" | Where-Object { $_.ExecutablePath -eq $caddy })
}

# 1. Port ownership
$listeners = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
foreach ($l in $listeners) {
  $proc = Get-CimInstance Win32_Process -Filter "ProcessId=$($l.OwningProcess)"
  if (-not $proc -or $proc.ExecutablePath -ne $caddy) {
    throw "port $Port is in use by pid $($l.OwningProcess) ($(if ($proc) { $proc.ExecutablePath } else { 'unknown' })); refusing"
  }
}
Say "port ${Port}: $(if ($listeners.Count) { 'held by our caddy' } else { 'free' })"

$restart = $false

# 2. Caddy binary
$newCaddy = Join-Path $incoming 'caddy.exe'
if (Test-Path -LiteralPath $newCaddy) {
  $hash = (Get-FileHash -LiteralPath $newCaddy -Algorithm SHA256).Hash
  if ($hash -ne $CaddySha256) { throw "uploaded caddy.exe SHA-256 $hash does not match expected $CaddySha256" }
  foreach ($p in Get-OurCaddy) { Stop-Process -Id $p.ProcessId -Force }
  Move-Item -LiteralPath $newCaddy -Destination $caddy -Force
  Say "installed caddy.exe ($hash)"
  $restart = $true
}
if (-not (Test-Path -LiteralPath $caddy)) { throw "no caddy.exe at $caddy" }
$have = (Get-FileHash -LiteralPath $caddy -Algorithm SHA256).Hash
if ($have -ne $CaddySha256) { throw "installed caddy.exe SHA-256 $have does not match expected $CaddySha256" }

# Caddyfile
$newConf = Join-Path $incoming 'Caddyfile'
if (Test-Path -LiteralPath $newConf) {
  $changed = -not (Test-Path -LiteralPath $caddyfile) -or
    ((Get-FileHash -LiteralPath $newConf).Hash -ne (Get-FileHash -LiteralPath $caddyfile).Hash)
  Move-Item -LiteralPath $newConf -Destination $caddyfile -Force
  if ($changed) { Say 'Caddyfile changed'; $restart = $true }
}
$ErrorActionPreference = 'Continue'   # caddy logs to stderr; PowerShell 5.1 would turn that into errors
$out = & $caddy validate --config $caddyfile --adapter caddyfile 2>&1 | ForEach-Object { [string]$_ }
$code = $LASTEXITCODE
$ErrorActionPreference = 'Stop'
if ($code -ne 0) { throw "caddy validate failed: $($out -join ' ')" }
Say 'Caddyfile valid'

# 3. Site swap (keep one previous copy)
$zip = Join-Path $incoming 'site.zip'
if (Test-Path -LiteralPath $zip) {
  $staged = Join-Path $Root 'site.new'
  $prev = Join-Path $Root 'site.prev'
  if (Test-Path -LiteralPath $staged) { Remove-Item -LiteralPath $staged -Recurse -Force }
  Expand-Archive -LiteralPath $zip -DestinationPath $staged
  foreach ($must in @('index.html', 'catalog.json')) {
    if (-not (Test-Path -LiteralPath (Join-Path $staged $must))) { throw "staged site is missing $must" }
  }
  if (Test-Path -LiteralPath $prev) { Remove-Item -LiteralPath $prev -Recurse -Force }
  if (Test-Path -LiteralPath $site) { Rename-Item -LiteralPath $site -NewName 'site.prev' }
  Rename-Item -LiteralPath $staged -NewName 'site'
  Remove-Item -LiteralPath $zip -Force
  Say 'site swapped (previous kept in site.prev)'
}
if (-not (Test-Path -LiteralPath (Join-Path $site 'index.html'))) { throw "no site at $site" }

# 4. Firewall: LAN subnet only, this program and port only
Get-NetFirewallRule -DisplayName $name -ErrorAction SilentlyContinue | Remove-NetFirewallRule
New-NetFirewallRule -DisplayName $name -Description 'tv-presenter LAN static host (root set by deploy.ps1)' `
  -Direction Inbound -Action Allow -Protocol TCP -LocalPort $Port -RemoteAddress $Subnet -Program $caddy -Profile Any | Out-Null
Say "firewall rule ${name}: TCP $Port from $Subnet"

# 5. Startup task
$action = New-ScheduledTaskAction -Execute $caddy -Argument "run --config `"$caddyfile`" --adapter caddyfile" -WorkingDirectory $Root
$trigger = New-ScheduledTaskTrigger -AtStartup
$settings = New-ScheduledTaskSettingsSet -Hidden -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
  -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -Priority 7 -MultipleInstances IgnoreNew
$principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings -Principal $principal `
  -Description 'tv-presenter LAN static host (Caddy) serving the site folder under the root' -Force | Out-Null
Say "startup task $name registered"

$running = @(Get-OurCaddy).Count -gt 0
if ($restart -or -not $running) {
  Stop-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
  foreach ($p in Get-OurCaddy) { Stop-Process -Id $p.ProcessId -Force }
  Start-ScheduledTask -TaskName $name
  $deadline = (Get-Date).AddSeconds(15)
  while ((Get-Date) -lt $deadline -and -not (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)) {
    Start-Sleep -Milliseconds 500
  }
  if (-not (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)) {
    throw "caddy did not start listening on $Port; see $logDir\caddy.log"
  }
  Say 'caddy (re)started'
} else {
  Say 'caddy already running; site files are served live'
}
$p = Get-OurCaddy | Select-Object -First 1
Say "caddy pid $($p.ProcessId) priority $((Get-Process -Id $p.ProcessId).PriorityClass)"
Say 'HOST OK'
