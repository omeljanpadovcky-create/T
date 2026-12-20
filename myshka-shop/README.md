# MYSHKA SHOP

Windows installer and local order-capture storefront for the existing MYSHKA-ONION Tor/Caddy setup.

## Install

Open PowerShell and run:

```powershell
Set-ExecutionPolicy -Scope Process Bypass -Force
Invoke-WebRequest "https://raw.githubusercontent.com/omeljanpadovcky-create/T/main/myshka-shop/install.ps1" -OutFile "$env:TEMP\\install-myshka-shop.ps1" -UseBasicParsing
& "$env:TEMP\\install-myshka-shop.ps1"
```

If Node.js is missing, run `winget install OpenJS.NodeJS.LTS`, open a new PowerShell window, and rerun the installer.

The installer downloads the app to `C:\\MYSHKA-ONION\\shop-app`, asks for an administrator password, starts the Node server, backs up the existing Caddyfile, and configures Caddy to proxy port 8080 to port 3000.

## Included

- Product catalogue, search, categories, sorting
- Browser cart and order form
- Server-side order validation and stock updates
- Admin login, order list/status updates, and product creation
- Local JSON storage under `shop-app\\data`

## Important

This is an order-capture MVP. Online card payments, shipping-provider APIs, notifications, backups, and automatic Windows startup are not configured. Tor configuration and existing onion service keys are not changed by the installer. Keep the admin password private.
