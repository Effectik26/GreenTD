# Steam developer integration — RC6
Current standalone package has Steam integration **disabled until a real AppID and the pinned Windows native adapter are configured**. Existing solo, LAN and VPN remain available. This is not a public Steam release.

## Features implemented
- Public, friends-only and invite-only lobby creation; searchable public lobbies, mode and difficulty filters; Quick Play chooses an open matching lobby or creates one.
- Lobby metadata is versioned; member count, owner, slots, map, difficulty and mode are validated on join; search excludes full, wrong wire/schema and started rooms.
- Steam overlay invitations and GameLobbyJoinRequested; launch via +connect_lobby <id> is queued for acceptance. Friends choose the actual invite in the overlay.
- The Steam channel uses SteamNetworkingMessages, reliable send flag 8 and Relay initialization. Main process checks Steam-authenticated lobby ownership/membership. The host still runs the existing authority; local host uses existing in-process pair. No TCP port is opened for Steam rooms. Real game commands and compressed snapshots go through the same worker protocol, bounded packet sizes and nonce-based connection IDs.
- Map and difficulty in existing lobby can be modified by host; guest ready controls unchanged. Public rooms are closed to fresh joins during gameplay. Owner departure terminates session safely; no misleading host migration. Reconnecting existing member can re-use session token while remaining in the Steam lobby.
- Current player profile remains local. Steam backend does not provide authoritative persistent stats or anti-cheat. Public hosting is not resistant to a malicious modified host; Steam achievements, dedicated-server/fraud protection, versioning and commercial release checklist are future stages.

## Developer setup (Windows x64)
1. Complete Steamworks partner onboarding and create the app, obtain the real AppID and make it accessible to tester accounts. No Steam passwords or API keys are needed in the game. Do not publish until asset/licensing issues are resolved.
2. Use SETUP-STEAM-DEV.ps1 -AppId <your AppID> -GameFolder <extracted VOIDWARD-TD> from PowerShell on your development PC. It pins @hagicode/steamworks.js 0.4.0 and verifies SHA-512 before extracting its Win64 binary, Steamworks redistributable, license and adapter loader into the fixed local steam-native folder. It does not use Node on the player machine. Use native dependency only in the authorized Steamworks environment after reviewing redistribution terms; do not put SDK files in GitHub stable releases.
3. The game reads resources/app/steam-app.json and compares the AppID supplied by Steam if present. Real Steam deployment must have its own actual AppID, not 480. The optional developer flag -DevPrivate480 is for invitation-only Spacewar sandbox, no quick search or public lobby; do not ship that setting.
4. Set launch executable in Steamworks to VOIDWARD-TD.exe, Steam sends AppID and lobby launch parameters. Use two suitable Steam accounts/devices, Steam Overlay enabled, test creation, invitations, public discoverability, quick join, reconnect, 2–4 player match, close and return. Verify Steam Overlay in actual Windows/Electron display mode and Steam Datagram Relay connectivity. No credentials are needed by our assistant.
5. When preparing SteamPipe depots, include the pinned adapter redistributable once terms are cleared. Do not ship steam_appid.txt or Spacewar development flag. Test downloaded build through Steam, then prepare store page, content survey, assets licenses, install/launch and compatibility.

## Primary API docs
- Steam lobbies and invitations: https://partner.steamgames.com/doc/features/multiplayer/matchmaking
- Reliable messages/P2P/relay: https://partner.steamgames.com/doc/api/ISteamNetworkingMessages
- Steam networking overview: https://partner.steamgames.com/doc/features/multiplayer/networking
- Adapter source/MIT: https://github.com/HagiCode-org/steamworks.js ; pinned npm package https://www.npmjs.com/package/@hagicode/steamworks.js/v/0.4.0. Steam API redistributable subject to Steamworks SDK terms.
## Verification limits
Automated fake native SDK tests exercise real authority and actual messages, but do not simulate a Valve network or authenticate actual Steam accounts. Actual Steam login, friend invites, server discovery and relay must be verified with two real tester accounts. No live Steam integration was claimed before this.
