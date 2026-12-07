<#
.SYNOPSIS
  Get-TizenTarget: the `tizen -t` target for a TV, parsed from `sdb devices` output. Dot-sourced by sideload.ps1 and its test.

.DESCRIPTION
  `sdb devices` lists "<ip>:26101  device  <ModelName>". The tizen CLI accepts the model name as -t, not the ip:port serial.
  Returns $null when the TV is not listed as a ready device or has no model column. Adapted from the jellyfin repo.
#>
function Get-TizenTarget([string]$SdbDevicesOutput, [string]$TvIp) {
  $m = [regex]::Match($SdbDevicesOutput, "(?m)^\s*\S*$([regex]::Escape($TvIp))\S*\s+device\s+(\S+)")
  if ($m.Success) { return $m.Groups[1].Value }
  return $null
}
