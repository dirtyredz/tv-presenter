<#
.SYNOPSIS
  Apps2Samsung CLI helpers (dot-sourced by cert.ps1, sideload.ps1 and the test). Needs owner-run.ps1 loaded first (Write-Log).

.DESCRIPTION
  The CLI is a pinned release asset, fetched with gh into its own dir under the work dir and hash-checked before it is unpacked.
  Get-A2sCoverage parses `cert --tv <ip> --json` (stdout only; progress is on stderr).
#>
$script:A2sVersion = 'v3.3.1'
$script:A2sAsset = "Apps2Samsung.Cli-$($script:A2sVersion)-win-x64.zip"
$script:A2sSha256 = '286fc1fcd3c82a3f39a0cff90c5699818300add981bbc44b77e2d1a04289b351'

function Get-A2sPaths([string]$Work) {
  $root = Join-Path $Work 'a2s'
  return @{ Dl = (Join-Path $root 'dl'); Bin = (Join-Path $root 'bin'); Exe = (Join-Path $root 'bin\apps2samsung-cli.exe') }
}

# Returns the CLI exe path, downloading + verifying + unpacking the pinned release when it is missing.
function Install-A2sCli([string]$Work) {
  $p = Get-A2sPaths $Work
  if (Test-Path -LiteralPath $p.Exe) { Write-Log "present: $($p.Exe)"; return $p.Exe }
  $gh = Find-Tool 'gh'
  $zip = Join-Path $p.Dl $script:A2sAsset
  if (-not (Test-Path -LiteralPath $zip)) {
    if (-not $gh) { Complete-OwnerRun 1 'gh (GitHub CLI) not found on PATH; needed to download the Apps2Samsung CLI' }
    New-Item -ItemType Directory -Path $p.Dl -Force | Out-Null
    $code = Invoke-Native $gh @('release', 'download', $script:A2sVersion, '-R', 'Apps2Samsung/Apps2Samsung', '-p', $script:A2sAsset, '-D', $p.Dl) $Work
    if ($code -ne 0) { Complete-OwnerRun 2 "gh release download failed (exit $code)" }
  }
  $hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
  if ($hash -ne $script:A2sSha256) { Complete-OwnerRun 2 "sha256 of $zip is $hash, expected $($script:A2sSha256); refusing to unpack" }
  New-Item -ItemType Directory -Path $p.Bin -Force | Out-Null
  Expand-Archive -LiteralPath $zip -DestinationPath $p.Bin -Force
  if (-not (Test-Path -LiteralPath $p.Exe)) { Complete-OwnerRun 2 "$($p.Exe) missing after unpack" }
  return $p.Exe
}

# Runs the CLI with a time limit, stdin closed. Returns @{ Code; Out; Err }; Code 124 = timed out (process killed).
function Invoke-A2s([string]$Exe, [string[]]$Arguments, [int]$TimeoutSec) {
  $out = [IO.Path]::GetTempFileName(); $err = [IO.Path]::GetTempFileName()
  try {
    Write-Log ('> {0} {1}' -f $Exe, ($Arguments -join ' '))
    $quoted = ($Arguments | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }) -join ' '
    $proc = Start-Process -FilePath $Exe -ArgumentList $quoted -NoNewWindow -PassThru -RedirectStandardOutput $out -RedirectStandardError $err
    $null = $proc.Handle   # keeps ExitCode readable after exit
    if (-not $proc.WaitForExit($TimeoutSec * 1000)) {
      Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
      $code = 124
    } else { $code = $proc.ExitCode }
    return @{ Code = $code; Out = (Get-Content -LiteralPath $out -Raw); Err = (Get-Content -LiteralPath $err -Raw) }
  } finally { Remove-Item -LiteralPath $out, $err -Force -ErrorAction SilentlyContinue }
}

# From `cert --tv <ip> --json` stdout: @{ Covered; Level; ValidUntil; Duid }. Covered = a usable Public/Partner profile lists the TV's DUID.
function Get-A2sCoverage([string]$Json) {
  $j = $Json | ConvertFrom-Json
  if (-not $j -or -not $j.PSObject.Properties['tvDuid']) { return @{ Covered = $false; Level = $null; ValidUntil = $null; Duid = '(unreadable: TV unreachable or Developer Mode off)' } }
  $hit = @($j.profiles | Where-Object { $_.usable -and ($_.duids -contains $j.tvDuid) }) | Select-Object -First 1
  if ($hit) { return @{ Covered = $true; Level = $hit.level; ValidUntil = [datetime]$hit.validUntil; Duid = $j.tvDuid } }
  return @{ Covered = $false; Level = $null; ValidUntil = $null; Duid = $j.tvDuid }
}
