# JW401 — Valley adventure integration (2026-12-30)

Owner's physical iPhone feedback on Valley First Camp establishes the gameplay
feel as the standard for the *larger* Reborn game. Base main
48f65f58065aecc68e92d9451c9c56ac2423c3c6 (PR13 merge); isolated branch
engineering/jw401-valley-adventure. No merge, deployment, infrastructure cost
or production activation.

| Reference behavior | Integrated implementation | Remaining evidence/work |
|---|---|---|
| Large radial analog pad | Geometry-derived travel, proportional deadzone, single active pointer, cached geometry, camera-relative projection | Physical simultaneous touch; current authoritative movement still grid commands |
| Fluid walk | Receipt-bound presentation cadence/analog heading, no speculative durable positions | Native latency and continuous world collision/locomotion |
| Third-person close/wide | Explore/overlook spring arms and original geometry; same projection/picking and occlusion ownership | Screenshots show stylized geometry, but terrain steps can occlude companion legs; smoother terrain and grounded pose acceptance remain open |
| Stable mobile rendering | Bounded adaptive viewport caps 720/640/540, slow pressure and recovery hysteresis, rounded player silhouettes with quantized animation geometry phases | Exact hosted frame budgets and native GPU measurements; not an FPS claim |
| Integrated exploration | Explicit adventure launch and menu, same canonical terrain, progression, commands, local journal and Classic view; WebGL2 failure remains playable | Broader contextual crafting/construction and chapter experience remain work, not a completed game |

New mesh geometry is original procedural work, not the reference model files.
No new dependencies, separate world authority, extra save schema or hosting.
Default existing mode retained pending native owner comparison.

## Verification

- npm test: strict TypeScript, import boundaries, generated build, 277/277
  local tests (5 new); existing regression tests retained.
- Three focused browser cases passed in 18.9 s: official Playwright Chromium
  headless shell, SwiftShader, 390 x 844 viewport. Adventure startup/perspective
  switches and unchanged canonical revision; joystick movement and durable
  reload; forced no-WebGL2 compatibility. Local WebKit needs unavailable
  host libraries, not certified. Hosted Chromium and WebKit required.
- Actual 390 x 844 local screenshots visually reviewed for explore/overlook:
  terrain, foliage, rounded figures, HUD and larger radial pad visible.
  Companion lower body partly occluded on stepped terrain. This is not visual
  parity with the reference nor physical iPhone acceptance.
- No relaxation of gameplay/production frame-time, latency or durability gates.

Next: hosted exact-head push and PR certification; independent owner iPhone
comparison before any default change. Continue real continuous canonical
locomotion, terrain and context-aware interactions in the existing game.
