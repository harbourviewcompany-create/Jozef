# JW340 — camera-relative locomotion correction checkpoint — production HOLD

Base merged main d3d38365752a518a5b42ae613a4d576cac0958c0 (PR6).
Existing isolated branch fix/jw340-camera-relative-joystick parent
 e0c357230f2d03df1bad54405b9ce071cf6409e3. Issue #7 records user
reproduction. Prior push strict 52205539352 and kernel 52205539320 pass;
browser 52205539329 fails (old compass-axis concurrent input assertions,
WebKit GPU frame p95 38ms > 33.4ms). No thresholds loosened.

This successor replaces the cardinal joystick selector with radial intent,
proportional bounded cadence, current camera-ground projection (including
third-person yaw offset), inverse isometric ground projection and balanced
legal cardinal commands. GPU actor facing follows committed movement.
Keyboard/access controls remain world-axis; the kernel and persistence
contracts are unchanged. No live family saves modified.

Local npm test 174/174 passed. Local focused browser attempt blocked by
missing browser executable, not a result on the implementation. New browser
regressions inspect actual persisted positions/receipts and native Chromium
contact ownership; prior obsolete directional expectations corrected with
independent projected direction. Obtain hosted push/PR exact-head workflows,
review browser artifacts and any failures; keep WebKit timing budget, physical
Safari, visible input latency, retained heap, two-phone and historical restore
open. Do not merge/deploy until verification; production HOLD.

Prior checkpoint preserved in production register and PR6 history.
