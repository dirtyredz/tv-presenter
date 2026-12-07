<#
.SYNOPSIS
  Builds dist\site and serves it on http://localhost:<Port>/ for a desktop preview (arrows, Enter, Escape = Return).

.DESCRIPTION
  Runs npm test, node src\build\build.mjs site, then node src\build\serve.mjs <Port> in the foreground
  (localhost only; Ctrl+C stops it). Log: <repo>\.tmp\owner-runs\preview-<stamp>-<pid>.log.
  Exit codes: 0 done (or dry run), 1 prerequisite missing, 2 step failed.

.PARAMETER DryRun
  Print the plan; test, build and serve nothing.
#>
[CmdletBinding()]
param([int]$Port = 8098, [switch]$DryRun)
Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\owner\owner-run.ps1')
Initialize-OwnerRun 'preview'

if ($DryRun) {
  Write-Log 'DRY RUN: would run npm test and node src\build\build.mjs site -> dist\site'
  Write-Log "DRY RUN: would serve dist\site at http://localhost:$Port/ until Ctrl+C"
  Complete-OwnerRun 0
}
$npm = Find-Tool 'npm'; $node = Find-Tool 'node'
if (-not $npm -or -not $node) { Complete-OwnerRun 1 'node/npm not found on PATH' }
if ((Invoke-Native $npm @('test')) -ne 0) { Complete-OwnerRun 2 'npm test failed' }
if ((Invoke-Native $node @((Join-Path $script:RepoRoot 'src\build\build.mjs'), 'site')) -ne 0) { Complete-OwnerRun 2 'site build failed' }
Write-Log "Serving http://localhost:$Port/ (Ctrl+C to stop)"
& $node (Join-Path $script:RepoRoot 'src\build\serve.mjs') $Port
Complete-OwnerRun 0
