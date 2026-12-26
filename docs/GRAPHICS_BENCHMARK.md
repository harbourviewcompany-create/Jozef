# JW310 canonical terrain graphics comparison

This is an isolated comparative experiment, not a new simulation or a visual
milestone. The benchmark imports `createPhysicalWorld(17)`, `voxel`, the existing
`explorer` and gait APIs from the compiled game. It never writes a world or save.
The raw WebGL2 and Babylon paths draw the same 1,444-triangle, 4,332-vertex exposed
voxel-face mesh at 390×664 using equivalent vertex-color sunlight/fog shaders.
The camera follows the same bounded 120-frame yaw/pitch path in all three cases.
The harness checks that canonical world serialization is unchanged after rendering.
Cold compilation and rendering samples are included. No warm-up samples are removed.

## Reproduce

```sh
npm run build
node tools/graphics-prepare.mjs
node tools/graphics-run.mjs chromium /workspace/scratch/jw310-graphics
node tools/graphics-run.mjs webkit /workspace/scratch/jw310-graphics
```

The standalone runner serves only `.typed-build` on private loopback port 4331,
closes its browser/server, captures real rendered screenshots, checks nonblank
output, and verifies renderer disposal. The caller must ensure that port is free.
To run the same checks in the configured Chromium/mobile-WebKit browser projects:

```sh
JW_GRAPHICS_BENCHMARK=1 npx playwright test browser-tests/graphics-benchmark.spec.cjs --workers=1
```

The comparison is explicitly opt-in because its preparation downloads a third-party
SDK; it does not replace, skip, or relax any existing gameplay/frame-budget gate.
The preparing tool verifies pinned Babylon.js 8.39.0 against SHA-256
`de6affc40576e7cf701378ebbb43b076b67fa842495b78c93588cc4232338936`.
The 7,603,468-byte script is benchmark-only and never imported by the production
entry point. Babylon.js is Apache-2.0; upstream source/license:
https://github.com/BabylonJS/Babylon.js/tree/8.39.0 and
https://cdn.jsdelivr.net/npm/babylonjs@8.39.0/license.md.
The benchmark, shaders and canonical terrain screenshots are generated from
repository code; no downloaded artistic assets are used.

## Local measurement, 2026-12-26

Recorded source baseline: `b1b7614ea0bb339a663ba6b680825cb062f3554f` plus this
benchmark-only change. Node 24.22.3, Playwright 1.56.1 / Chromium 141, Debian 13.
GL reports **ANGLE Vulkan SwiftShader**, a software GPU implementation. These
measurements do not establish performance on native GPU hardware or iPhone Safari.
The full retained report and actual screenshots are under `benchmarks/evidence/`.

| Renderer | Init ms | Draw p95 ms | Frame p95 ms | Frame p99 ms | Buffer estimate bytes |
|---|---:|---:|---:|---:|---:|
| Existing CPU explorer | 1.0 | 48.0 | 50.0 | 83.302 | 633,600 |
| Raw WebGL2 mesh | 23.9 | 0.2 | 33.400000000000546 | 33.400000000000546 | 155,952 |
| Babylon 8.39 mesh | 77.4 | 1.9 | 33.399999999999636 | 50.100000000000364 | 173,280 |

Each renderer has 120 draw and 119 interval samples. Raw WebGL2's exact p95 is
slightly greater than the unchanged 33.4ms threshold; do not round that into a pass.
The ray path's CPU raster is adaptively lower resolution while the meshes render
viewport resolution. The CPU also draws its existing entity/target sprites; mesh
paths intentionally compare terrain only. Buffer estimates exclude browser/driver
allocations and are not total retained heap/GPU measurements. Canvas color/depth
estimate is separately reported. `gl.readPixels` happens after timing, for nonblank
output validation; submission time does not measure completion of GPU work.

The shared machine had other engineering activity. An earlier diagnostic CPU probe
had draw p95 8.8ms; its WebGL disposal check failed and was corrected by unbinding
the current GL program before deletion. That earlier probe is not the completed
comparison. Run-to-run variability means the table cannot prove a stable speedup or
assign the existing WebKit scheduling failure to a single cause.

All three completed paths rendered nonblank canonical terrain. Raw WebGL2 and
Babylon screenshots have matching geometric composition and material palette.
The terrain is intentionally simple: no PBR, shadows, vegetation, animated
characters, water or compressed textures are implemented by this benchmark.
Visual inspection rejects these screenshots as a cinematic Founding Valley
milestone. They establish a renderer seam and comparable geometry only.

## Architecture disposition

Measured evidence supports **provisionally evaluating a bounded WebGL2 terrain
mesh** as the production seam: much lower synchronous submission cost and no SDK
payload for this minimal feature set. Babylon remains a viable alternative when
PBR, shadows, skeletal animation and asset tooling are evaluated; this simple
flat-material comparison does not price the maintenance cost of implementing those
features in a custom renderer. Do not claim Babylon is broadly slower or inferior.
Do not remove the existing Canvas fallback or change world, inventory, collision,
commands, networking or persistence based on this experiment.

Local pinned WebKit cannot launch because the selected machine lacks required
system libraries. Run the opt-in browser experiment in hosted Ubuntu 24.04 with
`playwright install --with-deps chromium webkit`, then repeat on actual iPhones.
Require matched idle and moving-camera traces, native multi-touch, context loss,
recovery and aggregate allocation evidence before final architecture selection.
Production HOLD and all existing exact-head/native-device/endurance gates remain.

Verification: `npm run build` passed; opt-in Chromium Playwright benchmark 3/3
passed, including nonblank image and resource disposal assertions. Local WebKit
launch failed before rendering because required libraries are missing; this is
an environment limitation, not a WebKit graphics performance pass.
