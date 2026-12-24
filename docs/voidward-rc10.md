# VOIDWARD TD RC10 — подготовка к Steam

RC10 is a private/test-branch candidate, not a Steam release.

- Account-scoped Steam save folder for a real authenticated AppID; local and 480 development profiles remain separate from Steam accounts. No automatic shared-profile migration.
- 100 stable achievement API names prepared for the initial Steam limit. Local game retains 121 achievements. Mirror only earned canonical IDs via trusted main-process profile store, with known-name checks, throttled retry and read-back. Optional configuration disabled without AppID/registered definitions.
- Auto-Cloud setup is ready to configure per Steam ID (two exact save files), pending actual Steam test. Store page, SteamPipe and playtesting require the partner account/AppID.
- Default menu continues to use authorized CC0 RC9 theme. User's private Suno replacement is not distributed with this branch until commercial rights are confirmed.
- No game mechanics, authority, wire protocol, existing local save IDs or stable release changes.

- Added 176 English glossary entries, explicit dynamic talent and achievement labels, reward and rank counters, Curse profile texts, match summaries, Steam errors and network toasts; the UI now translates them rather than relying on whole-string DOM fallback. Other languages remain partial; do not advertise 21 complete translations.
