# JW300 permanent game production instructions

Build Jozef’s World Reborn as one persistent family civilization adventure.
Follow docs/MASTER_GAME_PRODUCTION_CONTRACT.md (JW300/JW310). Check any active
production/JW310_INTEGRATION.json lease before modifying shared renderer files.
Read docs/DEVELOPMENT_ROADMAP.md, production/ENGINEERING_CHECKPOINT.md and the
latest entries of production/MASTER_PRODUCTION_REGISTER.md before changing code.
The roadmap is the sole dependency-ordered work queue; the register is historical
evidence, not a competing plan. Keep prior open gates open until directly proven.

- Preserve production HOLD. Do not merge PR #6, deploy, incur recurring costs,
  overwrite family saves or weaken security/release gates without authorization.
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
  against requirements. Never loosen assertions or omit slow samples to get green.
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
