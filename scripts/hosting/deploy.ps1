<#
.SYNOPSIS
  Validates, builds and deploys the hosted presenter (dist\site) to ANU's LAN-only Caddy host, then health-checks it.

.DESCRIPTION
  Settings come from config\deployment.local.json (copy of deployment.example.json; origin, hosting.*). Steps:
    1. npm test (content + input checks), then node src\build\build.mjs site -> dist\site.
    2. Portable Caddy (pinned version, zip SHA-512 pinned in config) cached in <repo>\.tmp\caddy; downloads are untrusted data.
    3. Upload to <root>\incoming on ANU over ssh/scp: site.zip, rendered Caddyfile, host-anu.ps1, and caddy.exe
       only when ANU's copy is missing or differs.
    4. Run host-anu.ps1 on ANU: port check, site swap (one site.prev kept), LAN-subnet firewall rule, hidden startup task.
    5. From this PC: GET /, /catalog.json and every lesson.json; JSON must carry Cache-Control: no-cache and match dist\site.
  Never touches Plex, E:\, C:\ProgramData\CommandDeckCI, the cd-ci account or the machine PATH (everything lives in <root>).

  Log: <repo>\.tmp\owner-runs\deploy-<stamp>-<pid>.log. Exit codes: 0 done (or dry run), 1 prerequisite missing, 2 step failed.

.PARAMETER DryRun
  Print the plan; test, build, download, upload and change nothing.
#>
[CmdletBinding()]
param([switch]$DryRun)
Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\owner\owner-run.ps1')
. (Join-Path $PSScriptRoot '..\owner\local-config.ps1')
Initialize-OwnerRun 'deploy'

$cfg = Read-LocalConfig 'deployment'
$hosting = $cfg.hosting
$origin = $cfg.origin.TrimEnd('/')
$uri = [Uri]$origin
$port = $uri.Port
$bind = $uri.Host
$root = $hosting.root
$rootFwd = $root.Replace('\', '/')
$sshHost = $hosting.sshHost
$site = Join-Path $script:RepoRoot 'dist\site'
$stage = Join-Path $script:RepoRoot '.tmp\deploy'
$caddyCache = Join-Path $script:RepoRoot ".tmp\caddy\$($hosting.caddyVersion)"
$caddyZipUrl = "https://github.com/caddyserver/caddy/releases/download/v$($hosting.caddyVersion)/caddy_$($hosting.caddyVersion)_windows_amd64.zip"
$mode = if ($DryRun) { 'dry run' } else { 'execute' }
Write-Log "Deploy presenter to $sshHost ($root) serving $origin from subnet $($hosting.subnet) ($mode)"

function Step([string]$Text) { Write-Log "STEP: $Text" }
function Fail([string]$Text) { Complete-OwnerRun 2 $Text }
function Run([string]$Exe, [string[]]$Arguments) {
  $code = Invoke-Native $Exe $Arguments
  if ($code -ne 0) { Fail "$([IO.Path]::GetFileName($Exe)) $($Arguments -join ' ') failed (exit $code)" }
}

if ($DryRun) {
  Write-Log 'DRY RUN: would run npm test, then node src\build\build.mjs site -> dist\site'
  Write-Log "DRY RUN: would ensure Caddy $($hosting.caddyVersion) in $caddyCache (download $caddyZipUrl, verify pinned SHA-512)"
  Write-Log "DRY RUN: would zip dist\site and render Caddyfile (bind $bind, port $port, root $rootFwd/site)"
  Write-Log "DRY RUN: would ssh $sshHost and scp site.zip, Caddyfile, host-anu.ps1 (+ caddy.exe if changed) to $root\incoming"
  Write-Log "DRY RUN: would run host-anu.ps1 on $sshHost -Port $port -Subnet $($hosting.subnet): port check, site swap keeping site.prev, firewall rule, startup task tv-presenter-caddy"
  Write-Log "DRY RUN: would GET $origin/, $origin/catalog.json and each lesson.json and check Cache-Control: no-cache"
  Complete-OwnerRun 0
}

$npm = Find-Tool 'npm'; $node = Find-Tool 'node'; $ssh = Find-Tool 'ssh'; $scp = Find-Tool 'scp'
foreach ($t in @(@('npm', $npm), @('node', $node), @('ssh', $ssh), @('scp', $scp))) {
  if (-not $t[1]) { Complete-OwnerRun 1 "$($t[0]) not found on PATH" }
}

Step 'Validate content and input (npm test)'
Run $npm @('test')
Step 'Build dist\site'
Run $node @((Join-Path $script:RepoRoot 'src\build\build.mjs'), 'site')

Step "Ensure Caddy $($hosting.caddyVersion)"
$caddyExe = Join-Path $caddyCache 'caddy.exe'
if (-not (Test-Path -LiteralPath $caddyExe)) {
  $dl = Join-Path $caddyCache 'download'
  New-Item -ItemType Directory -Path $dl -Force | Out-Null
  $zip = Join-Path $dl 'caddy.zip'
  Write-Log "download $caddyZipUrl"
  $ProgressPreference = 'SilentlyContinue'
  Invoke-WebRequest -UseBasicParsing -Uri $caddyZipUrl -OutFile $zip
  $sha = (Get-FileHash -LiteralPath $zip -Algorithm SHA512).Hash
  if ($sha -ne $hosting.caddyZipSha512) { Remove-Item -LiteralPath $zip -Force; Fail "Caddy zip SHA-512 $sha does not match the pinned value" }
  Expand-Archive -LiteralPath $zip -DestinationPath (Join-Path $dl 'x') -Force
  Copy-Item -LiteralPath (Join-Path $dl 'x\caddy.exe') -Destination $caddyExe
  Remove-Item -LiteralPath $dl -Recurse -Force
}
$caddySha256 = (Get-FileHash -LiteralPath $caddyExe -Algorithm SHA256).Hash
Write-Log "caddy.exe SHA-256 $caddySha256"

Step 'Stage upload'
if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
New-Item -ItemType Directory -Path $stage -Force | Out-Null
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory($site, (Join-Path $stage 'site.zip'))
$conf = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'Caddyfile.template') -Raw
$conf = $conf.Replace('__ROOT__', $rootFwd).Replace('__PORT__', [string]$port).Replace('__BIND__', $bind)
[IO.File]::WriteAllText((Join-Path $stage 'Caddyfile'), $conf.Replace("`r`n", "`n"))
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'host-anu.ps1') -Destination $stage

