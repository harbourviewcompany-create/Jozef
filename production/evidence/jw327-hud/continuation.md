# Independent mobile HUD correction — JW327-HUD

**Production HOLD. Independent review branch; not a certified PR #6 successor.**

Base: exact PR #6 head `5d3e7980263556410017aee83125353d1d969ddc`, main
`61d59c95257b862edd2603578142b05ed9a9bb63`, synthetic merge
`231322471d761e136294abec472ac4344b72e323`. Base advances JW326 by three
commits. Checked every changed file since `518bf9c3b1e9511c501d0e2c9a8776754f712e7e`
against Git blob IDs when synchronizing local source. Preserve newer audio-in-journal,
transient save notice, invite and archive changes. Active render source untouched.

## Real device observation, 2026-12-27

Owner provided ten iPhone gameplay screenshots (IMG_7944 through IMG_7953),
from the JW326 protected preview. They show Classic/Valley/Frontier switching,
visible weather, movement, changed inventory, and a save notice. They are visual
observations, not verified command receipts or native multitouch/endurance proof.

Material UI observations: oversized upper-left panels, Classic/Valley audio and
menu overlap, persistent notices over avatar, tall lower-right button tower, and
large directional alternatives plus joystick. Newer base already relocates sound
into the journal and makes routine save notices transient; retain those corrections.
Native terrain/camera art issues still open: coarse repeated forms, flat terrain
material/light, foreground tree occlusion of character, lack of convincing contact
shadows, thin environmental landmark vocabulary. Do not claim solved by HUD.

## Scope

- Single safe-area grid on the existing viewport shell; full-stage canvas remains
  independent of layout. Natural header/objective row sizing, compact typography,
  no additional canvases, backdrop filters, image assets or per-frame JS.
- Two-column lower action dock, same action IDs and handlers, 44 CSS px minimum
  touch sizes, clear central terrain corridor; optional directional controls intact.
- Status row near objective instead of over avatar. Preserve existing save notice
  fade, live-region text and journal synchronization. Sound stays in journal.
- Scrollable journal and existing perspective selectors. Inert GPU-only camera
  button while menu open, consistent with existing inert canvas/nav controls.
- Five new browser cases per project check real DOM boxes, hit-testing, touch target
  size, long text, shared control IDs, journal access, direction alternatives,
  pause, camera toggle, orientation and unchanged accepted-command marker. Attach
  screenshots and geometry to existing CI results. No existing tests or budgets
  changed. Local node syntax verification passes.

## Evidence / unresolved gates

`npm test`: strict boundary + TypeScript + build and **139/139 unit/kernel tests**.
Attempted local browser suite could not launch: system Chromium wrapper points to
missing `/opt/codex/browsers/chromium/chromium`; Playwright downloads not available
in this workspace. No local candidate screenshots or browser pass claimed.
Hosted branch push CI required, peer review and visual inspection of CI screenshots
required; integrate only after no new functional regressions and with awareness of
ongoing renderer work. No deployment/merge or production activation authorized.

Current base CI: strict TypeScript and kernel push/PR pass (52129575972,
52129575849, 52129582139, 52129581923). Browser push 52129575861 job
161192981816 checked out base exact SHA; PR 52129581904 job 161193002092 checked
out synthetic merge SHA. Each 193 passed, 2 skipped, 1 failed solely WebKit GPU
frame p95 (38 ms over 156 samples / 36 ms over 165 samples, limit 33.4 ms).
No six-workflow success, retained heap or full physical-device acceptance claim.

Owner's prior JW326 synthetic Safari diagnostics (Library file
`libfile_feb118e585f08191b4ab1a588e2f8f8a`, SHA256
`0542d07982f3ab1a1ae6d4554ff9ccea86c42c226cb65ec838a4588b82e39589`)
reference attached p95/p99 19/33 ms; experimental 17/17 ms; 48 samples each,
exact pixels/picks and accounted zero live allocations after disposal. Native timer
queries unavailable; not a gameplay benchmark. Keep reference renderer default.

Next: review exact branch CI and attachments, correct actual layout regressions,
then integrate via PR #6 owner. Continue independent camera-occlusion investigation
and versioned authored environmental mesh/material work only on stable authority.
