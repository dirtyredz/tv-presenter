<#
.SYNOPSIS
  Sideloads the Lessons wrapper app onto a Samsung Tizen TV from Valhalla (Samsung DUID certificate via the Apps2Samsung CLI,
  or the generic Tizen certificate for TVs that accept it).

.DESCRIPTION
  Adapted from the jellyfin repo's scripts/tizen/sideload.ps1. Scratch dir outside the repo ($Work, default
  %USERPROFILE%\tizen-sideload-tvp): Apps2Samsung CLI / Tizen Studio CLI, certificates, signed output. Downloads are untrusted data.

  Stage Prepare (no TV changes): build dist\wrapper, then sign -> $Work\out\Lessons.wgt.
    -Signer samsung (default): zip the wrapper to an unsigned .wgt and `apps2samsung-cli sign` it for the TV. Needs the Samsung
      certificate from cert.ps1 (one browser sign-in); fails clearly when the TV is not covered, never waits for a sign-in.
    -Signer tizen: ensure Tizen Studio CLI (copy of %USERPROFILE%\tizen-sideload\studio when present - the source is only
      read - else download the web-cli installer), create author cert + profile TvPresenter, package + sign. The 2023 TV
      rejects this chain; the 2020 parents TV accepts it.
  Stage Install (TV in Developer Mode, host IP set to this PC): sdb connect, check the model against config\tvs.local.json,
    tizen install, tizen run. One retry; a certificate/permit rejection stops with exit 3.

  Log: <repo>\.tmp\owner-runs\sideload-<stamp>-<pid>.log. Exit codes: 0 done (or dry run), 1 prerequisite missing,
  2 step failed (incl. model mismatch), 3 TV rejected the certificate.

.PARAMETER DryRun
  Print the plan; download, copy, build, sign and sdb nothing.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)][ValidateSet('Prepare', 'Install')][string]$Stage,
  [ValidateSet('familyroom', 'parents')][string]$Tv = 'familyroom',
  [string]$Work = (Join-Path $env:USERPROFILE 'tizen-sideload-tvp'),
  [ValidateSet('samsung', 'tizen')][string]$Signer = 'samsung',
  [switch]$DryRun
)
Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\owner\owner-run.ps1')
. (Join-Path $PSScriptRoot 'a2s-cli.ps1')
Initialize-OwnerRun 'sideload'
. (Join-Path $PSScriptRoot '..\owner\local-config.ps1')

