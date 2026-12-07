<#
.SYNOPSIS
  One-time Samsung certificate step for a TV (Apps2Samsung CLI): creates the Samsung distributor certificate that covers the TV's DUID.

.DESCRIPTION
  Default: ensure the pinned Apps2Samsung CLI, then `cert --prepare --tv <ip>`. That opens the Samsung sign-in in the browser
  on this PC and blocks until it is done. Sign in with a Samsung password account (not Google); keep Firefox strict tracking
  protection off for the page (callback http://localhost:4794). Run at Valhalla.
  -Check: read-only; prints whether the TV is covered and the certificate expiry; exit 1 when not covered or under 30 days left.
  Reads the TV's DUID over SDB (the TV must be in Developer Mode with the host IP set to this PC).

  Log: <repo>\.tmp\owner-runs\cert-<stamp>-<pid>.log. Exit codes: 0 done, 1 prerequisite missing / not covered / expiring,
  2 CLI step failed.

.PARAMETER DryRun
  Print the plan; download, sign in and contact the TV for nothing.
#>
[CmdletBinding()]
param(
  [ValidateSet('familyroom', 'parents')][string]$Tv = 'familyroom',
  [string]$Work = (Join-Path $env:USERPROFILE 'tizen-sideload-tvp'),
  [switch]$Check,
  [switch]$DryRun
)
Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\owner\owner-run.ps1')
. (Join-Path $PSScriptRoot 'a2s-cli.ps1')
Initialize-OwnerRun 'cert'
. (Join-Path $PSScriptRoot '..\owner\local-config.ps1')

$tvCfg = (Read-LocalConfig 'tvs').tvs.$Tv
$tvIp = $tvCfg.ip
$exe = (Get-A2sPaths $Work).Exe
Write-Log "Samsung certificate tv=$Tv (${tvIp}, $($tvCfg.model)) mode=$(if ($Check) { 'check' } else { 'prepare' }) ($(if ($DryRun) { 'dry run' } else { 'execute' }))"

if ($DryRun) {
  Write-Log "DRY RUN: would ensure $exe (gh release download $script:A2sVersion, sha256 $script:A2sSha256, unpack; skipped when present)"
  if ($Check) { Write-Log "DRY RUN: would run $exe cert --tv $tvIp --json and report coverage and expiry (exit 1 when not covered or under 30 days left)" }
  else { Write-Log "DRY RUN: would run $exe cert --prepare --tv $tvIp (opens the Samsung sign-in in the browser)" }
  Complete-OwnerRun 0
}

New-Item -ItemType Directory -Path $Work -Force | Out-Null
$exe = Install-A2sCli $Work

if ($Check) {
  $r = Invoke-A2s $exe @('cert', '--tv', $tvIp, '--json') 120
  if ($r.Code -ne 0) { Complete-OwnerRun 2 "cert --json failed (exit $($r.Code)): $($r.Err)" }
  $c = Get-A2sCoverage $r.Out
  if (-not $c.Covered) { Complete-OwnerRun 1 "TV $tvIp (DUID $($c.Duid)) is not covered by a Samsung certificate; run scripts\tizen\cert.ps1 -Tv $Tv" }
  $days = [int]($c.ValidUntil - (Get-Date)).TotalDays
  Write-Log "covered: $($c.Level) certificate for DUID $($c.Duid), valid until $($c.ValidUntil.ToString('yyyy-MM-dd')) ($days days left)"
  if ($days -lt 30) { Complete-OwnerRun 1 "certificate expires in $days days; run scripts\tizen\cert.ps1 -Tv $Tv to renew" }
  Complete-OwnerRun 0
}

Write-Log 'A browser window opens for the Samsung sign-in: use your Samsung password account (not Google) and approve. This script waits up to 10 minutes.'
$r = Invoke-A2s $exe @('cert', '--prepare', '--tv', $tvIp) 600
Write-Log $r.Out; if ($r.Err) { Write-Log $r.Err }
if ($r.Code -eq 124) { Complete-OwnerRun 2 'timed out waiting for the Samsung sign-in' }
if ($r.Code -ne 0) { Complete-OwnerRun 2 "cert --prepare failed (exit $($r.Code))" }
Complete-OwnerRun 0
