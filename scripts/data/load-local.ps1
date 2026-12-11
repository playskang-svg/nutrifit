$ErrorActionPreference = 'Continue'
cd C:\Window_DEV\github\_wt\nutrifit-pillyze
$log = '.data-build\load-local.log'
"start $(Get-Date -Format o)" | Set-Content $log
pnpm exec wrangler d1 execute nutrifit-data --local --file migrations-data/0001_init.sql 2>&1 | Select-Object -Last 3 | Add-Content $log
$m = Get-Content .data-build\manifest.json -Raw | ConvertFrom-Json
foreach ($f in $m.files) { "file $f $(Get-Date -Format T)" | Add-Content $log; pnpm exec wrangler d1 execute nutrifit-data --local --yes --file ".data-build/$f" 2>&1 | Select-Object -Last 2 | Add-Content $log }
"done $(Get-Date -Format o)" | Add-Content $log
