$outputPath = Join-Path $PSScriptRoot "metrics.demo.jsonl"

function Add-Metric {
  param(
    [string]$Name,
    [double]$Value,
    [hashtable]$Context = @{}
  )

  $entry = [ordered]@{
    timestamp = (Get-Date).ToUniversalTime().ToString("o")
    name = $Name
    value = $Value
    context = $Context
  }

  ($entry | ConvertTo-Json -Compress -Depth 5) | Add-Content -Path $outputPath -Encoding UTF8
}

$expectedFields = 7
$parsedFields = 6
$alertsCount = 0
$matchScores = @(91, 84)

Add-Metric -Name "extraction_completeness_rate" -Value ([Math]::Round($parsedFields / $expectedFields, 3)) -Context @{
  mode = "powershell_demo"
}

Add-Metric -Name "ambiguity_detected_rate" -Value $(if ($alertsCount -gt 0) { 1 } else { 0 }) -Context @{
  alertsCount = $alertsCount
}

Add-Metric -Name "avg_match_score" -Value (($matchScores | Measure-Object -Average).Average) -Context @{
  corridor = "Agadir|Casablanca"
}

Write-Output "Metriques ecrites dans $outputPath"

