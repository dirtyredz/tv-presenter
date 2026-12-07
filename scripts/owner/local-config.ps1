# Dot-source after Initialize-OwnerRun. Read-LocalConfig 'tvs' reads config\tvs.local.json (the machine's real,
# untracked settings). TVP_CONFIG_SUFFIX=example reads the checked-in config\tvs.example.json instead (offline tests).
function Read-LocalConfig([string]$Name) {
  $suffix = if ($env:TVP_CONFIG_SUFFIX) { $env:TVP_CONFIG_SUFFIX } else { 'local' }
  $path = Join-Path $script:RepoRoot "config\$Name.$suffix.json"
  if (-not (Test-Path -LiteralPath $path)) { Complete-OwnerRun 2 "copy config/$Name.example.json to config/$Name.local.json and edit" }
  return Get-Content -LiteralPath $path -Raw | ConvertFrom-Json
}
