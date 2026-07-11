param(
  [int]$Port = 5173
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host ""
Write-Host "Wordle local server" -ForegroundColor Cyan
Write-Host "==========================" -ForegroundColor Cyan
Write-Host "Operating system: Windows" -ForegroundColor Gray
Write-Host "Serving folder: $PSScriptRoot"
Write-Host ""

$ip = $null
try {
  $ip = Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object {
      $_.IPAddress -ne "127.0.0.1" -and
      $_.IPAddress -notlike "169.254*" -and
      $_.IPAddress -notlike "172.1*" -and
      $_.IPAddress -notlike "172.2*" -and
      $_.IPAddress -notlike "172.3*"
    } |
    Sort-Object InterfaceMetric |
    Select-Object -First 1 -ExpandProperty IPAddress
} catch {
  $ip = $null
}

Write-Host "Open on this computer:" -ForegroundColor Yellow
Write-Host "  http://localhost:$Port"
if ($ip) {
  Write-Host ""
  Write-Host "Open on phones/tablets connected to the same network:" -ForegroundColor Yellow
  Write-Host "  http://$ip`:$Port"
} else {
  Write-Host ""
  Write-Host "Could not auto-detect your LAN IP. Run ipconfig and look for the IPv4 Address, then open:" -ForegroundColor Yellow
  Write-Host "  http://YOUR-IP-ADDRESS:$Port"
}
Write-Host ""
Write-Host "Leave this PowerShell window open while playing. Press Ctrl+C to stop." -ForegroundColor Gray
Write-Host "If Windows Firewall asks, allow access on Private networks." -ForegroundColor Gray
Write-Host ""

if (Get-Command py -ErrorAction SilentlyContinue) {
  & py -m http.server $Port --bind 0.0.0.0
} elseif (Get-Command python -ErrorAction SilentlyContinue) {
  & python -m http.server $Port --bind 0.0.0.0
} elseif (Get-Command python3 -ErrorAction SilentlyContinue) {
  & python3 -m http.server $Port --bind 0.0.0.0
} elseif (Get-Command npx.cmd -ErrorAction SilentlyContinue) {
  & npx.cmd --yes http-server . -p $Port -a 0.0.0.0 -c-1
} elseif (Get-Command npx -ErrorAction SilentlyContinue) {
  & npx --yes http-server . -p $Port -a 0.0.0.0 -c-1
} else {
  Write-Host "No Python or Node.js command was found." -ForegroundColor Red
  Write-Host "Install Python from https://www.python.org/downloads/windows/ and check 'Add python.exe to PATH', then run this script again."
  exit 1
}