Step "Upload to $sshHost"
$prev = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
$remoteHash = (& $ssh $sshHost "if (Test-Path '$root\tools\caddy.exe') { (Get-FileHash '$root\tools\caddy.exe').Hash } else { 'none' }" 2>$null | Select-Object -Last 1)
$sshCode = $LASTEXITCODE
$ErrorActionPreference = $prev
if ($sshCode -ne 0) { Fail "ssh $sshHost failed (exit $sshCode)" }
Write-Log "ANU caddy.exe: $remoteHash"
Run $ssh @($sshHost, "New-Item -ItemType Directory -Path '$root\incoming' -Force | Out-Null")
$uploads = @('site.zip', 'Caddyfile', 'host-anu.ps1') | ForEach-Object { Join-Path $stage $_ }
if ("$remoteHash".Trim() -ne $caddySha256) { $uploads += $caddyExe }
Run $scp (@('-q') + $uploads + @("${sshHost}:$rootFwd/incoming/"))

Step "Install on $sshHost"
Run $ssh @($sshHost, "powershell -NoProfile -ExecutionPolicy Bypass -File '$root\incoming\host-anu.ps1' -Root '$root' -Port $port -Subnet '$($hosting.subnet)' -CaddySha256 $caddySha256")

Step "Health check $origin"
function Get-Served([string]$Path) {
  try { return Invoke-WebRequest -UseBasicParsing -Uri "$origin/$Path" -TimeoutSec 10 }
  catch { Fail "GET $origin/$Path failed: $($_.Exception.Message)" }
}
$index = Get-Served ''
Write-Log "GET / -> $($index.StatusCode)"
$catalogText = [IO.File]::ReadAllText((Join-Path $site 'catalog.json'))
$catalog = $catalogText | ConvertFrom-Json
# v2: sections[].lessons[]; v1: lessons[]
$entries = if ($catalog.PSObject.Properties['sections']) { @($catalog.sections | ForEach-Object { $_.lessons }) } else { @($catalog.lessons) }
$paths = @('catalog.json') + @($entries | ForEach-Object { "lessons/$($_.id)/lesson.json" })
foreach ($p in $paths) {
  $res = Get-Served $p
  $cache = $res.Headers['Cache-Control']
  Write-Log "GET /$p -> $($res.StatusCode) Cache-Control: $cache"
  if ($cache -ne 'no-cache') { Fail "/$p is missing Cache-Control: no-cache" }
  $local = [IO.File]::ReadAllText((Join-Path $site $p.Replace('/', '\')))
  if ([Text.Encoding]::UTF8.GetString($res.RawContentStream.ToArray()) -ne $local) { Fail "/$p served by ANU differs from dist\site" }
}
Remove-Item -LiteralPath $stage -Recurse -Force
Write-Log "Deployed: $origin/"
Complete-OwnerRun 0
