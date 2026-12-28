# JW337 — bounded worker raster candidate (isolated, not PR6 integration)

2026-12-27 EST. Exact current PR #6 b8f30c489b1d41904b2a86bacce67d33bb1793db,
tree ad70d43ca13929eef683a4b6bea1de28b42f4893; main
61d59c95257b862edd2603578142b05ed9a9bb63. All six hosted runs complete:
five successes; push browser 52190950752 failed (228/2/2). Strict push
52190950800 and PR 52190952315 passed, kernel push 52190950694 and PR
52190952346 passed, PR browser 52190952358 passed (230/0/2).
PR checkout e20b179f307d9157f71feaf3fa9938c2c4bfa3fe is the synthetic
merge with the exact same tree and expected two parents. No stale result
substitution. Both artifact ZIPs verified:
- Push 18008603552 sha256 095526d5331a527ea85670187a46b7b27acc0f34645e06d49ee6886138668426
- PR 18009411143 sha256 7dd0a3f67206ac558dca4b45fdbfd9c9296a1af1cf777e96520a4c70de91e56f

PR WebKit GPU frame p95/p99 32/35ms, Canvas 28/61ms. Push GPU 41/54ms;
Canvas 34/83ms (both fail unchanged gates 33.4/66.7). Push's longer run
and HUD-hidden/presentation diagnostics support browser scheduling/composition
pressure, not a demonstrated native GPU timing attribution. Promotion and
panel containment did not consistently improve it. Do not rerun selectively
or loosen gates; no main merge/deployment.

## Actual worker architecture

Independent worktree based on exact JW336 PR head, not integrated.
Narrow kernel/camera read authority to terrain-only model. Capture only
the guarded ray region (bounded overlapping v2 chunk references, bounded
legacy cell lookup), preserve explicit air/solid edits and generator,
exclude inventories/receipts/entities. Dense region >4096 edits falls
back synchronously without truncation. Use same camera, ray DDA, colors,
depth and opaque rows in a real module Worker. Transfer buffers, reserve
bounded worker ray cache and one in-flight result via shared owner;
validate ID/dimensions/type/opaque coverage, reject stale/duplicate
results, time out, terminate on cancellation, suspend/exit and recover
deterministically. Worker prepare is asynchronous; no pre-render of a
test-only scene or change to quality/cadence/sample windows.

Prototype integrated first-person path retains previous whole presented
frame while pending; publishes only matching graph revision, and uses
the exact synchronous path during movement/superseded work to prevent
starvation. Pending first-person label and busy state reflect actual
publication, not merely button selection. Versioned world and camera
authority still guard terrain commands. Worker resource ownership
included in same budget. Main-thread copy preserves old RGB for alpha-0
samples. Profile records all RAF intervals, and switch latency only when
a frame actually draws. Classic/GPU renderer otherwise unchanged.
The prototype still needs continuous moving-camera async optimization,
bounded visible acknowledgement/in-flight timing evidence and broader
independent review before integration.

## Evidence (retained negative results)

Initial paired feasibility on Chromium and WPE WebKit: 5 scenarios ×
5 repetitions per engine, identical RGBA, Float32 depth and coverage;
world edits, legacy, rotation, boundary. WebKit normal portrait cold
attached sync max 137ms vs worker max 25ms; job ready 76ms, worker
transfer+present 13–34ms. Chromium max 83.2 vs 16.7ms. Isolated proxy;
does not certify app or physical Safari. Typed worker kernel/build 163/163
and direct browser worker tests 2/2. Integrated kernel/build 163/163;
pending resize/exit/suspend, cancellation and typed worker tests 4/4
Chromium/WPE. Focused 15/16 (only sustained WPE frame gate failed); all
targeting, exact underlay, interruption, orientation and Chromium
acceptance passed. First integrated local WebKit budget repeats:
41/67, 29/51, 75/95ms (1/3), synchronous walking draw p99 11/15/15ms.
Another focused run WebKit 91/381ms, walking draw p99 14ms, switch 129ms;
Chromium 16.7/33.4ms passed. Evidence shows CPU improvement, but **no
consistent frame/compositor certification**. Native physical device,
input-visible (including switches), sustained memory and full browser
suite are open. All negative data kept. Do not integrate on PR6 until
existing unchanged budgets and all browser gates pass reproducibly.

Next: measured native presentation and runner pressure against identical
world and HUD, improve generation-coherent moving-camera projection
without losing input, certify full attached end-to-end latency and
adversarial recovery. Production HOLD, no spend or save mutation.
