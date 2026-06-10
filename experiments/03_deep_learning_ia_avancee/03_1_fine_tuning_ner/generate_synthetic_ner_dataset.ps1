param([int]$Count = 50)

$cities = @("Casablanca", "Agadir", "Marrakech", "Rabat")
$vehicles = @("camion bache", "camion frigorifique", "plateau", "fourgon")
$cargo = @("palettes industrielles", "produits agroalimentaires", "pieces auto", "textile")
$outputPath = Join-Path $PSScriptRoot "synthetic_ner_dataset.jsonl"

Remove-Item $outputPath -ErrorAction SilentlyContinue

for ($i = 0; $i -lt $Count; $i++) {
  $origin = $cities[$i % $cities.Count]
  $destination = ($cities | Where-Object { $_ -ne $origin })[($i + 1) % ($cities.Count - 1)]
  $vehicle = $vehicles[($i + 2) % $vehicles.Count]
  $tonnage = 8 + ($i % 12)
  $product = $cargo[($i + 3) % $cargo.Count]
  $text = "Besoin demain $vehicle pour $tonnage tonnes de $product, depart $origin vers $destination."

  $row = [ordered]@{
    id = "ner_$($i + 1)"
    text = $text
    entities = @(
      @{ label = "TYPE_VEHICULE"; value = $vehicle },
      @{ label = "TONNAGE"; value = "$tonnage tonnes" },
      @{ label = "VILLE_DEPART"; value = $origin },
      @{ label = "VILLE_ARRIVEE"; value = $destination },
      @{ label = "DATE_CHARGEMENT"; value = "demain" }
    )
  }

  ($row | ConvertTo-Json -Compress -Depth 5) | Add-Content -Path $outputPath -Encoding UTF8
}

Write-Output "Dataset NER genere: $outputPath ($Count exemples)"

