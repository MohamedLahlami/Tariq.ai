param([int]$Count = 200)

$outputPath = Join-Path $PSScriptRoot "synthetic_scoring_dataset.jsonl"
Remove-Item $outputPath -ErrorAction SilentlyContinue

function Get-DeterministicRandom([int]$Seed) {
  $x = [Math]::Sin($Seed) * 10000
  return $x - [Math]::Floor($x)
}

for ($i = 0; $i -lt $Count; $i++) {
  $distanceKm = 120 + [Math]::Round((Get-DeterministicRandom ($i + 1)) * 650)
  $vehicleMatch = if ((Get-DeterministicRandom ($i + 2)) -gt 0.25) { 1 } else { 0 }
  $delayRatio = [Math]::Round(0.7 + (Get-DeterministicRandom ($i + 3)) * 0.8, 2)
  $punctuality = [Math]::Round(0.65 + (Get-DeterministicRandom ($i + 4)) * 0.34, 2)
  $emptyReturnRate = [Math]::Round((Get-DeterministicRandom ($i + 5)) * 0.5, 2)
  $highSeason = if ((Get-DeterministicRandom ($i + 6)) -gt 0.6) { 1 } else { 0 }

  $score = ($vehicleMatch * 0.3) +
    ($punctuality * 0.3) +
    ((1 - $emptyReturnRate) * 0.2) +
    ([Math]::Max(0, 1 - [Math]::Abs(1 - $delayRatio)) * 0.15) +
    $(if ($distanceKm -lt 500) { 0.05 } else { 0 }) -
    ($highSeason * 0.03)

  $row = [ordered]@{
    operation_id = "op_$($i + 1)"
    distance_km = $distanceKm
    vehicle_match = $vehicleMatch
    delay_ratio = $delayRatio
    punctuality = $punctuality
    empty_return_rate = $emptyReturnRate
    high_season = $highSeason
    target_score = [Math]::Round([Math]::Max(0, [Math]::Min(1, $score)), 3)
  }

  ($row | ConvertTo-Json -Compress) | Add-Content -Path $outputPath -Encoding UTF8
}

Write-Output "Dataset scoring genere: $outputPath ($Count lignes)"

