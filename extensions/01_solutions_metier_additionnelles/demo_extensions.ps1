param(
  [string]$Origin = "Agadir",
  [string]$Destination = "Casablanca",
  [string]$VehicleType = "frigorifique",
  [double]$Tonnage = 14
)

$scorePath = Join-Path $PSScriptRoot "transporteurs_scores.json"
$scores = (Get-Content $scorePath -Raw | ConvertFrom-Json).transporteurs

$carriers = @(
  @{
    id = "TRK-001"; company = "Atlas Retour"; currentCity = "Agadir"; vehicleType = "frigorifique";
    capacity = 18; reliability = 96; zones = @("Agadir", "Casablanca", "Marrakech");
    preferredCorridors = @("Agadir|Casablanca", "Casablanca|Agadir"); returnAdvantage = $true
  },
  @{
    id = "TRK-006"; company = "Froid Atlas"; currentCity = "Marrakech"; vehicleType = "frigorifique";
    capacity = 14; reliability = 94; zones = @("Marrakech", "Agadir", "Casablanca");
    preferredCorridors = @("Agadir|Casablanca", "Marrakech|Agadir"); returnAdvantage = $false
  },
  @{
    id = "TRK-002"; company = "Souss Express"; currentCity = "Casablanca"; vehicleType = "bache";
    capacity = 22; reliability = 91; zones = @("Casablanca", "Agadir", "Kenitra");
    preferredCorridors = @("Casablanca|Agadir", "Kenitra|Casablanca"); returnAdvantage = $false
  }
)

function Get-ExternalReliabilityBonus($CarrierId) {
  $external = $scores | Where-Object { $_.id -eq $CarrierId } | Select-Object -First 1
  if (-not $external) {
    return 0
  }

  $computed = ($external.ponctualite_historique * 0.55) +
    ((1 - $external.taux_litige) * 0.30) +
    ((1 - $external.taux_retour_vide) * 0.15)

  return [Math]::Round($computed * 10)
}

$corridor = "$Origin|$Destination"
$pilotCorridors = @("Casablanca|Agadir", "Agadir|Casablanca")

$matches = foreach ($carrier in $carriers) {
  $blockers = @()
  $score = 0

  if ($carrier.vehicleType -ne $VehicleType) {
    $blockers += "vehicule incompatible"
  } else {
    $score += 32
  }

  if ($carrier.capacity -lt $Tonnage) {
    $blockers += "capacite insuffisante"
  } else {
    $score += 16
  }

  if ($carrier.zones -contains $Destination) {
    $score += 12
  } else {
    $blockers += "destination hors couverture"
  }

  if ($carrier.currentCity -eq $Origin) {
    $score += 14
  } elseif ($carrier.zones -contains $Origin) {
    $score += 8
  } else {
    $blockers += "origine hors zone"
  }

  if ($carrier.preferredCorridors -contains $corridor) {
    $score += 8
  }

  if ($carrier.returnAdvantage) {
    $score += 10
  }

  if ($pilotCorridors -contains $corridor) {
    $score += 12
  }

  $score += Get-ExternalReliabilityBonus $carrier.id

  [pscustomobject]@{
    carrierId = $carrier.id
    company = $carrier.company
    compatible = ($blockers.Count -eq 0)
    score = $score
    blockers = $blockers
    corridorPilot = ($pilotCorridors -contains $corridor)
  }
}

$matches |
  Where-Object { $_.compatible } |
  Sort-Object score -Descending |
  ConvertTo-Json -Depth 5

