# JW300 permanent game production instructions

Build Jozef’s World Reborn as one persistent family civilization adventure.
Follow docs/MASTER_GAME_PRODUCTION_CONTRACT.md (JW300/JW310/JW354). Check any active
production/JW310_INTEGRATION.json lease before modifying shared renderer files.
Read docs/DEVELOPMENT_ROADMAP.md, production/ENGINEERING_CHECKPOINT.md and the
latest entries of production/MASTER_PRODUCTION_REGISTER.md before changing code.
The roadmap is the sole dependency-ordered work queue; the register is historical
evidence, not a competing plan. Keep prior open gates open until directly proven.

- Preserve production HOLD. No merge, deployment, recurring costs, family-save
  overwrite or security/release-gate change without explicit authorization.
- Preserve valuable existing implementations and user edits. Inspect main and the
  exact PR head before integration. Use isolated worktrees for independent tasks;
  serialize modifications to shared contracts, lockfiles and integration surfaces.
- Strict TypeScript and checked package boundaries are mandatory. The canonical
  simulation owns world state; renderers only project it. Preserve deterministic
  commands, replay, durable receipts, transactional recovery and legacy formats.
- Explicitly bound computation, queues, caches and allocations. Every graphics
  resource needs an owner and deterministic disposal. Browser WebKit is useful
  evidence but never substitutes for native iPhone Safari acceptance.
- Reproduce material defects, add meaningful regressions, implement a coherent
  slice, run focused then integrated checks, and review the final diff independently
  against requirements. Never loosen correctness assertions or omit slow samples.
- JW354: prioritize enjoyable controls, camera, exploration and the Founding Valley.
  Protected preview frame p95/p99 40/83.3 ms; production 33.4/50 ms, both from
  identical unrounded evidence. Preserve all other gates. Preview-only success
  never authorizes production. Use JOZEF_PERFORMANCE_GATE=production explicitly
  to enforce production frame bounds; record misses and tighten with real evidence.
  Do not block every playable preview on a production-only optimization target.
- Use npm test for boundary/type/build/kernel verification; npm run test:browser
  for Chromium and mobile WebKit. Build/test commands share .typed-build: serialize
  them. Node 22.13+ is needed for SQLite. Serve only .typed-build, never source.
- Six hosted workflows means TypeScript, kernel and browser on both push and PR
  events for one final head; record run IDs, checkout SHAs and results. A PR event
  may execute a synthetic merge: record that distinction. Successors need new CI.
- Update the checkpoint after each verified milestone with exact base/source
  commits, commands, results, measurements, unresolved defects and next task.
  Never fabricate certification or claim inaccessible device/restore tests passed.
- Finish each dependency operationally and test it before expanding dependents.
  Original assets/audio only; no conventional player accounts or paid services.

Independent artistic production and renderer benchmarks may proceed alongside
certification under JW310. Never claim software GPU evidence is native hardware.
Benchmark SDK downloads remain test-only and pinned; production must work offline
after static assets load. Keep private previews separate from production HOLD.

## JW400 — engine reconstruction (owner-authorized)
Follow the permanent JW400 section of docs/MASTER_GAME_PRODUCTION_CONTRACT.md
and its dependency-ordered roadmap. Actual playable vertical slices outrank
documentation-only activity. Do not call a feature shipped until the exact
served build is exercised. The first isolated implementation depends on JW384;
do not alter its certified/under-certification head for unrelated changes.

## JW431 — reference-driven exceptional engineering cadence

Treat the owner-approved latest Valley concept in the production contract as
the experiential acceptance target. Prioritize a completed playable vertical
slice (movement, digging, building, world feedback) over isolated cosmetic
claims or breadth. Keep civilization, technology, infrastructure, agriculture,
sports, careers and character progression in the authoritative roadmap;
never substitute a standalone prototype for the repository's game.

For each source slice:
1. Verify remote main and predecessor PR/tree, open certification failures,
   leases and dependency order. Work on an isolated non-force branch.
2. Reproduce the problem or define a concrete interaction acceptance test;
   capture the baseline before changing code. Prefer exact canonical output
   equivalence when optimizing, and explicit approval for intentional changes.
3. Implement the smallest complete subsystem boundary; use deterministic
   correctness, adversarial/recovery, ownership and real integration tests.
4. Compare before/after on the same fixtures; include sample counts, raw
   timing distribution, output digests, bounded memory and limitations.
   For Surface Nets use tools/benchmark-valley-surface.mjs after the typed
   build, with an optional predecessor build directory. Node timings are
   CPU reconstruction evidence, not frame or native-device certification.
5. Review the actual diff and run the full test suite. Publish the exact
   tested tree, preserve previous PRs, attach evidence and maintain the
   checkpoint/register. Do not declare a feature playable unless the served
   build exercised it; do not call draft CI complete or merge prematurely.

Respect existing gates, canonical authority, zero-cost infrastructure,
production HOLD and owner authorization. Do not widen acceptance budgets to
turn failed certification green. Carry forward unresolved dependencies explicitly.
