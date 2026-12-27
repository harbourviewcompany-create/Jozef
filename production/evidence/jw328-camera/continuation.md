# JW328 — obstruction-aware Frontier camera (independent candidate)

2026-12-27. Production HOLD. Parent PR6 exact head
`5d3e7980263556410017aee83125353d1d969ddc`, main
`61d59c95257b862edd2603578142b05ed9a9bb63`. Integration owner remains
responsible for PR6; this branch does not modify PR6. The prior private-preview
exception applied only to an older exact head and is not carried forward.

## Continuity and baseline

The screenshots provided by the owner show large nearby conifers obscuring
the model and much of the play area; this is not evidence of a simulation
collision defect. In the exact parent, GPU third-person eye distance was fixed
at 7.5 horizontal units and 2.2 units above the first-person eye, without
terrain/decor obstruction resolution. Picking already used the presented-eye
projection; maintain that authority.

Parent PR/push browser runs 52129581904 and 52129575861 each had 193 pass,
2 skip, 1 WebKit GPU frame p95 fail (36 and 38 ms respectively, limit 33.4).
Four strict/kernel workflows passed. Independent HUD candidate
`c4a4a054a2e7f275942faa24dd8a144c4e75ea2f` (same parent) passed all
three branch push workflows: strict 52149584359, kernel 52149584356,
browser 52149584362 / job 161257125589 (204 passed, 2 skipped, 7.9 min).
HUD screenshots still require visual/device review; not six PR6 checks.

## Implementation and review

- Sweep a fixed-length presentation arm from upper torso to original eye,
  querying only canonical intersected voxels in its bounded prism. Use
  conservative slab intersections with margin and retreat. Unobstructed
  eye/yaw/pitch remain identical; first-person path retains original arithmetic.
- Collect actual Float32 vertex extents for the existing trees/boulders
  in the original deterministic generator. No new geometry, material,
  randomness, resources, simulation collision or alternate world authority.
- Own at most 188 boxes (4,512 bytes) under RenderingResources. Publish
  bounds only after the corresponding decor upload succeeds. Failed
  reconstruction discards bounds; context loss and disposal release lease.
  Static solved arm reuses immutable result keyed by immutable terrain
  directory, seed/generator/version, pose/yaw; no terrain serialization.
- Render and pick through the same committed eye. Transition and failure
  invalidate stale lenses. Keep diagnostic option cameraObstruction=false
  for controlled comparison; do not extend it into a competing renderer.
- Review limitation: conservative object bounds can shorten the camera more
  than actual foliage. If focus begins in a volume or clearance is too short,
  the diagnostic flags it; the minimum-distance fallback is not a proven
  unobstructed view. This is not selective foliage fade, full native
  camera-visibility acceptance, or temporal spring smoothing. Preserve
  native review and visual readability as open requirements.

## Tests and measurements

Local `npm test`: strict boundary/type/build and 145/145 unit/kernel
tests passed, including six new camera tests: unoccluded exact eye and bounded
sweep, legacy/spatial edits incl. removal/negative/diagonal, nearest decor and
clearance diagnostics, budget exhaustion/interruption/disposal, immutable cache
invalidation, and bit-identical original Float32 decor outputs for three seeds.
New hosted browser regression checks canonical obstruction, cache recovery,
exact first-person RGBA and picks, independent projected picks, loss/transition
stale-pick rejection and owner release. It is syntax-checked but not executed
locally (browser executables absent).

Local Node synchronous microbenchmark, generated seed 17, 188 boxes, 500
warmups and 5,000 measurements per case: static cached p95/p99
0.000280/0.000372 ms; changing yaw/pose p95/p99 0.036743/0.191804 ms.
One bounds allocation, peak 4,512 bytes, disposed 0 bytes / 0 allocations.
These are isolated CPU calls, not GPU, compositor, input, gameplay frame,
or reliable retained-heap measurements. No thresholds or test samples changed.

## Next

Reconcile hosted exact candidate results; fix any camera or performance
regression without weakening thresholds. Review screenshot artifacts on
JW327 and new candidate physically on iPhone. Coordinate separate candidates
against the then-current PR6 head before integrating; reacquire all six
workflows on integrated head. If camera fallback remains obstructed, investigate
bounded per-object foliage visibility independent of authoritative terrain.
No merge, deploy, spending, family-save mutation or production activation.
