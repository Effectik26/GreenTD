# VOIDWARD TD RC11 — 3D map and day bar hotfix

RC10's real renderer was reproduced with a deliberately delayed Veyron model on South Study at medium quality. `guardian()` threw because `casting.source` was not ready. Each failed landscape bake added terrain, forest and other scene objects before failing; it retried every animation frame. This explains the initial blank map and can incur severe redundant rendering costs after eventual loading.

- Prewarm Veyron from the lobby; before building high-quality Pass-family maps wait for the guardian asset to settle, with a safe existing sentinel fallback if missing/timed out. No repeated partial landscape bakes. HUD displays loading until first successful frame.
- Delay actor prewarm until first map paint; allow active software-renderer frames without the old 42/105 ms hard throttle and show SW/GPU in F8 diagnostics. Hardware render path and visual assets unchanged. Physical GPU performance remains to be measured on the player's PC.
- Preserve the day/night dial DOM node across HUD updates within a phase; new phase starts at the authoritative fraction. Not a gameplay/timer change.
- Actual packaged RC10 baseline raised guardian/ward/landscape exceptions at delayed asset; patched South Study rendered once (76 static children), a real tower built, no page errors. Day bar live wave test reproduced 3 baseline node replacements and zero after fix.
- Native CI now also waits for a fully rendered map and runs South Study, instead of treating HUD alone as proof of rendering.
- Steam preparation from RC10 preserved; stable release unchanged.