$workFull = [IO.Path]::GetFullPath($Work)
foreach ($bad in @($script:RepoRoot, 'E:\', 'G:\ci', 'C:\ProgramData\CommandDeckCI')) {
  if ($workFull.StartsWith($bad, [StringComparison]::OrdinalIgnoreCase)) { Complete-OwnerRun 1 "Work dir $workFull is inside $bad" }
}

$cfg = Read-LocalConfig 'deployment'
$tvCfg = (Read-LocalConfig 'tvs').tvs.$Tv
$tvIp = $tvCfg.ip
$studioVersion = '6.1'
$installerUrl = "https://download.tizen.org/sdk/Installer/tizen-studio_$studioVersion/web-cli_Tizen_Studio_${studioVersion}_windows-64.exe"
$profileName = 'TvPresenter'
$studio = Join-Path $Work 'studio'
$sharedStudio = Join-Path $env:USERPROFILE 'tizen-sideload\studio'
$tizen = Join-Path $studio 'tools\ide\bin\tizen.bat'
$sdb = Join-Path $studio 'tools\sdb.exe'
$pkgMgr = Join-Path $studio 'package-manager\package-manager-cli.bat'
$wrapper = Join-Path $script:RepoRoot 'dist\wrapper'
$wgtName = "$($cfg.appName).wgt"
$wgt = Join-Path $Work "out\$wgtName"
$mode = if ($DryRun) { 'dry run' } else { 'execute' }
Write-Log "Tizen sideload stage=$Stage tv=$Tv (${tvIp}:26101, $($tvCfg.model)) work=$Work ($mode)"

function Step([string]$Text) { Write-Log "STEP: $Text" }
function Skip([string]$Text) { Write-Log "DRY RUN: would $Text" }
function Fail([string]$Text) { Complete-OwnerRun 2 $Text }
function Run([string]$Exe, [string[]]$Arguments, [string]$Cwd, [switch]$AllowFail) {
  $code = Invoke-Native $Exe $Arguments $Cwd
  if ($code -ne 0 -and -not $AllowFail) { Fail "$([IO.Path]::GetFileName($Exe)) $($Arguments[0]) failed (exit $code)" }
  return $code
}
function Get-Download([string]$Url, [string]$Name) {
  $dir = Join-Path $Work "dl\$Name"
  $file = Join-Path $dir ([IO.Path]::GetFileName(([Uri]$Url).AbsolutePath))
  if (Test-Path -LiteralPath $file) { Write-Log "already downloaded: $file"; return $file }
  New-Item -ItemType Directory -Path $dir -Force | Out-Null
  Write-Log "download $Url"
  $ProgressPreference = 'SilentlyContinue'
  Invoke-WebRequest -UseBasicParsing -Uri $Url -OutFile $file
  return $file
}

if ($Stage -eq 'Prepare') {
  $certDir = Join-Path $Work 'cert'
  $pwFile = Join-Path $certDir 'cert-password.txt'
  $p12 = Join-Path $certDir 'author\tvpresenter-author.p12'
  $a2s = (Get-A2sPaths $Work).Exe
  $unsigned = Join-Path $Work 'unsigned\Lessons.wgt'
  if ($DryRun) {
    Skip "node src\build\build.mjs wrapper -> $wrapper (origin $($cfg.origin))"
    if ($Signer -eq 'samsung') {
      Skip "ensure $a2s (see cert.ps1), check $tvIp is covered by a Samsung certificate (fails with a pointer to cert.ps1 when not)"
      Skip "zip $wrapper to unsigned $unsigned, then $a2s sign $unsigned -o $wgt --tv $tvIp --samsung-cert (2 minute limit, no sign-in)"
    } else {
      Skip "ensure Tizen Studio CLI at $studio (skipped when $tizen exists): copy $sharedStudio read-only if present, else download $installerUrl and run it silently"
      Skip "install package CERT-MANAGER via $pkgMgr (skipped when present)"
      Skip "create author certificate in $certDir and security profile '$profileName' (Tizen public distributor cert)"
      Skip "tizen package -t wgt -s $profileName -- $wrapper -> $wgt"
    }
    Complete-OwnerRun 0
  }
  New-Item -ItemType Directory -Path $Work -Force | Out-Null

  Step 'Build wrapper'
  $node = Find-Tool 'node'
  if (-not $node) { Complete-OwnerRun 1 'node not found on PATH' }
  Run $node @((Join-Path $script:RepoRoot 'src\build\build.mjs'), 'wrapper') $script:RepoRoot | Out-Null
  New-Item -ItemType Directory -Path (Join-Path $Work 'out') -Force | Out-Null

  if ($Signer -eq 'samsung') {
    Step 'Samsung certificate check'
    $a2s = Install-A2sCli $Work
    $r = Invoke-A2s $a2s @('cert', '--tv', $tvIp, '--json') 120
    if ($r.Code -ne 0) { Fail "cert --json failed (exit $($r.Code)): $($r.Err)" }
    $cov = Get-A2sCoverage $r.Out
    if (-not $cov.Covered) { Fail "TV $tvIp (DUID $($cov.Duid)) is not covered by a Samsung certificate. Run scripts\tizen\cert.ps1 -Tv $Tv first (one browser sign-in)." }
    Write-Log "covered by $($cov.Level) certificate until $($cov.ValidUntil.ToString('yyyy-MM-dd'))"

    Step 'Zip and sign with the Samsung certificate'
    New-Item -ItemType Directory -Path (Split-Path $unsigned) -Force | Out-Null
    Remove-Item -LiteralPath $unsigned, "$unsigned.zip", $wgt -Force -ErrorAction SilentlyContinue
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [IO.Compression.ZipFile]::CreateFromDirectory($wrapper, "$unsigned.zip")
    Move-Item -LiteralPath "$unsigned.zip" -Destination $unsigned
    $r = Invoke-A2s $a2s @('sign', $unsigned, '-o', $wgt, '--tv', $tvIp, '--samsung-cert') 120
    Write-Log $r.Out; if ($r.Err) { Write-Log $r.Err }
    if ($r.Code -eq 124) { Fail "sign timed out after 2 minutes (is it waiting for a Samsung sign-in? run cert.ps1)" }
    if ($r.Code -ne 0 -or -not (Test-Path -LiteralPath $wgt)) { Fail "apps2samsung-cli sign failed (exit $($r.Code))" }
    Write-Log ("wgt: {0} ({1:N0} bytes) sha256 {2}" -f $wgt, (Get-Item -LiteralPath $wgt).Length, (Get-FileHash -LiteralPath $wgt -Algorithm SHA256).Hash)
    Complete-OwnerRun 0
  }

  Step 'Tizen Studio CLI'
  if (-not (Test-Path -LiteralPath $tizen)) {
    if (Test-Path -LiteralPath (Join-Path $sharedStudio 'tools\ide\bin\tizen.bat')) {
      # robocopy exit codes below 8 are success; the shared dir is only read
      $code = Invoke-Native 'robocopy' @($sharedStudio, $studio, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP') $Work
      if ($code -ge 8) { Fail "copy of shared Tizen Studio failed (robocopy exit $code)" }
      # sdk.info holds absolute paths; repoint the copy at its own studio and data dir so the shared profile store is never touched
      Set-Content -LiteralPath (Join-Path $studio 'sdk.info') -Encoding ASCII -Value @("TIZEN_SDK_INSTALLED_PATH=$studio", "TIZEN_SDK_DATA_PATH=$(Join-Path $Work 'studio-data')")
      # the CLI config pins the profile store path (escaped, java-properties style); point it at the copy
      $cliCfg = Join-Path $studio 'tools\.tizen-cli-config'
      $newProfiles = (Join-Path $Work 'studio-data\profile\profiles.xml').Replace('\', '\\').Replace(':', '\:')
      New-Item -ItemType Directory -Path (Join-Path $Work 'studio-data\profile') -Force | Out-Null
      Set-Content -LiteralPath (Join-Path $Work 'studio-data\profile\profiles.xml') -Encoding UTF8 -Value '<?xml version="1.0" encoding="UTF-8" standalone="no"?><profiles version="3.1"></profiles>'
      (Get-Content -LiteralPath $cliCfg) | ForEach-Object { if ($_ -like 'default.profiles.path=*') { "default.profiles.path=$newProfiles" } else { $_ } } | Set-Content -LiteralPath $cliCfg -Encoding ASCII
    } else {
      $exe = Get-Download $installerUrl 'tizen-installer'
      $env:__COMPAT_LAYER = 'RunAsInvoker'
      try { Run $exe @('--accept-license', $studio) $Work | Out-Null } finally { Remove-Item Env:\__COMPAT_LAYER }
    }
    if (-not (Test-Path -LiteralPath $tizen)) { Fail "$tizen is missing after setup" }
  } else { Write-Log "present: $tizen" }
  if (-not (Test-Path -LiteralPath (Join-Path $studio 'tools\certificate-generator'))) {
    Run $pkgMgr @('install', '--accept-license', 'CERT-MANAGER') $Work | Out-Null
  }

  Step 'Tizen certificate profile'
  $profiles = & $tizen security-profiles list 2>&1 | Out-String
  if ($profiles -notmatch [regex]::Escape($profileName)) {
    New-Item -ItemType Directory -Path (Join-Path $certDir 'author') -Force | Out-Null
    if (-not (Test-Path -LiteralPath $pwFile)) {
      $pw = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 20 | ForEach-Object { [char]$_ })
      Set-Content -LiteralPath $pwFile -Value $pw -Encoding ASCII
    }
    $pw = (Get-Content -LiteralPath $pwFile -Raw).Trim()
    Add-LogSecret $pw
    Run $tizen @('certificate', '-a', 'TvPresenterAuthor', '-p', $pw, '-f', 'tvpresenter-author', '-c', 'US', '--', (Join-Path $certDir 'author')) $Work | Out-Null
    Run $tizen @('security-profiles', 'add', '-n', $profileName, '-a', $p12, '-p', $pw) $Work | Out-Null
  } else { Write-Log "profile '$profileName' exists" }

  Step 'Package and sign (Tizen certificate)'
  Get-ChildItem -LiteralPath $wrapper -Filter '*.wgt' -File -ErrorAction SilentlyContinue | Remove-Item -Force
  Run $tizen @('package', '-t', 'wgt', '-s', $profileName, '--', $wrapper) $Work | Out-Null
  $built = Get-ChildItem -LiteralPath $wrapper -Filter '*.wgt' -File | Select-Object -First 1
  if (-not $built) { Fail "tizen package produced no .wgt in $wrapper" }
  Move-Item -LiteralPath $built.FullName -Destination $wgt -Force
  Write-Log ("wgt: {0} ({1:N0} bytes) sha256 {2}" -f $wgt, (Get-Item -LiteralPath $wgt).Length, (Get-FileHash -LiteralPath $wgt -Algorithm SHA256).Hash)
  Complete-OwnerRun 0
}

# ---- Stage Install ----
. (Join-Path $PSScriptRoot 'sideload-target.ps1')
$tvAddr = "${tvIp}:26101"
if ($DryRun) {
  Skip "$sdb connect $tvAddr"
  Skip "$sdb devices (read the model-name column for $tvAddr; must equal $($tvCfg.model), else stop)"
  Skip "$tizen install -n $wgtName -t <model name from sdb devices> -- $(Split-Path $wgt)   (one retry; a certificate/permit rejection stops with exit 3)"
  Skip "$tizen run -p $($cfg.appId) -t <model name from sdb devices>"
  Complete-OwnerRun 0
}
foreach ($f in $sdb, $tizen, $wgt) { if (-not (Test-Path -LiteralPath $f)) { Complete-OwnerRun 1 "missing $f - run -Stage Prepare first" } }
Step "sdb connect $tvAddr"
Run $sdb @('connect', $tvAddr) $Work | Out-Null
$devOut = & $sdb devices 2>&1 | Out-String
Write-Log $devOut
$target = Get-TizenTarget $devOut $tvIp
if (-not $target) { Fail "TV $tvAddr not listed as a ready device with a model name by sdb. Is Developer Mode on with the host IP set to this PC, and the TV restarted?" }
if ($target -ne $tvCfg.model) { Fail "TV at $tvIp reports model $target but config\tvs.local.json says $($tvCfg.model) for '$Tv' (DHCP moved a different TV here?). Refusing to install." }

Step "tizen install on $target"
for ($try = 1; $try -le 2; $try++) {
  $installOut = & $tizen install -n $wgtName -t $target -- (Split-Path $wgt) 2>&1 | Out-String
  Write-Log $installOut
  if ($LASTEXITCODE -eq 0 -and $installOut -notmatch 'install failed|Failed') { break }
  if ($installOut -match 'certificate|signature|permit') {
    Complete-OwnerRun 3 "TV rejected the signing certificate. For the 2023 TV use the Samsung certificate: scripts\tizen\cert.ps1 -Tv $Tv, then -Stage Prepare again (see docs/GOTCHAS.md)."
  }
  if ($try -eq 2) { Fail 'install failed twice' }
  Write-Log 'install failed; retrying once'
}
Step "tizen run $($cfg.appId)"
Run $tizen @('run', '-p', $cfg.appId, '-t', $target) $Work | Out-Null
Complete-OwnerRun 0
