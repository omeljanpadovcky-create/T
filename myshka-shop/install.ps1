$ErrorActionPreference = 'Stop'
$RepoRaw = 'https://raw.githubusercontent.com/omeljanpadovcky-create/T/main/myshka-shop'
$Root = 'C:\MYSHKA-ONION\shop-app'
$Public = Join-Path $Root 'public'
New-Item -ItemType Directory -Force $Public | Out-Null

Write-Host 'Завантажую файли MYSHKA SHOP з GitHub...' -ForegroundColor Cyan
Invoke-WebRequest "$RepoRaw/server.js" -OutFile (Join-Path $Root 'server.js') -UseBasicParsing
Invoke-WebRequest "$RepoRaw/public/index.html" -OutFile (Join-Path $Public 'index.html') -UseBasicParsing

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw 'Node.js не знайдено. Встанови Node.js LTS командою: winget install OpenJS.NodeJS.LTS. Потім відкрий новий PowerShell і запусти інсталятор ще раз.'
}

$secure = Read-Host 'Створи пароль адміністратора (мінімум 12 символів)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try { $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
if ($plain.Length -lt 12) { throw 'Пароль має містити щонайменше 12 символів. Запусти інсталятор ще раз.' }

$env:MYSHKA_ADMIN_PASSWORD = $plain
$node = (Get-Command node).Source
$existing = Get-CimInstance Win32_Process -Filter "name='node.exe'" |
    Where-Object { $_.CommandLine -like '*MYSHKA-ONION*shop-app*server.js*' } |
    Select-Object -First 1

if ($existing) {
    Write-Host "Сервер MYSHKA SHOP уже запущений (PID $($existing.ProcessId))." -ForegroundColor Yellow
} else {
    $proc = Start-Process -FilePath $node -ArgumentList 'server.js' -WorkingDirectory $Root -PassThru
    Start-Sleep -Seconds 2
    if ($proc.HasExited) { throw 'Node-сервер не запустився. Перевір Node.js.' }
    Write-Host "Node-сервер запущено. PID: $($proc.Id)" -ForegroundColor Green
}

$Caddyfile = 'C:\MYSHKA-ONION\Caddyfile'
if (Test-Path $Caddyfile) {
    $backup = "$Caddyfile.backup-$(Get-Date -Format yyyyMMdd-HHmmss)"
    Copy-Item $Caddyfile $backup
    Write-Host "Старий Caddyfile збережено: $backup" -ForegroundColor Yellow
}
@'
:8080 {
    reverse_proxy 127.0.0.1:3000
}
'@ | Set-Content $Caddyfile -Encoding ASCII

$caddyProc = Get-CimInstance Win32_Process -Filter "name='caddy.exe'" | Select-Object -First 1
if ($caddyProc -and $caddyProc.ExecutablePath) {
    & $caddyProc.ExecutablePath reload --config $Caddyfile
    if ($LASTEXITCODE -ne 0) { Write-Host 'Caddy не перезавантажився. Перевір Caddy вручну.' -ForegroundColor Yellow }
    else { Write-Host 'Caddy конфігурацію перезавантажено.' -ForegroundColor Green }
} else {
    Write-Host 'Caddy не знайдено. Запусти його з C:\MYSHKA-ONION\Caddyfile.' -ForegroundColor Yellow
}

Write-Host ''
Write-Host 'MYSHKA SHOP встановлено.' -ForegroundColor Green
Write-Host 'Локальний сайт: http://127.0.0.1:8080' -ForegroundColor Cyan
Write-Host 'Адмін-панель: посилання «Адміністратор» унизу сайту.' -ForegroundColor Cyan
Write-Host 'Tor конфігурація не змінювалася; Onion адресу не чіпали.' -ForegroundColor Green
