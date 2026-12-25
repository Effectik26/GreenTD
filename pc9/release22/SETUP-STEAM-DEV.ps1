# Developer setup only. The standalone archive does not redistribute the native
# Steam SDK library. Use an authorized Steamworks AppID and test account.
[CmdletBinding()]
param(
 [Parameter(Mandatory=$true)][UInt32]$AppId,
 [string]$GameFolder=$PSScriptRoot,
 [switch]$DevPrivate480,
 [switch]$EnableAchievements
)
$ErrorActionPreference='Stop'
if ($DevPrivate480 -and $EnableAchievements) { throw 'Achievements require your own real AppID, not 480.' }
if ($AppId -eq 0 -or ($AppId -eq 480 -and !$DevPrivate480)) { throw 'Provide your own Steamworks AppID. Spacewar 480 requires -DevPrivate480 (invite-only development).' }
$root=(Resolve-Path -LiteralPath $GameFolder).Path
$app=Join-Path $root 'resources\app'
if (!(Test-Path (Join-Path $root 'VOIDWARD-TD.exe')) -or !(Test-Path (Join-Path $app 'steam-app.json'))) { throw 'Select the extracted VOIDWARD-TD 0.24.0 folder.' }
$native=Join-Path $app 'steam-native'
if (Test-Path -LiteralPath $native) { throw 'steam-native already exists; preserve its contents and remove it manually if you intend to reinstall.' }
$tarball='https://registry.npmjs.org/@hagicode/steamworks.js/-/steamworks.js-0.4.0.tgz'
$integrity='wnNslDJU/e9UjWDx42FAzpAnp+vti9c7q71NUES6BO/6+WljtnVocUERtyV3uLjV8eW5P60LmcnKwWfN2bMgdw=='
$temp=Join-Path ([IO.Path]::GetTempPath()) ('voidward-steam-'+[Guid]::NewGuid())
New-Item -ItemType Directory -Path $temp | Out-Null
try {
 $tgz=Join-Path $temp 'steamworks.tgz'
 Invoke-WebRequest -UseBasicParsing -Uri $tarball -OutFile $tgz
 $actual=[Convert]::ToBase64String([Security.Cryptography.SHA512]::Create().ComputeHash([IO.File]::ReadAllBytes($tgz)))
 if ($actual -cne $integrity) { throw 'Steamworks package integrity check failed.' }
 & tar.exe -xzf $tgz -C $temp package/index.js package/package.json package/LICENSE package/README.md package/dist/win64/steamworksjs.win32-x64-msvc.node package/dist/win64/steam_api64.dll
 if ($LASTEXITCODE -ne 0) { throw 'Cannot extract pinned Steamworks package.' }
 Move-Item -LiteralPath (Join-Path $temp 'package') -Destination $native
 $config=@{appId=[uint32]$AppId;developmentAppId480=[bool]$DevPrivate480;achievementsEnabled=[bool]$EnableAchievements}
 $json=$config | ConvertTo-Json
 [IO.File]::WriteAllText((Join-Path $app 'steam-app.json'),$json,[Text.UTF8Encoding]::new($false))
 Write-Host 'Developer adapter ready. Start Steam, ensure the account owns this AppID, and launch the game from a private Steam test build. Do not distribute this addon outside Steamworks terms.'
} finally { if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Recurse -Force } }
