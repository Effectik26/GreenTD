# Curse TEST 04 — smooth spell motion
User clarified that overall match FPS was normal; only spell effects moved
in steps. The progress of meteor fall, impact expansion, zones, and mutation
alerts had been calculated directly from the authoritative elapsed timestamp.
The host sends fight snapshots at approximately 10 Hz. Graphics rendered at the
display cadence, but those positions and radii could only change with snapshots.

A separate client-only monotonic effect clock now anchors each event by its
stable ID and initial authoritative age, then advances using the render clock
on every frame. Repeated/replaced snapshots do not restart or rewind it.
Pause/sync and match reset are handled, and expired event membership and all
gameplay remain authoritative. Lightning thickness also animates by local
event progress. TEST 03's GPU pool, spell art, and all gameplay are preserved.

Regression test: one frozen simulation snapshot, six frames 1/60s apart.
Meteor height changes 10.000 -> 9.746 -> 9.496 -> 9.248 -> 9.004 -> 8.763;
impact radius 0.400 -> 0.423 -> 0.446 -> 0.470 -> 0.493 -> 0.516.
Resume, pause, repeated snapshots, and new match reset tested. A real software
WebGL stress run rendered six distinct frames and retained the TEST 03
180-instance budget. Actual FPS on the player's hardware not measured.
No stable release or gameplay modifications.
