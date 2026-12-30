[CmdletBinding()]
param([string]$PlaytestAppId, [string]$WindowsDepotId)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
if (!$PlaytestAppId) { $PlaytestAppId = Read-Host 'VOIDWARD TD Playtest AppID (child app only)' }
if (!$WindowsDepotId) { $WindowsDepotId = Read-Host 'Playtest Windows x64 DepotID' }
foreach ($value in @($PlaytestAppId, $WindowsDepotId)) {
    if ($value -notmatch '^[1-9][0-9]{0,9}$' -or [long]$value -gt 4294967295 -or $value -eq "480") { throw "Enter a valid, non-sandbox Playtest ID." }
}
if ($PlaytestAppId -eq $WindowsDepotId) { throw 'The application and depot must have distinct IDs.' }
$base = Split-Path -Parent $PSScriptRoot
$dest = Join-Path $base "SteamPipe-$PlaytestAppId-$WindowsDepotId"
if (Test-Path -LiteralPath $dest) { throw 'Output already exists. Move the previous SteamPipe folder before rebuilding.' }
$utf8 = New-Object System.Text.UTF8Encoding($false)
$manifest = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'files.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$temp = Join-Path $base ('staging-' + [guid]::NewGuid().ToString('N'))
[void][IO.Directory]::CreateDirectory($temp)
try {
    foreach ($row in $manifest) {
        if ($row.file -notmatch '^(Content/|Tools/steam-native/)[-a-zA-Z0-9_./ ]+$' -or $row.file.Contains('..')) { throw 'Invalid path in build list.' }
        $file = Join-Path $base $row.file
        $relative = $row.file -replace '^Tools/steam-native/', 'Content/resources/app/steam-native/'
        $outFile = Join-Path $temp $relative
        [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($outFile))
        [IO.File]::Copy($file,$outFile)
        if ((Get-FileHash -LiteralPath $outFile -Algorithm SHA256).Hash -ne $row.sha256) { throw "Unexpected file contents for $file. Extract a clean kit." }
    }
    $config = [ordered]@{appId=[uint32]$PlaytestAppId; developmentAppId480=$false; achievementsEnabled=$false}
    [IO.File]::WriteAllText((Join-Path $temp 'Content/resources/app/steam-app.json'),($config | ConvertTo-Json),$utf8)
    [void][IO.Directory]::CreateDirectory((Join-Path $temp 'Output'))
    foreach ($preview in @(1,0)) {
        $name = if ($preview) { 'Preview.vdf' } else { 'Upload.vdf' }
        $vdf = @"
"AppBuild"
{
    "AppID" "$PlaytestAppId"
    "Desc" "VOIDWARD TD Playtest 02.5 Singularity v0.24.3 Win64 Classic 18 + Curse 10, max level 10"
    "Preview" "$preview"
    "ContentRoot" "Content"
    "BuildOutput" "Output"
    "Depots"
    {
        "$WindowsDepotId"
        {
            "FileMapping"
            {
                "LocalPath" "*"
                "DepotPath" "."
                "recursive" "1"
            }
        }
    }
}
"@
        [IO.File]::WriteAllText((Join-Path $temp $name),$vdf,$utf8)
    }
    [IO.Directory]::Move($temp,$dest)
} finally {
    if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Force -Recurse }
}
Write-Host "SteamPipe files prepared locally in $dest"
Write-Host 'Windows launch option: VOIDWARD-TD-Playtest.exe'
Write-Host 'Nothing uploaded. Review Preview.vdf before using Upload.vdf.'
