<#
.SYNOPSIS
  Offline test for sideload.ps1 and cert.ps1: -DryRun prints a plan, ends OK and creates nothing (no download, no sign-in);
  Get-TizenTarget and Get-A2sCoverage parsing.
  Run: powershell -NoProfile -ExecutionPolicy Bypass -File scripts\tizen\sideload.test.ps1
#>
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version 2.0
$shell = (Get-Process -Id $PID).Path
$script = Join-Path $PSScriptRoot 'sideload.ps1'
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$fail = 0
$env:TVP_CONFIG_SUFFIX = 'example'   # the dry runs read the checked-in example config, not the machine's real one

function Invoke-Case([string]$Title, [string[]]$Arguments, [int]$ExpectExit, [string[]]$ExpectText, [string]$Target = $script) {
  Push-Location -LiteralPath ([IO.Path]::GetTempPath())
  try {
    $prev = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    $out = (& $shell -NoProfile -ExecutionPolicy Bypass -File $Target @Arguments 2>&1 | ForEach-Object { [string]$_ }) -join "`n"
    $code = $LASTEXITCODE; $ErrorActionPreference = $prev
  } finally { Pop-Location }
  $problems = @()
  if ($code -ne $ExpectExit) { $problems += "exit $code, expected $ExpectExit" }
  foreach ($t in $ExpectText) { if ($out -notmatch [regex]::Escape($t)) { $problems += "missing '$t'" } }
  if ($problems.Count) { $script:fail++; Write-Host "FAIL: $Title -> $($problems -join '; ')"; Write-Host $out }
  else { Write-Host "PASS: $Title" }
}

$w = Join-Path ([IO.Path]::GetTempPath()) 'tizen-sideload-tvp-test'   # never created in DryRun
$dist = Join-Path $repo 'dist'
$distBefore = Test-Path -LiteralPath $dist
Invoke-Case 'Prepare dry run (samsung)' @('-Stage', 'Prepare', '-DryRun', '-Work', $w) 0 @('apps2samsung-cli.exe sign', '--samsung-cert', 'build.mjs', 'OK (exit 0)')
Invoke-Case 'Prepare dry run (tizen)' @('-Stage', 'Prepare', '-Signer', 'tizen', '-DryRun', '-Work', $w) 0 @('tizen package -t wgt -s TvPresenter', 'build.mjs', 'OK (exit 0)')
$cert = Join-Path $PSScriptRoot 'cert.ps1'
Invoke-Case 'cert dry run' @('-Tv', 'familyroom', '-DryRun', '-Work', $w) 0 @('cert --prepare --tv 192.0.2.10', 'OK (exit 0)') $cert
Invoke-Case 'cert check dry run' @('-Tv', 'familyroom', '-Check', '-DryRun', '-Work', $w) 0 @('cert --tv 192.0.2.10 --json', 'OK (exit 0)') $cert
Invoke-Case 'Install dry run familyroom' @('-Stage', 'Install', '-Tv', 'familyroom', '-DryRun', '-Work', $w) 0 @('connect 192.0.2.10:26101', 'UN65CU8000BXZA', 'run -p TvPres0001.Lessons', 'OK (exit 0)')
Invoke-Case 'Install dry run parents' @('-Stage', 'Install', '-Tv', 'parents', '-DryRun', '-Work', $w) 0 @('connect 192.0.2.11:26101')
Invoke-Case 'bad TV rejected' @('-Stage', 'Install', '-Tv', 'nope', '-DryRun') 1 @()
Invoke-Case 'work dir inside repo refused' @('-Stage', 'Prepare', '-DryRun', '-Work', (Join-Path $PSScriptRoot 'x')) 1 @('FAILED (exit 1)')
if (Test-Path -LiteralPath $w) { $fail++; Write-Host "FAIL: DryRun created $w" }
if ((Test-Path -LiteralPath $dist) -ne $distBefore) { $fail++; Write-Host 'FAIL: DryRun changed dist/' }

. (Join-Path $PSScriptRoot 'sideload-target.ps1')
. (Join-Path $PSScriptRoot '..\owner\owner-run.ps1')
. (Join-Path $PSScriptRoot 'a2s-cli.ps1')
$cov = Get-A2sCoverage '{"tvDuid":"D1","profiles":[{"level":"Public","usable":true,"validUntil":"2027-12-06","duids":["D1"]},{"level":"Partner","usable":false,"duids":[]}]}'
if ($cov.Covered -and $cov.Level -eq 'Public' -and $cov.ValidUntil.Year -eq 2027) { Write-Host 'PASS: Get-A2sCoverage covered' } else { $fail++; Write-Host 'FAIL: Get-A2sCoverage covered' }
$cov = Get-A2sCoverage '{"tvDuid":"D2","profiles":[{"level":"Public","usable":true,"validUntil":"2027-12-06","duids":["D1"]}]}'
if (-not $cov.Covered) { Write-Host 'PASS: Get-A2sCoverage other DUID' } else { $fail++; Write-Host 'FAIL: Get-A2sCoverage other DUID' }
$list = "List of devices attached`n192.0.2.10:26101`tdevice`tUN65CU8000BXZA`n"
foreach ($c in @(@('model from list', $list, '192.0.2.10', 'UN65CU8000BXZA'), @('offline', "192.0.2.10:26101`toffline`tX", '192.0.2.10', $null), @('not listed', $list, '192.0.2.99', $null))) {
  $got = Get-TizenTarget $c[1] $c[2]
  if ($got -ne $c[3]) { $fail++; Write-Host "FAIL: Get-TizenTarget $($c[0]) -> '$got'" } else { Write-Host "PASS: Get-TizenTarget $($c[0])" }
}
if ($fail) { Write-Host "FAILED ($fail)"; exit 1 }
Write-Host 'OK'
