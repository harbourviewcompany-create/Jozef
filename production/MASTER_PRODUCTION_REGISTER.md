# Production register
2026-12-17: 40.0 adopted in condensed repository contract; Founding Valley design direction established. Existing v1 kernel/runtime retained. Versioned geography module and regression test added, not yet wired into canonical world to avoid silently changing v1 terrain. Next: exact-head CI, explicit world generator version and migration, chunk storage, typed commands and entities, local durable storage, playable Classic 2D/3D. Legacy source audit and engine benchmarks outstanding. No playable chapter or physical device certification yet. Production HOLD.

Cycle 2: prior exact-head 4d4dbc8 CI passed. Founding world generator integrated with explicit generator=1; absent generator preserves legacy flat terrain. Snapshot rejects unknown generator. Command reducer copies affected collections instead of deep cloning; capacity guards added. Cross-perspective query and reload regression added at 92ddce7. Pending exact-head CI. Next: chunked transactional storage, typed entity contracts and actual movement. No durable storage or playable renderer yet. Production HOLD.

Cycle 3: 6560382 CI passed. Added 16-cube spatial addressing and sparse chunk edit primitives, entity identities and derived spatial index, deterministic subsystem cadence, regression tests, original SVG palette study and art bible. Modules not yet wired into canonical authority. Backlog: integrate versioned chunk snapshots and lossless migration; strict typed contracts; authoritative entity movement/collision; persistent simulation clock and multi-resolution economy; universal commands; durable saves and multiplayer; content pipeline, asset lifecycle, audio/accessibility; 100-year simulation and physical iPhone endurance gates; production art and playable 2D/3D. Geographic hierarchy and large-world precision require ADR and benchmarks. Production HOLD.

Cycle 4: 522322a CI passed. Canonical v2 chunk authority integrated, explicit v1 upgrade preserves generator, edits, receipts and inventories; snapshot validates chunk bounds and materials. Migration regression at 9f608b5 pending CI. Existing v1 creation remains default for compatibility; next wire entity state, movement, collision and persistent scheduling into v2, then make new production worlds v2. No historical family saves migrated. Production HOLD.

Cycle 5: e1bc61d CI passed. Physical world factory creates v2 terrain and two persistent player entities; runtime dispatches grid movement and scheduled gravity, restores clock, validates physical state. Initial discrete collision only; terrain commands still lack reach/occupancy checks, tick changes not revisioned, no durable storage, strict TS or renderers. Next correct these authority gaps and implement input/render projection and playable slice. Physical tests pending CI. Production HOLD.

Cycle 6: 00aedd0 CI passed. Terrain commands enforce reach and player occupancy. Classic slice and bounded surface projection share canonical state; local storage adapter validates snapshots and regression uses in-memory provider. Latest tests pending CI. No browser renderer yet; projection is not full 3D geometry. Next implement browser entry, touch input, rendering and actual local reload; address clock/revision and continuous physics, strict types and durable storage. Production HOLD.

Cycle 7: 99a77d5 CI passed. Browser entry, responsive CSS, Canvas Classic and isometric surface views, touch buttons, Classic mining/building, local save/resume and visibility suspension integrated. Isometric view is not immersive 3D; initial character rectangles and terrain colors are development visuals. Browser execution and physical devices unverified; crypto.randomUUID requires secure context. Next browser certification, movement/terrain interaction polish, actual 3D engine benchmark, original assets, durable storage and multiplayer. Production HOLD.

Cycle 8: c66e528 kernel CI passed. Added pinned Playwright Chromium and mobile WebKit browser workflow with actual mining, perspective switching, reload and page-error checks; failure traces/screenshots retained. Browser command IDs use getRandomValues and pointer bounds validated. Browser CI pending; physical iPhone not certified. Next inspect workflow evidence, fix failures, improve actual gameplay and original assets. Production HOLD.

Cycle 9: 3fe701c kernel passed; browser run 50219195965 failed before gameplay because Playwright 1.56.1 does not support Ubuntu 26.04. Pinned Ubuntu 24.04. Added transactional IndexedDB checkpoint adapter with previous checkpoint retention (not yet wired or tested), ADR-002 incremental typed architecture, renderer benchmarking and continuous physics. Next certify corrected browser workflow, integrate IndexedDB with non-destructive local migration and recovery, then typed contracts and actual gameplay/art. Production HOLD.

Cycle 10: e1cb66f kernel and browser workflows passed. Integrated IndexedDB into game startup and serialized checkpoint queue; existing local save imported only when no IndexedDB checkpoint exists, original local value retained. Browser tests wait for committed save and exercise previous checkpoint retention. New CI pending. No automatic recovery from corrupt primary, cross-tab writer fencing, or cloud durability yet. Next certify migration and recovery, typed engine contracts and gameplay. Production HOLD.

Cycle 11: 324ae42 kernel and browser workflows passed. Added grounded single-block step traversal with head clearance and idempotency regression; integrated original procedural layered landscape and illustrated character drawing into both views. Still discrete movement and initial art, not production animation. Latest CI pending. Next strict typed contracts, continuous physics, real 3D benchmark, checkpoint recovery and cooperative gameplay. Production HOLD.

Cycle 12: 3a6b858 kernel/browser passed. Strict TS 5.8.3 config, readonly discriminated world/command contracts, typed spatial and generic scheduler implementations, build publisher and strict CI; browser workflow compiles typed modules before gameplay. Existing checked-in JS remains compatibility baseline until generated artifact governance is implemented. Exact-head CI pending. Next migrate geography/entities/kernel/physical/runtime/snapshot/persistence/presentation, validate untrusted inputs, enforce dependency boundaries and generated artifact consistency. Production HOLD.

Cycle 13: a00c817 strict TypeScript, kernel and browser workflows passed. Migrated geography, entity indexing and authoritative terrain reducer to strict TS; preserve normal command fingerprints and generator arithmetic. New exact-head certification pending. Next physical runtime, snapshot validation, persistence, presentation and generated artifact governance. Production HOLD.

Cycle 14: 5b0dab0 strict TS, kernel and browser workflows passed. Migrated physical simulation, runtime lifecycle and snapshot validation to strict TS; parsed JSON enters as unknown, validates versioned terrain, inventory, receipts and physical state. Reject ambiguous terrain in both versions. Exact-head certification pending. Next persistence/presentation/input migration, generated artifact governance, runtime command validation and dependency enforcement. Production HOLD.

Cycle 15: a943f1b strict TS, kernel and browser passed. Added unknown command decoder and runtime gateway, typed IndexedDB/local persistence, malformed command regression. Advanced backlog: branded domain IDs and units, single generated source, locked dependencies, dependency enforcement, event journal and bounded receipts, writer fencing and recovery, ECS/multiresolution, workers, content pipeline, profiling/replay tools, 100-year and physical iPhone acceptance. Latest CI pending. Production HOLD.

Cycle 16: a3eb44c strict TS, kernel and browser passed. Added nominal domain identities and units with checked constructors, integrated command ID/revision decoding and runtime tick/revision/elapsed-time boundaries, negative compile-time tests. Serialized values unchanged. World snapshot fields, entity records and inventory remain primitive compatibility fields pending full propagation. Latest CI pending. Production HOLD.

Cycles 17–18: branded revision, inventory, entity and clock state; kernel CI now compiles TS. a6d0058 strict and kernel passed, browser pending at inspection. Typed Classic and terrain projections; scheduler moved into kernel, runtime compatibility re-export; AST-based package import boundary gate added to CI. Gate does not yet restrict individual exports or game JS. Next migrate game entry/art, remove JS duplicates, lock dependencies and certify. Production HOLD.

Cycle 19: fb53a09 all three workflows passed. Migrated game main and art to TS and extended compiler/publisher to game. Latest certification pending; checked-in JS remains until generated-only build verified. Permanent backlog: public API, locked build, transactional journal/replay, writer fencing, checkpoint recovery, versioned network, resource budgets, extension contracts, multi-resolution simulation, 100-year and 100k-command stress, two-hour and physical-device acceptance. Production HOLD.

Cycle 20 — Founding Valley local durability (isolated branch, production HOLD)

- Prior branch cbd5197 passed strict compilation, 13 kernel tests and four browser cases. Main 1b8a456 failed TS4111.
- IndexedDB atomically compares the expected checkpoint and journal, rotates the previous checkpoint and writes the next pair. A stale tab must reload. Failed writes pause play and retain pending input for Save retry.
- Journal v1 retains a base plus at most 32 timed commands or idle advances, rotating within 12,000 ticks. SHA-256 checks detect accidental damage. Recovery requires exact replay, preserving a damaged string separately. Incompatible journals stop loading. This is local recovery, not cloud backup or tamper resistance.
- Runtime retains 64–128 recent receipts after compaction. Older retries with the original revision fail stale. IDs outside this window are not a global uniqueness guarantee. Before network play, require authenticated actor sequence numbers and durable high-water marks.
- On Node 24 with 3,000 alternating horizontal moves, seed 17 and 32-character hex IDs, runtime snapshot size fell from 192,683 to 5,150 bytes (75 receipts). This excludes journal and backup storage. Local 15/15 tests passed using Node type stripping. Hosted verification pending.
- Next gates include generated-only builds, legacy recovery rehearsal, independent long-term history, cross-device synchronization, storage budgets, endurance and physical iPhone tests.

Cycle 21 — Compiler-only execution and recovery hardening

Removed 13 parallel JS implementations. Run npm install, npm test, npx playwright install chromium webkit and npm run test:browser. npm start builds and serves .typed-build on loopback with Python 3. Serve only that output for development. Source JS under game or packages fails the architecture gate. The compiler and Playwright versions are pinned directly. Transitive lockfile, clean deployment packaging and release acceptance remain outstanding.

Storage format marker prevents a missing journal being mistaken for a legacy save. Added browser coverage for legacy migration, 35 writes across rotation, missing head reconstruction and missing journal refusal. CI pending. Production HOLD.

Cycle 22 — Two-player local authority, isolated development only

8ed943d passed strict compilation, 15 engine tests and 8 browser cases. This slice adds a single Node 22.13+ host with built-in SQLite. SQLite transactions serialize actions and persist both actor cursors with a checksummed runtime snapshot. REST polling keeps the transport small in implementation, but sends full snapshots and requires traffic profiling. One active host only. Time advances on authenticated activity, capped at one second per gap. No offline time accrual beyond that cap. Rejected stale actions must be repeated deliberately. One in-flight action per client, retried while the page remains open. Pending actions do not survive tab closure.

For isolated testing, generate two independent random 32-byte hex strings locally, set VALLEY_P1 and VALLEY_P2 in the environment, then run npm run coop. Open http://127.0.0.1:8080/shared# followed by the corresponding secret in each of two isolated browser profiles. Pairing removes the fragment and sets a 30-day HttpOnly cookie. Keep secrets out of logs, commits and screenshots. Root stays solo. The default .valley/shared.sqlite is separate from legacy saves. Preserve this directory and both secrets across restarts. Never expose this development listener publicly. Only bootstrap an empty test directory.

Pending gates include hosted tests of this commit, encrypted remote transport, independent device revocation, durable offline outbox, authoritative failover, verified backup restore, real device concurrency and migration rehearsal. The Valley camera remains isometric. No production release or cloud resources.

Cycle 23 — Player-bound replay of interrupted shared actions

27d71a8 failed TS18046 and TS2379 in the renderer. 420eaa2 narrowed the solo snapshot before combining it with shared state. Strict, kernel and browser workflows passed. Local host only. Protocol 2 binds each intent to a world and expected player, while the host derives actual identity from the session. An IndexedDB entry is committed before sending, scoped to that world and player. The client replays it after fresh sync and removes only the matching entry following a validated result. A stale command never rebases. Rejected actions require deliberate input. Old protocol clients must reload, with unchanged SQLite storage format. Only one pending action is supported, with no speculative offline simulation. Local Node type-stripped tests passed 19/19. Hosted fault-injection verification pending. Production HOLD.

Cycles 24–26 — Preservation, independent moves, HTTPS pairing, streamed views and First Light

This entry and VALLEY_OPERATIONS.md supersede cycle 22 startup instructions. 0a7eaba passed 19 Node and 12 browser cases. 5e2de21 passed strict, kernel and browser checks. Explicit bootstrap and UUID pinning replace automatic world creation. Synthetic recovery verified independently in a fresh SQLite file. Protocol 2 permits crossing one intervening independent command, subject to live collision and resource checks. More distant or ambiguous actions still conflict. HTTPS is opt-in with a configured certificate and origin. Single-use pairing and server-side token revocation replace deterministic cookies.

The view protocol retains one delta baseline per actor and at most 27 nearby chunks per view. An unknown baseline requests a fresh view. No remote simulation writes originate in a client snapshot. The First Light chapter records who built the kiln, who lit it and when. Return home is a permanent shared ability. Local simulations verified two actors contributing across a backup restore. Five-minute automatic rotation retains 12 verified slots. Off-device recovery, large-world server performance, long sessions and physical iPhone acceptance remain open. Production HOLD.

27fd93c passed both push and PR integration checks including 14 browser cases. Latest changes add rotation and restoration coverage, a cross-camera surface interaction and browser evidence captures. Verify the final commit independently.

Cycle 27 — Incremental receipt transfer

Run node tools/stress-coop.mjs after building. In a synthetic loopback run with 200 pairs of simultaneous movements, both players advanced on every round, 400 retries were recognized as duplicates and both clients finished at revision 400. The 802 sync response bodies consumed 374,255 bytes versus 3,709,436 bytes for equivalent reconstructed full JSON envelopes on that run. ASCII test payloads only, excluding HTTP and TLS overhead. The server still reads full authoritative snapshots. Reload both clients with this build since the frame layout now separates receipt edits. Durable intent version and stored world schema are unchanged.

Cycles 28–29 — Mining traversal and regional SQLite storage

Verified the 0854b4f mobile screenshots and reproduced a four-block mining shaft blocking every horizontal move before First Light. f6a6659 added authoritative climbing and passed strict, kernel and browser checks after correcting an incomplete return path. Replay, ceiling, occupancy, reload and host retry tests cover this interaction.

New worlds and fresh restores store edited chunks separately. Existing worlds stay in their prior format until a deliberate fresh restore. Coordinates and content are checked, and inventory, receipts and edits share one SQLite transaction. The isolated 2,000-chunk benchmark took 1,731 ms for 50 movements on the previous storage path and 21 ms on the final local run. These are single Node 24 runs with synthetic data. Backups and cold startup still scale with total edits. Local tests verified rollback, damaged and missing terrain refusal, crossing into an edited region, full export and legacy conversion. The HTTP stress run accepted 400 independent actions and recognized 400 duplicate retries. Hosted checks pending. No production data or deployments changed.

Cycle 30 — Frame startup and resume

At 7fc8c36, 35 Node tests passed. The browser push passed 18/18, but PR integration failed 1/18 on Chromium reload. Playwright trace in run 50873028845 identified Invalid elapsed time from frame calling Runtime.advance. Animation frame time can predate performance.now sampled at module startup. Initialize and resume against the first animation timestamp and leave runtime validation intact. Added a browser test injecting an early timestamp on startup, resume and repeated reloads.

## Cycles 31–34 — First Harvest, cooperation and first-person terrain

Production remains on hold. First Harvest at a991c65 passed the hosted kernel, compiler and browser checks. The farm and cottage are persistent entities with one farmer on a fixed route. A shared authority pulse advances the world without requests. Isolated tests exercise duplicate submissions, host downtime, deterministic replay, save damage and restoration. Rotation at d41a4f3 adds multiple retention periods and milestone copies. Synthetic tests use 27 dated archives and restore the feast. Off-device recovery remains open.

One WebKit run at d41a4f3 remained at Light beacon after the click. The next change avoids replacing button text every tick and checks the transition immediately. Strict compilation caught nullable canvas capture at 5b9190d. The corrected c7995b4 passed hosted strict and kernel checks. It adds opt-in synthesized cues, a first-person camera and a mixed-view browser scenario.

The first-person renderer uses a bounded 300 by 204 CPU ray pass cached until camera, position or world revision changes. Each ray covers at most 12 blocks within streamed terrain. Picking shares the same traversal. This keeps the current Canvas lifecycle and avoids a second terrain model. Figures remain projected artwork with approximate occlusion. Compare sustained frame time, power and fidelity against a meshed GPU renderer on actual phones before treating this choice as final.

The most recent concurrency change supports eight revisions of independent peer input across restart. A local loopback run accepted 400 moves and classified 400 retries as duplicates. The 802 sync bodies transferred 373,698 bytes against 3,709,434 bytes for equivalent reconstructed responses. This excludes TLS, headers and change notices. See the PR for final hosted integration results.

Next gates in order are independent recovery and same-world rollback rehearsal, two physical iPhones on trusted HTTPS with interruption and sustained load, mobile frame and memory measurements, and family playtesting from spawn through bread. Broader citizen autonomy, trade, research, eras, sports, exploration content, full character animation, long-horizon simulations and historical migrations remain open. Keep original saves and deployments isolated.

## Cycle 35 — Protect acknowledged commands

The host now records each player's committed command sequence separately in devices.sqlite. Local tests refused a replaced database carrying the right ID and older commands, then opened the correct copy. Injected failure after world commit withheld the acknowledgement and a retry produced one move. The ledger cannot protect against simultaneous rollback of both databases. The c7995b4 PR browser workflow passed with both cameras. Inspection of mobile WebKit captures showed the initial gold marker partly clipped, so the initial downward pitch was reduced from 0.28 to 0.1 radians. Recheck the final revision before release.

## Cycles 36–38 — Recovery, device evidence and movement

At 50aa99e the mounted-volume CLI passed hosted strict compilation and kernel tests. Local Linux tests used the workspace filesystem and a separate temporary memory filesystem, deleted a synthetic source, recovered the world, replayed the last mine without an extra award, rejected rollback and corruption, and retained 32 of 34 generations. This does not establish physical storage independence. No family data was copied and no destination or recurring job was provisioned.

At 9a70893 the opt-in local profile and canvas recovery passed hosted kernel and strict checks. See VALLEY_OPERATIONS.md for measurements and the two-phone checklist. The browser suite injects a context interruption and records offline recovery. The latest controls support holding a direction, articulated steps, facing, moving birds and evening fireflies. Step animation reads player transforms and respects reduced motion. The authoritative movement model remains discrete. See PR 1 for final browser and integration results.

Production remains on hold. Next verify an independently mounted private destination and two real iPhones. Continue settlement depth, movement physics, trade and research, sporting venues, long-run load and migration work in isolated environments.

## Cycle 39 — The west road

Implemented an optional market after the first feast. Mira has a persistent location, finite opening cargo and a shared balance. The host validates trade distance, actor, quantity, price, command sequence and revision. Snapshot validation reconciles barley harvested, eaten, traded and held. Tests cover replay, malformed stock, stale commands, restore and duplicate purchase. The browser chapter now includes the trip, buying, reloading and selling. Chromium at 384e005 exposed movement controls below the 720-pixel viewport. Short desktop screens now place controls beside the canvas and the hold test explicitly checks visibility. Hosted results tracked in PR 1. This is a single barter economy. Regional trade and technology trees remain open.

## Cycle 40 — Portrait controls

Both hosted suites at 8961147 passed 50 kernel and 30 browser cases. The mobile WebKit capture after a purchase still clipped the camera row. Compact the portrait header and let longer trading text sit above the action buttons. Assert full visibility of the world and camera button after buying and reloading. The isolated market exercise completed 2,000 trades, their retries and ten backup drills with both player balances conserved. The longer loopback run accepted 10,000 moves and recognized 10,000 retries. Physical devices and off-site recovery remain unverified.

## Jozef’s World Reborn 50.0 — Engine Integrity and Living World

Production HOLD. Work stays on PR 1. No family data or historical deployment is part of the test harness.

- JW50-01 Critical. Two authorities produced 20 ticks in 500 ms. At 598073c a separate SQLite ownership lock excluded the second writer. The local cross-process drill stopped a competing host, killed the owner and started a successor. Local files only.
- JW50-02 Critical. An equal-sequence fork replaced a move to the west with a move to the east. At 598073c the pinned command chain refused it. Tests cover a longer fork, removed first entry, transaction abort, device-ledger interruption and verified archive recovery. Old progress starts a new chain at upgrade. Both independent records must be protected.
- JW50-03 High. The 52c9ce3 integration passed the hosted interrupted four-command replay and renewal tests after correcting a forbidden dependency and strict index access. At 212d006 the hourly worker became opt-in. A synthetic mount passed the startup worker test. Independent off-site storage and physical two-phone validation remain open by design.
- JW50-04 High. Simulation phases are validated once. A shared body clearance query covers gravity, ledges, home placement and movement. Grid physics and predefined site identities remain. Continuous character physics, generalized content migration and larger populations are open.
- JW50-05 High. Test cadence includes a million fixed ticks, equivalent aggregate crop and mill output, a century-sized saturated farm interval, paired kicks, replay, compaction, backup, restart and score preservation. This is not a century of full civilization activity. Measure throughput and archive growth before introducing long-lived public worlds.
- JW50-06 Gameplay. Wind power, milling and a football practice pitch extend the valley after trading. The initial UI overwrote the market direction before the first purchase. Preserve the cart guidance until the player holds stone. Review the closing PR evidence for final hosted results. Multiple technologies, research trees, competitive leagues and careers remain open.


## JW50-02 — chronicle cursor and storage key certification

Base 1271d2b3e6fe8b060e96c8ca9a44fb86b830ac66. Reproduced two defects with the actual history validator on Node 24 and in-memory SQLite: global hash/revision chain alone accepted noncontiguous or final-cursor-inconsistent player sequence; chronicle rows could be stored under a revision key different from the serialized event. Original fixture result 1 pass, 2 fail. Verify actor sequences independently (allow arbitrary first sequence for legacy upgrades, require consecutive subsequence and final cursor), enforce safe total revision and database key/body agreement. Preserve all existing valid event bytes and legacy chain origins; never rewrite or truncate history. Corrected fixture 3/3 passed including interleaved legacy progress and five impossible sequence/cursor cases plus actual SQLite row mismatch. New tests/history.test.js is included in existing kernel test glob. Full exact-head hosted TypeScript/kernel/browser and production recovery remain pending. No family saves touched, no deployment, zero added infrastructure. Atomic expected-head update on PR 1 only; no competing branch.

## JW50-02 — Portable recovery and acknowledgement checks

Critical preservation follow-up to merged de6df1c. With synthetic archives the original implementation failed three of four new checks. It reserved restore files before refusing absent events, accepted an out-of-range movement in an internally linked chain, and accepted an unrelated player fingerprint. A fourth case confirmed that two commands issued against the same revision can legitimately apply at different revisions.

Shared action validation now runs on live submission and archive verification. Check each represented actor’s last receipt against the permitted peer revision window. Require embedded history before touching a restore destination when a command head exists. Preserve legacy checkpoints without post-upgrade events. The regression cases passed locally on Node 24 with SQLite, including retry at the same destination. No historical saves modified. This verifies command shape and the last acknowledgement, not full replay from a legacy genesis snapshot. Production HOLD pending physical devices and independent recovery.

Receipt chronology follow-up on 89560f5. Two additional failing cases reproduced an acknowledgement crossing its own actor's prior event and a stale settlement command. Live and archived commands now share eligibility for concurrent execution. The previous recorded revision for that player bounds the issuing window. All 54 locally available tests passed. An isolated de6df1c writer generated 521 events including a move issued eight peer actions earlier. Recovery preserved the full record, original archive bytes and duplicate acknowledgement. This exercise used disposable local storage.

## JW50-02 — Interrupted restore and deterministic replay

Recovery stages and verifies the complete database on the destination filesystem before publishing the identity and database with exclusive hard links. A SQLite lock serializes installers. A retry can recognize its own interrupted publication without adopting an existing world or identity pin. The destination filesystem must support hard links, SQLite locks and directory fsync.

The Node 24 isolated recovery suite passed 12 cases, including SIGKILL before the pin, after the pin, after database publication and during cleanup, an injected ENOSPC, and SIGKILL during a spilling SQLite transaction. Retry compared complete records and both player acknowledgements. A separate replay test rebuilt terrain, inventory, the beacon, cottage and barley field from the starting checkpoint, then checked two harvests across a timed restart and a second restart at the same time. This uses a known restart time. Older archives do not contain a complete historical wall-clock schedule. Historical family-save migration, independently mounted backup recovery and physical two-iPhone acceptance remain release gates.

## JW70-01 — WebKit shared synchronization certification

2026-12-22. PR #3 head 2d4e205604de100d39b3fb7136bb3de412ed9ac9. Previous PR browser run 51179477338 failed with a WebKit access-control error during synchronization despite converged revision 6. The correction fences polling and EventSource across offline and page lifecycle transitions, aborts active requests, and resets the view cursor on recovery. Durable outbox and server authorization are unchanged. Exact runtime head passed all six hosted workflows: push TypeScript 51186892766, kernel 51186892650, browser 51186892796 (32/32); PR TypeScript 51186903748, kernel 51186903744, browser 51186903692 (32/32). The original browser assertion remains intact. This is automated regression evidence, not proof of every possible WebKit lifecycle failure. Production HOLD: physical two-iPhone acceptance, independent disaster recovery and historical family-save migration remain open. No production data or deployment changed; no recurring infrastructure added.


## JW80 — PR #4 stabilization register
Baseline: 3ef4d70bfc470ba6c2ee8c6d0893ff9c35d9a48b; base f0efebafc4eb5278f33c432d0dbbcc03c89e4bfe. Production HOLD. No feature expansion until stabilization. Six failed workflows: push 51211886064, 51211886084, 51211886091; PR 51211894879, 51211894910, 51211895010. Strict TS job 158180317455 reproduces TS2345 at render.ts:34,55; HUD stage literal widened. Boundary check passed; subsequent tests skipped in inspected job.

| ID | Severity | Evidence / root cause | Correction and acceptance | Status |
|---|---|---|---|---|
| JW71-001 | Critical | TS2345 HUD stage widening | Restore domain union; all six exact-head workflows pass | Fix implemented; pending CI |
| JW71-002 | High | CSS overlapping layout rules, separate canvas and controls | Consolidated viewport shell; responsive and touch tests | Open |
| JW71-003 | High | input.ts and motion.ts separate movement schedulers | Single input arbitration; cancellation and multitouch tests | Open |
| JW71-004 | High | hud.ts hides and reassigns controls each frame | Derive typed model and apply differential updates; focus and stale-action tests | Open |
| JW71-005 | High | render.ts branches share rendering orchestration | Explicit renderer contracts and lifecycle; perspective regression | Open |
| JW71-006 | High | explore.ts adaptive quality not benchmarked | Bounded quality transitions; measured frame times and recovery | Open |
| JW71-007 | High | motion.ts limited transform-derived poses | Verify interpolation, discontinuities and reduced motion; action animation deferred | Open |
| JW71-008 | High | Weather and lighting presentation only | Verify deterministic presentation; physical climate deferred to later phase | Open |
| JW71-009 | High | No professional asset pipeline | Establish asset budgets and original art pipeline after stabilization | Deferred |
| JW71-010 | High | No exact-head multiplayer regression evidence | Pass existing cooperation suite without weakening assertions | Open |
| JW71-011 | Medium | Reduced motion not consistently applied to village art | Freeze nonessential animation; browser regression | Open |
| JW71-012 | Medium | sound.ts procedural mono ambience | Verify opt-in, lifecycle and bounded audio; spatial mixing deferred | Open |
| JW71-013 | High | No physical mobile endurance evidence | Measure sustained frame times and memory; physical two-iPhone gate | Open |

Dependency order: compilation, regression, input/HUD lifecycle, rendering and accessibility, performance, exact-head certification. Preserve historical saves, independent backup and physical device gates; zero recurring cost. No issue is resolved until evidence is recorded. No merge or deployment authorized by this stabilization directive.

## JW90 — Professional engineering completion
Starting head ff39f767a496cb3bcf5f918f8520a46a3814ddb2. Production HOLD. Preserve the existing JW71 issue identifiers and dependency order.

- JW71-003: High. Confirmed separate joystick, keyboard and directional-button schedulers could independently emit movement. Commit ab05df7166418f62035c8c8119725b0c25dab47c introduces a common 190 ms admission boundary, validates cardinal integer input and rejects hidden/context-lost movement. Partial correction only: source ownership, cancellation, lifecycle and authoritative outcome tests remain open. Acceptance: overlapping input cannot exceed the shared cadence, and interrupted input cannot dispatch further movement.
- JW71-011: ff39f767 freezes village-art animation in reduced-motion Classic and Valley views. First-person review and browser evidence remain open.
- JW71-001 and JW71-010 require fresh exact-head push and PR evidence; earlier passing runs do not certify subsequent commits.
- Continue input ownership and differential HUD, then renderer/audio lifecycle, measurable budgets and endurance. Preserve independent recovery, historical save migration and physical two-iPhone gates. No merge, deployment or recurring infrastructure authorized.

### JW90 continuation — HUD, input and audio
- JW71-004: a9d573f derives project state before DOM mutation, retains stable handlers and guards hidden/disabled actions. Focus retention and contextual progression regression pending.
- JW71-003: e6d05b0 rejects inherited keyboard mappings and keyboard movement during joystick ownership. Unified scheduler and authoritative cancellation tests remain open.
- JW71-012: 12c37d3 fences stale asynchronous audio transitions and handles visibility, pagehide/pageshow and context closure. Dedicated audio regression and spatial mixing remain open.
- At e6d05b0, push strict TypeScript 51227581834 and PR strict TypeScript 51227588262 passed; kernel and browser runs were still in progress at inspection. This does not certify subsequent heads.
- Production HOLD; no merge/deployment, no historical save changes or added infrastructure. Next unify movement ownership and add outcome-based regression tests, then renderer lifecycle and performance budgets.

### JW90 — Unified input and durable outcome certification
- JW71-003: 3aa9df2, dfdfd6b, e5d879f introduced pointer cancellation; c575566, 64eb43d, fdfd5c9 supersede separate directional scheduling with a unified pointer owner and repeat timer. Directional movement now begins on press; keyboard and pointer arbitration remain subject to browser certification.
- 7c20ab4 adds a browser regression reading actual IndexedDB player position before movement, after interruption and after reload. No existing assertion removed. Test execution pending; verify fixture direction is traversable and timing robust across engines.
- Acceptance remains open until exact-head push and PR workflows pass, multi-pointer and perspective interruption outcomes are verified, and physical mobile gates are satisfied.

### JW90 — Renderer lifecycle and performance measurement
- JW71-005: 299e826, 75059d9, bcb5226 introduce explorer disposal and recovery; 5a3942c permits context restoration, suppresses hidden drawing and honors live reduced-motion preferences. 2c34934 adds synthetic context-loss regression; real WebKit process recovery remains unverified.
- JW71-011: first-person sprite clock and remote interpolation now respect reduced motion; accessibility regression pending.
- JW71-006: 36f6b7e and 849846d add bounded simulation and movement-dispatch duration metrics to opt-in diagnostics. Dispatch duration is not end-to-end input latency. Proposed provisional targets on representative physical devices: frame interval p95 <= 33.4 ms, simulation advance p95 <= 4 ms, synchronous movement dispatch p95 <= 8 ms. Targets are not certified or enforced yet; collect baselines before enforcing device-specific budgets. Memory, thermal and battery evidence outstanding.
- At 2c34934 push Strict TypeScript 51228640075 and Kernel regression 51228639996 passed; browser and PR workflows still running. Subsequent commits require exact-head certification.

### JW90-014 — High: discrete movement admission regression
- Evidence: push run 51228330397, job 158235213279, head a823593: 42 passed, 6 failed. PR run 51228339882 also failed. Chromium and mobile WebKit cooperation bursts admitted one of four commands; Chromium First Light and home/field progression could not reach kiln. Root cause: unconditional 190 ms gateway throttle applied to discrete actions.
- Correction: 5fc64be and 8a153d9 distinguish discrete actions from continuous repeat; existing command validation and bounded durable queues remain authoritative. No assertion weakened.
- Acceptance: all original cooperation, interrupted durable queue, First Light, home/field and interruption tests pass on both engines; exact-head push and PR workflows green. Status: implemented, awaiting certification. Block further feature expansion until verified.

## JW100 — Integrated Engine Completion and Professional Game Production
Production HOLD. Existing PR #4 is the integration branch; no merge, deployment, recurring costs or historical save mutation authorized. Complete subsystems in dependency order, not feature count.
- JW90-014: certified at 8a153d9 by all six workflows, including browser runs 51229193146 and 51229199846. Later heads require fresh certification.
- JW100-001 High: runtime fault containment daec7a0 and audio lifecycle 27a6dac require targeted fault injection and lifecycle tests.
- JW100-002 High: geometry cache ab3c65c uses full edit directory; scope to visible chunks and verify mining/building invalidation and unrelated command reuse.
- JW100-003 High: interpolation 4676173 and camera/picking consistency require cross-perspective outcome tests.
- JW100-004 High: f585813 telemetry endurance test is preliminary; enforce bounded resources and measured device budgets, not arbitrary CI timing.
- JW100-005 High: sustained multiplayer, durable queues and civilization progression; target eight-hour multiplayer and 24-hour simulation endurance, zero lost acknowledged or duplicate committed commands.
- JW100-006 High: original asset registry, deterministic compilation, provenance and mobile budgets; integrate into gameplay.
- JW100-007 Critical release gate: independent recovery and physical two-iPhone certification; preserve existing saves.
Acceptance: no unresolved critical/high release defects, all six exact-head workflows green, measured performance and recovery evidence. Proposed physical targets: frame p95 <=33.4ms, simulation p95 <=4ms, input-to-visible p95 <=100ms; not yet certified.

### JW100 certification checkpoint
- e88cbb5: all six workflows passed (push 51231175377, 51231175394, 51231175403; PR 51231181885, 51231181817, 51231181862). Spatial cache bounds implemented for v2; targeted geometry tests outstanding.
- 27a6dac: all six workflows passed; dedicated audio and runtime fault injection still outstanding.
- JW100-008 High: intermittent WebKit civilization market interaction. At f585813 push 51230617661/job 158242786508, 51 passed and one failed: Buy stone unavailable after market arrival and eight westward moves (game.spec.cjs:211). Subsequent head passed, but root cause remains unverified. Inspect authoritative position, market reach and movement receipts; do not weaken test or merely extend timeout. Trace artifact 17619973874. Release gate remains open.


## JW110 — Persistence certification reconciliation (2026-12-23)

Production HOLD; PR #4 remains draft. Certified historical head b39e4fc1d3efe604ec76ff70da381ededb95b77d: six successful workflows (push 51337542593, 51337542604, 51337542585; PR 51337555898, 51337555844, 51337555862). Earlier head 4e56be3: both browser logs report 84 passed. Do not transfer certification to later heads.

| Gate | Evidence / status |
|---|---|
| Strict candidate validation | Verified by six workflows at b39e4fc |
| Maximum batch interruption matrix | 33 boundaries x two journal configurations x two browsers; suite green at b39e4fc; per-case evidence not separately collected |
| Distinct simultaneous admission | Test at b39e4fc; suite green |
| Intermediate prefix and tick-limit rotation | Fixture at 4423f9d; pending exact-head CI |
| Historical journal and quota faults | Fixtures present; suite green at b39e4fc; historical family-save provenance remains open |
| WebKit market intermittent failure | Not reproduced in recent green runs; root cause unresolved |
| Eight-hour multiplayer / 24-hour simulation endurance | Open; no elapsed-duration evidence |
| Physical two-iPhone and independent restore | Open release gates |

Merge gate: verify final head and current main, inspect browser evidence, resolve reproducible defects, complete outstanding persistence acceptance and obtain explicit merge authorization. No production release authorized.

### JW110 exact-head evidence and risk disposition

- ddd4e9b3ad519c45591d12e31f883163802a2295: all six workflows successful. Push strict 51339558408, kernel 51339558417, browser 51339558427 (job 158607013382: 88 passed, 4.3m). PR strict 51339567748, kernel 51339567784, browser 51339567797 (job 158607043464: 88 passed, 3.1m). Intermediate-prefix and elapsed-tick fixture included in green suite. GitHub reported mergeable against f0efebaf; draft remains open. Documentation-only successor requires fresh CI.
- JW100-008 risk disposition: OPEN, not accepted. Recent green browser runs establish non-reproduction only, not root cause. Proposed conditional acceptance for integration only requires owner approval, preserved trace, targeted authoritative movement/market diagnostics, no production release, and reopening on recurrence. No approval inferred.
- JW100-005 endurance: OPEN. Short CI runs do not establish eight-hour multiplayer or 24-hour simulation endurance. Require elapsed wall-clock evidence, authoritative command receipts, checkpoint/reload equivalence, bounded queue/resource measurements and zero lost or duplicate accepted commands. No simulated-time substitution for wall-clock acceptance.
- Earlier JW71/JW90/JW100 open items remain open unless explicitly superseded by verified evidence. Physical device, independent backup and historical family-save gates remain unchanged.

## JW120 — Professional character and gameplay engine
Baseline: PR #4 merged at e65bbac; development integration authorized, production HOLD. Standing contract: original persistent family adventure, unified gameplay, strict typed authority, evidence-backed incremental integration. First subsystem: character movement and camera presentation. Audit identified stale interpolation across suspended presentation clocks, cardinal-only input, fixed cadence and camera lifecycle gaps. Clock discontinuity correction implemented; targeted regression and exact-head CI pending. Next: test clock reset, blocked movement, reduced motion, camera ownership and cross-perspective continuity before extending movement mechanics. Preserve save format and outstanding production gates.


### JW120 integration evidence — 2026-12-23
- Terrain wall rejection, atomic rollback, fractional ray depth, step traversal, overhead obstruction and ledge climbing: push kernel 51352945263 and PR kernel 51352959837 passed at 6e9a82b. Strict TypeScript 51352945312 and 51352959863 passed at the same head.
- Captured targeting cancellation across perspective transitions: regression committed at a76c900; browser verification pending.
- Camera interpolation is presentation-only and restricted to clear level cardinal paths; climbing snaps to authoritative position. Physical-device frame latency and endurance remain unverified.
- Final exact-head six-workflow certification remains open. No production release authorization.


## JW130 — Immersive gameplay interface reconstruction
Baseline: 61d59c95257b862edd2603578142b05ed9a9bb63. Production HOLD.
| ID | Dependency-ordered work | Acceptance | State |
|---|---|---|---|
| JW130-001 | Viewport stage and responsive projection | Full viewport, no distortion, correct picking in all views | Stage and responsive projection committed; independent picking acceptance open |
| JW130-002 | HUD concept selection and overlay architecture | Compare five concepts; contextual controls, safe areas, accessible menus | Overlay committed; five-concept and acceptance evidence open |
| JW130-003 | Independent input ownership | Simultaneous joystick and camera, no unintended commands, accessible alternative | Input ownership committed; adversarial acceptance open |
| JW130-004 | Lifecycle and standalone continuity | Resize, orientation, visibility and save continuity; bounded resources | Lifecycle implementation committed; suspension and endurance acceptance open |
| JW130-005 | Browser regression certification | Chromium/WebKit portrait and landscape, six exact-head workflows | Open |
| JW130-006 | Physical acceptance | iPhone portrait/landscape, p95 frame <=33.4ms, input <=100ms | Release gate |
No changes to authoritative world generation, persistence format or production infrastructure authorized by this phase.

## JW150 — Permanent integrated subsystem engineering contract

Owner directive: complete vertical subsystems through architecture, implementation, integration, adversarial testing, optimization, regression and operational certification. Preserve existing saves, strict TypeScript, deterministic authority, zero-dollar infrastructure and production HOLD. No release-gate weakening.

| ID | Severity | Subsystem / dependency | Acceptance and outstanding evidence |
|---|---|---|---|
| JW150-001 | Critical | World authority / persistence | Zero lost accepted commands, duplicates or unauthorized overwrites; historical compatibility and interruption recovery; revalidate JW130 pause and concurrent-session tests. |
| JW150-002 | Critical | Rendering, character, input / JW130 | Responsive three-perspective targeting, independent pointer ownership, bounded buffers and lifecycle recovery; browser and physical-device evidence pending. |
| JW150-003 | High | Gameplay interface / JW150-002 | Contextual HUD, inventory, crafting, construction, objectives and perspective management; complete vertical integration before expansion. |
| JW150-004 | Critical | Multiplayer / JW150-001,002 | Private pairing, ordered synchronization, reconnect, shared progression and eight-hour endurance; browser regression certification pending. |
| JW150-005 | High | World generation and civilization / certified JW130 | JW140 living geography, streaming, biomes, wildlife, citizens, economy and infrastructure; not started under this contract. |
| JW150-006 | High | Asset pipeline / rendering | Original reusable assets, animation and bounded mobile delivery; provenance and performance evidence required. |
| JW150-007 | Critical | Operational infrastructure / all subsystems | Six passing exact-head workflows, independent restoration, physical iPhone and endurance gates; production HOLD. |

Baseline evidence: PR #6 head 0014e7489c52da4b2efe1d2632ec09629b15c8b9, push TypeScript 51407881236 and kernel 51407881261 passed; PR TypeScript 51407901191 and kernel 51407901297 passed. Browser runs 51407881264 and 51407901209 in progress at inspection. This evidence does not certify subsequent commits. Existing JW100/JW130 gates remain authoritative and are not superseded.


### JW130 independent review reconciliation — 2026-12-23
- CodeRabbit review of f215629 identified keyboard focus restoration defect and potential asynchronous HUD initialization race. Keyboard filter correction f324a82 and regression a58f66e committed. At a58f66e474a84a3e9546617842cf5eb16c59398f all six workflows passed: push strict 51429678815, kernel 51429681041, browser 51429678792; PR strict 51429689460, kernel 51429687395, browser 51429687265 (job 158919053567: 104 passed in 3.7m). Individual test log evidence not separately established.
- Readiness guards committed in c763a79 and 0283fd6; fresh exact-head certification required. Independent reviewer confirmation remains open.
- Expanded adversarial acceptance remains OPEN: simultaneous touch and orientation, background admission interruption, repeated overlay transitions, independent three-view picking, measured rendering endurance and active multiplayer reconnect. Physical device, independent recovery and existing endurance release gates remain unchanged. Production HOLD.

### JW130 certification gate reconciliation — 2026-12-23
- Inspected head `4ace0904212cbc232c80460287956159f22bfced`: keyboard filter permits HUD menu focus; viewport regression asserts paused rejection, Escape focus restoration, ArrowLeft and WASD durable movement. CodeRabbit thread PRRT_kwDOWX6B687ITCgq resolved after source revalidation. Three PR workflows reported success at this head; push workflows and individual job logs not independently checked in this review.
- JW130-003 remains OPEN: require native browser touch injection with independent movement and camera contacts, cancellation in both orders, orientation while both held, no unintended terrain commands; synthetic capture mocks are supplementary only.
- JW130-004 remains OPEN: suspend during admission and after durable journal write; recover exact accepted prefix/suffix with zero duplicate or lost accepted commands. Require actual background lifecycle evidence separately from dispatched visibility events.
- Proposed physical-device rendering budgets (not certified): frame interval p95 <=33.4 ms, p99 <=66.7 ms, input-to-visible p95 <=100 ms; after warmup, retained JS heap growth <=16 MiB over 30 minutes where reliable heap measurement is available. Record platform, sample count, quality and measurement method; unavailable heap instrumentation is not a pass. Existing eight-hour multiplayer and 24-hour simulation gates remain.
- JW130-001 remains OPEN: independently derive expected world targets from fixed fixtures for Classic, Valley and first-person views, including resize and occlusion; verify committed coordinates, not only inventory totals.
- JW150-004 remains OPEN: disconnect during active movement and command admission, reconnect with pending acknowledgements, compare authoritative revisions and receipts across two sessions, verify no duplicate execution or lost accepted commands.
- Keep draft and production HOLD until expanded tests and six exact-head workflows pass; documentation commit requires fresh CI. Physical iPhone and independent restoration gates remain unchanged.

### JW150 integration readiness review — 2026-12-23
Reviewed PR #6 head 90d5a2f8ad5efe024f9ded3541f48e19fa7e3a4a against base 61d59c9. All six workflows passed: push strict 51455483597, kernel 51455483582, browser 51455483579 (job 159007338006, 106 passed); PR strict 51455494733, kernel 51455494775, browser 51455494808 (job 159007374107, 106 passed). JW130-005 browser CI satisfied for that head only. Keyboard focus correction and repeated captured-pointer overlay/orientation regression present in source. Synthetic pointer capture mocks do not certify native multi-touch. JW130-001 independent coordinate assertions, JW130-002 five-concept/contextual interface evidence, JW130-003 native simultaneous touch, JW130-004 interrupted background admission, JW150-004 active multiplayer reconnect and measured endurance remain open. Integration disposition: draft retained; expanded acceptance and independent reviewer confirmation required before merge. Production HOLD, physical devices, historical save provenance and independent restore gates retained. This documentation successor requires fresh exact-head CI.

### JW150 expanded adversarial certification — 2026-12-23
Exact tested head 7e8bf15fe1317f2e22e663de26628b9e1ec7e7bf: six passing workflows (push strict 51464327053, kernel 51464326982, browser 51464326927; PR strict 51464336666, kernel 51464336637, browser 51464336639). Browser jobs 159037329739 and 159037361890 each report 116 passed, 2 skipped, zero failures. Valley fixture elevation corrected after reproduced failures on both engines; exact receipt, material and revision assertions retained. Native Chromium trusted two-contact and lifecycle freeze tests passed; WebKit skips those CDP-specific cases only. Classic, Valley and first-person authoritative coordinate assertions and interrupted page closure passed. Physical iPhone native touch/backgrounding, pre-admission interruption, active multiplayer interruption expansion, independent reviewer confirmation, measured endurance and independent restore remain outstanding. No production authorization. Documentation successor requires fresh exact-head CI.

### JW160 corrective integration — 2026-12-23
- Failed candidate a25c1a3b0617e90a144e7e78bb6daf37b01a580d, PR browser run 51475150898: 120 passed, 2 skipped, 4 failed. Both WebKit cooperation failures occurred at initial terrain admission; persistence failure not established. Frame p95 reported 34 ms Chromium and 51 ms WebKit against 33.4 ms budget.
- d9a1645 preserves unrounded percentile measurements and reuses diagnostic aggregates. 0af3ace separates pending cosmetic redraw from terrain admission while retaining presented-world revision and actor-position checks and explicit geometry invalidation; avoids redundant construction HUD updates. Root-cause hypothesis and performance improvements require browser verification; no pass claimed.
- Final exact-head six-workflow certification, targeted terrain regression, multiplayer acknowledgement recovery and measured endurance remain open. No production release or threshold relaxation.


### JW165 — Rendering architecture certification
- Exact head `af7d2aa58ce49bd5c67943e7f9d61e92741b4cc2`: six failed workflows; strict PR run 51490554988 reports six TS2540 errors in camera hit-buffer writes. Corrected in `55e720b5924f50225fbb5adc192eb9a54fd8ebca` by separating mutable raster coordinates from immutable domain positions. Certification pending.
- Independent layer invalidation, cached/uncached equivalence, bounded memory and WebKit performance remain open. No performance threshold or release gate relaxed. Production HOLD.


### JW170 — Rendering resource lifecycle corrective checkpoint — 2026-12-26
- Continuity: PR #6 draft head `ada07eaf38f0b70a16995988c7f430ba11f4bcac`, main `61d59c95257b862edd2603578142b05ed9a9bb63`; PR #4 merged. Exact baseline had five passing workflows (push strict 51633119787, kernel 51633119763, browser 51633119759; PR strict 51633128552, kernel 51633128573). PR browser 51633128617/job 159597131842 failed: 123 passed, 2 skipped, 1 failed, WebKit frame p95 46 ms/126 samples vs 33.4 ms.
- Corrective successor: stable detached immutable presentation terrain identities across ticks and edits, independently invalidated static background and Classic/Valley terrain surfaces using the existing dependency engine, bounded first-person raster/depth reuse, deterministic disposal on perspective exit/context loss/page exit, cached Valley picks, legacy-generator distinction and nonserialized numeric geometry keys, fewer redundant DOM mutations. Authoritative save, journal, multiplayer protocol and simulation formats unchanged. Explicit owned surface/raster estimate limit 9,292,800 bytes (not total GPU/JS heap, excludes stage and pre-existing fixed art buffers).
- Local exact source tests before commit: strict TypeScript/boundary build and 92/92 kernel/unit tests passed. Five targeted Chromium and three targeted WebKit-mobile functional tests passed, including cached-versus-fresh pixel/pick equivalence across terrain edits and orientation, first-person committed targeting, disposal and renderer context interruption. Chromium frame gate failed p99=133.3 ms/154 samples (limit 66.7); WebKit-mobile frame gate failed p95=219 ms/125 samples (limit 33.4). Unmodified baseline in same local WPE compatibility environment also failed p95=163 ms; these are not controlled device or hosted-runner comparisons, and performance improvement is NOT established. Discarded speculative compositor-layer layout, viewport resolution cap and cosmetic pacing experiments; preserved original thresholds and frame scheduling. The diagnostic overlay is bounded and opaque; no timing samples discarded. Neither physical Safari nor 30-minute retained heap, total GPU allocation, repeated native backgrounding, multiplayer endurance, full independent dynamic/weather/light/character/overlay surface separation, or zero-leak certification is established.
- Disposition: lifecycle/geometry advances verified locally, performance gate OPEN; exact-head hosted workflows and independent integrated review pending. Investigate first-person compositor/raster upload and actual hosted WebKit timing before further surface expansion or merge. Preserve draft, zero recurring cost, historical saves, earlier physical-device/restore/endurance gates and production HOLD. No release or merge authorization inferred.


### JW200 continuity and rendering ownership milestone
- Inspected main `61d59c95257b862edd2603578142b05ed9a9bb63`, PR #6 source
  `07add246b2969da0643d5b4330270441020330bf`, synthetic merge
  `d5a1550057d3abad50f03942a9980d6f7a347b89`, CI jobs and review discussion.
  Baseline has five passing workflows; PR browser 51973863128/job 160694662923
  failed WebKit frame p95 40ms/146 samples vs 33.4ms (125 passed, 2 skipped).
- Added permanent AGENTS.md, consolidated docs/DEVELOPMENT_ROADMAP.md and
  production/ENGINEERING_CHECKPOINT.md. Existing gate history is retained.
- Removed duplicate sky canvas (1,740,800 estimated RGBA bytes); background surface
  remains the cache. Foliage (86,016 bytes) is renderer-owned, disposed and counted.
  Context acquisition/reconstruction failures release attempted allocations.
- Reproduced surface acquisition leak: 45,000 canvas pixels retained instead of 0.
  Corrected null/throw cleanup and verified retry. Final local build/boundaries and
  98 tests passed. Chromium art slice 64/64 passed; final cache/pick/disposal/frame
  cases 2/2 passed. Performance artifact case 1/1 passed and saves complete JSON.
- Short Chromium sample: frame p95/p99 16.8ms/176 samples, simulation p95 0.1ms/177,
  owned backing 4,841,616 bytes. Input samples absent. No baseline improvement,
  native iPhone, total-heap/GPU or endurance certification inferred. Local WebKit
  cannot launch: required system libraries missing and sudo unavailable.
- Hosted certification and independent external review remain open for this
  successor. Full independent dynamic/light/weather/character/overlay surfaces
  remain unfinished. Preserve draft, historical saves, zero recurring cost, native
  devices, independent restore and prior endurance gates. Production HOLD.


### JW310 — Interactive Living Frontier graphics production
- Baseline main61d59c9, PR6 b1b7614; prior five/six workflows and WebKit39ms frame
  failure preserved in refs/notes/jw200. No merge or production activation.
- Integrated source ccbcd1ddb8ff849ab250d048ec5dc34007d79fb0 retains original mesh
  asset library, shared9,292,800-byte backing admission, reproducible CPU/WebGL2/
  Babylon comparison, and actual GPU exploration of the existing persistent world.
- Original alpine/vegetation/architecture/family geometry has versioned provenance
  and budgets. Near terrain comes directly from canonical voxels; distant apron
  uses bounded canonical height queries. No world generator, save schema, commands,
  private pairing or multiplayer storage changes. Production works without Babylon.
- New first/third-person view available at ?frontier=1 with same input/commands and
  existing fallback perspectives. Independent review repaired focus, hidden leases,
  failed-frame picks, menu routing, perspective restoration, repeated context loss
  and stale GL state. Shared budget includes GPU buffers and estimated color/depth;
  excludes main display, transient JS arrays and unknown platform overhead.
- Fresh local strict build/boundaries and112 tests pass. Chromium suite68 passed;
  three optional comparison cases skipped there but separately passed3/3. Final
  GPU cases5/5 pass, including960-square round trips, two loss/restore cycles and
  exact canonical mined receipt. Same33.4/66.7/4ms gates retained in GPU frame test.
- Comparative software SwiftShader results and limitations are in
  docs/GRAPHICS_BENCHMARK.md; these do not establish native hardware speedup.
  Hosted workflow enables comparative WebKit/Chromium runs. One worker controls
  test interference; no threshold relaxation, retry-to-green or dropped samples.
- Real portrait/landscape/desktop captures saved in production/evidence/jw310.
  Visually PARTIAL: simplified materials, missing shadows/water/caves/wildlife/LOD,
  repetitive vegetation and character framing remain below cinematic standard.
  Supplied cinematic attachment unavailable; no reference-comparison pass claimed.
- Private owner-only port3000 preview supports solo local persistence for iPhone
  review; no public/shared production host activated. Actual native two-device,
  endurance, historical family-save and independent restore gates remain OPEN.
- JW300 standing contract recorded; one roadmap and resumable checkpoint updated.
  Hourly automation coordination/lease established. Six final-head workflows and
  final independent/native visual acceptance are pending. Production HOLD.


### JW321 — Display backing authority and interrupted presentation recovery
- Base exact JW320 source 3753a6e715ad51c3262cc5dac2ee8d09c6bbb7f0; main
  61d59c95257b862edd2603578142b05ed9a9bb63. PR checkout
  345823e5884e333adcab45c17caead86001dd055. Parent hosted 5/6; push browser
  52033815952 passed 150/2 skipped, artifact17946025593; PR browser
  52033822541 failed 2/148 passed/2 skipped, artifact17945277839.
  Strict/kernel push 52033815951/52033815965 and PR 52033822581/52033822525 pass.
- Parent GPU WebKit push p95/p99 28/32ms (169), PR 40/44ms (142);
  Canvas WebKit push 29/53ms (164), PR 41/77ms (148).
  Simulation p95 <=1ms in these samples; input samples absent. Frame limits
  33.4/66.7ms unchanged. Do not certify based on only the favorable run.
- Parent WebKit phase probe push/PR full finish p95 5/6ms, raster-discard
  1/1ms; presented attached 22/31ms, CSS-promoted 22/28ms, detached and idle
  17/17ms. GPU timer query unavailable. These are synchronized completion,
  combined raster and presentation-pressure proxies, not independently measured
  GPU shader or compositor duration. All raw reports retained under evidence/jw321.
- Reproduced two lifecycle defects: transparent input canvas retained329,160
  pixels while GPU rendering; hidden GPU retained291,600 pixels. Logical stage
  coordinates now separate from backing dimensions; inactive input uses1x1,
  GPU picking uses logical dimensions and full-viewport Canvas backing restores
  independently. Stage reports backing estimates separately from owned limit.
- Hidden/pagehide/BFCache transitions deterministically dispose renderer, explorer,
  GPU and stage backings; zero accounted owner bytes; stale targets and revision
  invalidated. Foreground reconstruction preserves requested first/third
  perspective and rebuilds against current committed world. Active GPU is not
  interrupted by loss of the inactive Canvas context; restoration cannot
  allocate a hidden renderer. Existing shared authority and solo durable
  save semantics are unchanged. No changes to authoritative kernel or saves.
- Local strict build/boundaries and122/122 kernel tests passed. Targeted
  lifecycle browser set15 passed/1 Chromium-only freeze case skipped on WPE;
  two diagnostics passed. Repeated three-cycle synthetic suspension, orientation,
  pointer/terrain targeting, context loss and durable reload exercised. Native
  visibility and physical iPhone Safari are not tested by these cases.
- Controlled handoff probe: local WebKit direct/copy/bitmap p95 89/81/70ms,
  exact RGBA readback for available paths; Offscreen WebGL unavailable.
  Each alternative requires extra1,035,840 display bytes; bitmap additionally
  transient1,035,840. All accountable leases released and canonical world
  unchanged. Chromium routes likewise pixel-exact. Do NOT enable a handoff
  on this evidence; no candidate meets WebKit p95, and platform results vary.
- Candidate local software frame gates: Chromium GPU83.3/116.6ms FAIL,
  Canvas16.8/33.34ms PASS; WPE GPU54/76ms FAIL, Canvas101/192ms FAIL.
  All simulation gates pass; input samples absent. Raw candidate reports retained.
  No local frame performance certificate or claimed speedup; no budget modified.
- All8 local Chromium/WPE multiplayer cases pass: cross-perspective edits,
  host restart, offline recovery, durable interrupted bursts and lost receipts
  while peer advances authority. No native two-device inference.
- Next: fresh six exact-head workflows, isolate visible composite pressure in
  integrated gameplay versus standalone scene, compare single-surface/direct
  rendering and presentation diagnostics; preserve baseline visual equivalence,
  no threshold/sampling reduction. Complete independent dynamic/character/
  light/weather/ overlay surfaces. Native two-iPhone input and 30-minute
  retained heap/storage/thermal tests remain open; production HOLD.

### JW322 — Independent vector command surfaces and integrated presentation isolation
- Exact prior JW321 head 592e60d42cee51bbe54600a1bf31efece710b8f3; main
  61d59c95257b862edd2603578142b05ed9a9bb63. PR synthetic checkout
  ce0e698964397742d3603603135a582cd3a7bd3e. Parent FOUR of six hosted
  workflows pass: strict/kernel push 52035345695/52035345725 and PR
  52035351107/52035351160. Push browser 52035345676 failed (155 passed,
  1 failed, 2 skipped), artifact17945748271. PR browser 52035351149
  failed (153 passed, 3 failed, 2 skipped), artifact17946776273.
- WebKit parent push GPU p95/p99 30/48ms,161 samples PASS; Canvas42/82ms,
  140 FAIL. PR GPU42/54ms,139 FAIL; Canvas40/77ms,150 FAIL. PR also
  reproduced delayed context-loss event ordering: generic fallback status
  instead of explicit world-preservation recovery. No gate or sample lowered.
- Real running game compositor-pressure probe alternates normal, CSS promoted,
  HUD suppressed and canvas suppressed; dimension equality, 48 intervals
  per arm, no effect on command authority. Baseline local WPE GPU p95
  77/55/84/30ms in those arms. Candidate WPE GPU87/129/113/39ms and
  CPU first-person98/88/77/27ms; different software runs, not a speedup
  comparison. Base Canvas was Classic (105/117/121/45ms), so not equivalent
  to the candidate first-person workload. Suppression is diagnostic only;
  promotion is inconsistent and NOT enabled. Native compositor/GPU-only
  timing unavailable; these are presentation-pressure proxies.
- Static graph definitions now precompute topological schedules/transitive
  invalidation, removing repeated Set/DFS construction in the render hot path.
  Canvas backgrounds (opaque, fully covered) and terrain retain existing
  independent raster caches. Added independently invalidated vector command
  plans for lighting gradient, weather, character projections, dynamic prop
  projections and interaction marker. No extra fullscreen alpha backings.
  Weather uses lazy owner-admitted Float64 rain pool (2304 bytes maximum)
  with exact immediate fallback on exhaustion, releases on resize and disposal.
  First-person depth plans prepare characters, props and interaction separately;
  stable original depth/order tie break, shared raster-depth rejection and direct
  vector composition, bounded retained commands. Lighting/weather remain
  composed after the first-person pass in original order.
- GPU camera uniform/frustum and lighting clock now persist independently;
  no redundant uniform writes or frustum reconstruction on unchanged keys.
  Existing regional GPU geometry/figure pools preserved. Experimental sky
  renderbuffer explicitly opt-in only: local initial WPE cached/direct p95
  119/99ms, synchronized completion15/6ms and 1–2 color channels differed
  by 1. Chromium83.3/83.3ms, exact pixels. Adds approximately1,035,840 bytes
  portrait; rejected for gameplay. Raw reports retain negative evidence.
  GPU weather artwork and broader cross-backend surface unification remain
  incomplete; no claim of fully independent GPU framebuffer surfaces.
- GPU draw-time loss before queued DOM event uses same coordinated recovery as
  event-first loss. Explicit walk/toggle returns focus to input stage so
  keyboard movement remains available after perspective re-entry. No kernel,
  authoritative multiplayer protocol, durable command or save-format changes.
- Focused intermediate source: 21 cases passed including four lost-ack
  multiplayer cases, all independent raster/vector/pick comparisons and
  resource exhaustion/recovery. Three unchanged local software frame gates
  failed, full reports retained. All strict builds and122 kernel tests pass.
- Final source: strict build and122/122 unit/kernel pass; local browser
  19 passed/3 failed. Both forced submission-loss/reentry tests pass, including
  keyboard movement after recovery; exact vector/raster/culling/pick tests pass.
  Chromium GPU33.40000000000009/50ms FAIL (strict p95 comparison), Canvas
  33.3/50ms PASS; WPE GPU95/131ms FAIL, Canvas142/175ms FAIL. All four
  simulation p95 gates pass; no input samples in frame-only workload.
  Final raw reports and negative sky eligibility evidence preserved.
- Evidence under production/evidence/jw322. Final head needs six fresh hosted
  checks and continued performance investigation; production HOLD. No physical
  iPhone, 30-minute retained heap or native compositor certification.

## JW323 — Owned camera-ray generation and interrupted resize recovery (2026-12-27)

- Exact parent f6c66971032e53b51160afe658518f8577a0538a, main
  61d59c95257b862edd2603578142b05ed9a9bb63. Parent four of six hosted
  checks passed (strict and kernel both events). Push browser52111818444
  checkout exact parent and PR52111824441 checkout synthetic merge
  a359a04a3fe05188f6e60ef37805acdac1731bc4 each 167 pass / one fail /
  two skip. Push WebKit GPU28/32ms (166 samples) PASS; Canvas29/72ms
  (161) FAIL p99. PR WebKit GPU35/57ms (132) FAIL p95; Canvas26/60ms
  (171) PASS. All thresholds unchanged. Both hosted WebKit sky experiments
  remain ineligible. Artifacts17977910276 and17976903881, raw frame and
  integrated presentation counterfactual reports retained below.
- First-person CPU and GPU ray/terrain sampling previously allocated a fresh
  32 KiB Uint8Array per lens reconstruction outside the resource authority.
  New lazy OwnedRayPool admits that exact backing, clears on generation change
  and invalidates stale borrowers before reuse/drop/disposal. CPU retains one
  fixed pool across orientations and camera revisions. GPU acquires only on a
  pick; exhausted optional admission rejects the pick; mandatory buffer growth,
  resize and terrain replacement can evict it. Loss and disposal reject picks.
- CPU regional tokens now observe immutable terrain directory identity,
  seed/generator/version and chunk bounds, avoiding scans on unchanged
  terrain/clock/camera turn. Distant chunk edits do not rebuild raster;
  near edits do. Bounds clamp at canonical world edge. A rejected resize
  previously left the logical viewport updated and old buffers accepted as
  current; retry now compares actual dimensions and dirty generation. Returning
  to prior orientation following rejection also reconstructs safely. Failed
  ray admission preserves reusable raster and rejects stale picking until retry.
- Final source strict build +126/126 unit/kernel. Pinned Chromium and WPE:
  ten focused functional cases passed (GPU authority, exact culling/pixels,
  lazy-pool exhaustion/loss/reacquisition, first-person depth plans, cached
  surfaces); four unchanged frame gates gave one pass, three failures.
  CPU ray backing is included in the same 9,292,800-byte aggregate admission.
  Owner releases to zero verified in focused tests. No material world,
  save, command or multiplayer protocol edits.
- Local source raw results and exact blob hashes in production/evidence/jw323.
  Local final Chromium GPU49.90000000000009/83.3ms FAIL, Canvas16.8/50ms
  PASS (121/163 samples); WPE GPU114/185ms FAIL (141), Canvas140/411ms
  FAIL (129). All simulation and resource gates pass.
  Local software rendering is variable and is not native device or hosted
  verification; no input samples in frame-only test. Continue integrated GPU
  and Canvas presentation attribution and tail-stall correction. Need distinct
  GPU execution/fragment/compositor measures where reliable. Full GPU weather/
  lighting/effect surfaces remain incomplete, 30-minute reliable heap and
  native iPhones/endurance remain open. Do not use suppression, quality changes,
  sample exclusions or threshold relaxation. New exact-head six workflows
  pending. Production HOLD; no merge, deployment or spending.

## JW324 — Canonical column reconstruction and exact integrated interval attribution (2026-12-27)

- Exact parent 58ef8720e70686a3f3854f42bf004addeedcce4a, main
  61d59c95257b862edd2603578142b05ed9a9bb63. Four of six hosted checks passed;
  both browser jobs 169 passed / one failed / two skipped. Push52113287255
  checkout exact parent, PR52113295098 synthetic merge
  825f338dec8ebe066544945e3dad46cc8bacb865. WebKit push Canvas33/63ms and
  PR Canvas31/62ms both pass p95/p99. GPU36/43ms push and35/49ms PR
  both fail p95. Browser artifacts17978361476 and17976939906 retained.
- Cold reconstruction factored read-only canonical bounded column query and
  highest-solid query with shared material rule, per-column elevation, vertical
  chunk-address reuse and exact null overrides. Legacy flat saves and generator1,
  negative chunk and canonical edge column queries tested. Near halo now one
  admitted reusable scratch per reconstruction, direct constant-stride neighbor
  reads, same triangle sequence/attributes. Far decor uses bounded admitted
  44,521-byte height staging, exact top-solid query (skips empty above-ground
  chunk spans), no duplicate authority. Released on completion/interruption;
  stale ground borrower rejects; existing geometry and resource limits unchanged.
- Paired CPU-only benchmark 21 alternating fresh owner reconstructions/version,
  all samples including cold retained. Parent near p50/p95 27.29/50.27ms,
  candidate9.37/21.82ms. Far parent26.08/75.06ms, candidate14.48/35.04ms.
  Aggregate reconstruction p50 60.04→28.32ms; p95 154.72→58.71ms.
  Byte-for-byte SHA256 matches near and far meshes to exact prior compiled
  source; three additional translated/edited near meshes match, plus independent
  scalar terrain/ground equivalence. Initial attempted variant had worse p95;
  negative results retained. CPU benchmark not an integrated frame gate.
- Opt-in traceFrames=1 under profile=1 records previous callback's synchronous
  simulation, full draw, renderer and geometry-rebuild costs against complete
  subsequent RAF interval; bounded512 samples, no per-second raw serialization,
  suspension resets continuity, report on demand. Trace absent in ordinary
  acceptance. WPE GPU trace132 intervals p95 69ms; 58 over33.4ms, 52 followed
  a renderer taking <=4ms. Idle p95 18ms; draw p95 74ms. Cold interval622ms,
  renderer318ms. WPE CPU trace158 intervals p95 41ms; 13/16 slow intervals
  followed <=4ms renderer. Unattributed remainder is NOT compositor/GPU time.
  Establishes cold and post-submission pressure as separate dependencies.
- Final strict build and133/133 unit/kernel tests pass. Exact runtime source
  pinned Chromium/WPE local20 cases:17 pass/3 unchanged frame failures;
  all16 functional and attribution cases pass. Chromium GPU33.40000000000009/
  66.80000000000018ms FAIL, Canvas33.3/66.6ms PASS; WPE GPU41/52ms FAIL,
  Canvas100/173ms FAIL. Simulation and owned backing all pass; no input samples
  in frame-only tests. Local software timing variable, no native iPhone claim.
- Next use current head's trace to isolate GPU execution and fragment/depth/
  presentation pressure; experimentally optimize exact opaque composition/
  shader work without changing fidelity, drawing cadence or sample thresholds.
  No new GPU weather/lighting surface claim. Full physical device memory,
  reliable retained heap, input-to-visible latency and historical family-save
  restore remain open. Exact-head successor runs required. Production HOLD.
  No merge, deployment or spend. Raw evidence production/evidence/jw324.

## JW325 — exact opaque counterfactuals, GPU environmental dependency authority

- Base JW324 d39748c5cc5b7f98bb7a336fce90488ffa3f331d; main
  61d59c95257b862edd2603578142b05ed9a9bb63. Parent 5/6 hosted, exact push
  174 pass/2 skip; PR synthetic merge 172 pass/2 fail/2 skip. PR both
  WebKit frame p95=43ms (>33.4), Canvas p99=77ms (>66.7). Push both
  WebKit p95=30ms. Full run IDs and job checkout evidence in continuity.
- GPU viewport/background, clock/lighting and world-clock/seed/reduced-motion
  weather independently invalidate through existing dependency authority.
  No repeated viewport configuration or clean graph scheduling; no full-frame
  weather backing. Deterministic wet-world wash + rain segments, bounded
  persistent CPU and GL resources (4608 bytes), exact cached/fresh sampled
  RGBA and canonical picks, orientation/edit/reduced-motion independence,
  upload-abort cleanup and idempotent disposal verified in Chromium and WPE.
  New GPU rain appearance is intentional; no mutation to kernel or saves.
- Exact original versus fog, vertex-day, fog-day, stencil-sky, depth prepass
  and no-clear examined; visual equivalence is necessary but not sufficient.
  First fog WPE attached p95 108→81, repeat 95→115; stencil 53→109;
  depth-prepass Chromium33.4→116.6. No-clear Chromium66.7→49.9 and
  WPE101→129. No candidate has a consistent cross-engine win. Keep
  original composition and shader as default; optional arms and negative
  evidence retained. These are software timing proxies, not independently
  measured fragment or compositor GPU time.
- Final source strict boundary/type/build and 133 unit/kernel pass. Focused
  browsers 6 functional pass/2 GPU frame-gate fail: Chromium p95=50,
  p99≈66.7; WPE p95=118, p99=213ms. Prior integrated diagnostic 19 pass,
  1 Canvas timing failure (WPE114/261ms); both earlier no-clear default
  GPU timing failures retained. No budgets weakened, no slow samples omitted.
- Remaining: exact-head successor workflows; native iPhone GPU/compositor,
  sustained ≤33.4ms p95 and ≤66.7ms p99, input-to-visible and reliable
  retained heap, full independent environmental surface/caching work,
  historical family-save restoration, overall release certification.
  Production HOLD, draft PR remains, no merge/deploy/spend. Evidence and
  verified code blob identities: production/evidence/jw325/continuity.json.

## JW326 — exact-head continuity, spatial depth-safe opaque prefix, native measurement harness

- Exact JW325 head 02d2cc39e0bf656cff00b65fe77ef4dcfce721cc; main
  61d59c95257b862edd2603578142b05ed9a9bb63; PR checkout
  58e1eeb7f3b54321f3044c201c68f5313747b22f. Six verified checkout logs:
  four passed, both browsers failed WebKit performance. Push 186 pass/
  2 fail/2 skip, PR 187 pass/1 fail/2 skip. GPU WebKit37/53 push and38/41
  PR p95/p99; Canvas32/71 push and32/65 PR. GPU trace 61/62 slow callbacks
  followed renderer<=4ms in each. Hosted WebKit unavailable GPU timer;
  attached p95 27/25 vs detached17/17ms; proxy only, not native compositor.
- Implemented optional depth-safe ordered near-terrain prefix. The original
  global-bounds candidate falls back because actual far mountains extend
  beyond the safety proof. Prefix uses existing depth buffer (no stencil,
  added framebuffer, duplicate geometry draw or extra vertex allocation);
  unsafe near-depth bounds use original sky path. 20 exact pixel/pick cases
  across Chromium/WebKit, equal draw counts/owned bytes, including wet and
  reduced scenes, terrain edit, orientation, unsafe camera, >16 figures,
  injected sky draw abort and successful recovery; zero owned leaks.
- Counterfactual attached p95 first Chromium33.4→16.8, WPE25→20; reverse
  Chromium33.3→33.3, WPE63→82; full CSS rectangle Chromium33.4→50,
  WPE49→47. Inconsistent; keep original shader + compositor default.
  Actual bandwidth and isolated fragment/compositor duration unmeasured.
- Active rain resource reduction: 4608→2304 owned CPU/GPU bytes; direct
  Float32 values match prior staging for 128 seeds ×9 ticks. No visual or
  gameplay authority change. Added standalone synthetic
  /gpu-certification.html with bounded optional actual GPU elapsed queries
  for full/discard/sky, separate attached/detached/idle RAF, complete raw
  evidence and abort/export. Query unsupported in both local engines.
  No physical iPhone or connected native profiling Mac; runbook
  docs/DEVICE_GPU_CERTIFICATION.md records required hardware evidence.
- Final source 137/137 strict unit/kernel, 12 browser pass/2 unchanged
  frame failures; Chromium GPU33.39999999999998/50 and Canvas16.7/33.4
  pass. WPE GPU35/53 and Canvas45/66 fail p95. No budget weakened,
  slow samples omitted or native results fabricated. Six successor
  workflows, hardware counters, sustained native gameplay, input-to-visible,
  reliable heap and historical restore remain open. Production HOLD.
  Source identities and all parent/local raw evidence:
  production/evidence/jw326/continuity.json. No merge/deploy/spend.

## JW327-HUD — independently engineered mobile presentation candidate

- Independent branch from exact `5d3e7980263556410017aee83125353d1d969ddc`;
  preserves the newer audio relocation, transient save notice, shared invite and
  archive fixes. Owner screenshots inform the shared safe-area HUD grid, compact
  action dock, objective/status placement and GPU camera control modal ownership.
- Strict boundary/build/type and 139/139 local unit/kernel tests pass; five new
  browser regression cases per engine require hosted execution. Local browser
  installation unavailable; no candidate screenshot/visual acceptance claimed.
- Base exact push/PR browser runs 193 pass, 2 skip, 1 WebKit GPU p95 fail each
  (38/36 ms against unchanged 33.4 ms). Production HOLD; independent branch,
  no merge or deploy. Evidence, source base, open visual/device/performance gates
  and next actions: `production/evidence/jw327-hud/continuation.md`.

### JW327 independent HUD — hosted artifact review and presentation certificate correction

- HUD predecessor `c4a4a054a2e7f275942faa24dd8a144c4e75ea2f`:
  all three branch push workflows passed; 52149584362/161257125589
  204 pass/2 skip. Artifact 17991897596 independently retrieved.
  GPU frame p95/p99 Chromium 16.7/33.2 ms (171 samples), WebKit
  31/41 ms (169 samples); WebKit simulation p95 1 ms, tracked peak
  4,771,393 B. Not consistent or native device certification.
- Review identified a black WebKit Frontier portrait screenshot and stale
  stretched landscape projection; passing HUD DOM tests did not verify
  actual frame content. Other Frontier gameplay captures nonblack; root
  cause of the isolated black image not yet proven.
- Successor publishes successful submitted projection spec (not compositor
  acknowledgement) with existing invalidation and adds current-camera /
  backing-size synchronization and actual composited pixel regression.
  139/139 strict local unit/kernel; hosted browser pending. No extra
  framebuffer, retries to evade failure, or gate reductions.
- `production/evidence/jw327-hud/presentation-review.md` records raw
  artifact identity, metrics, limitations and next action. HOLD, no merge/deploy.

## JW328 — third-person camera obstruction candidate (2026-12-27; independent lane)

- Parent: PR6 `5d3e7980263556410017aee83125353d1d969ddc`; main
  `61d59c95257b862edd2603578142b05ed9a9bb63`. PR6 remains draft,
  4/6 hosted workflows at parent; WebKit GPU frame p95 36/38 ms (33.4
  required). No inherited authorization from older exact-head exception.
- JW327 HUD branch `c4a4a054a2e7f275942faa24dd8a144c4e75ea2f`
  three push runs passed (strict 52149584359, kernel 52149584356,
  browser 52149584362, 204 pass/2 skip). Native visual review and
  integrated exact-head acceptance remain open.
- JW328 candidate: original third-person eye now retracts against
  canonical terrain and bounded generated-tree/boulder extents, with
  identical unobstructed and first-person eye math, shared picking
  projection, immutable scene-keyed cache and renderer-owned 4,512-byte
  bounds lease. At most 188 boxes; disposal/interrupted publication tested.
  No new save/simulation or network authority. Conservative bounds and
  anchor-inside/minimum-distance fallback require actual device review.
- Strict build and local 145/145 tests passed. New browser regression
  pending hosted execution (local executable absent). Isolated CPU moving
  solve p95 0.036743 ms, p99 0.191804 ms; static p95 0.000280 ms, p99
  0.000372 ms, 5,000 observations each; after disposal zero owner bytes
  and allocations. Not native performance or heap acceptance.
- Evidence and resumption: `production/evidence/jw328-camera/continuation.md`.
  Independent lane only; reconcile with integration owner after checks.
  Retain all performance/physical-device/save/multiplayer gates. HOLD;
  no merge, deployment or production activation.

## JW329 — owner-authorized development integration (2026-12-27)

- Exact parent PR6 `5d3e7980263556410017aee83125353d1d969ddc`,
  main `61d59c95257b862edd2603578142b05ed9a9bb63`; earlier
  authorization for a different exact head does not transfer. Previous
  integration lease expired. Owner specifically authorized combining
  independently engineered HUD and camera into draft PR6, not release.
- Camera `8e3af1674485f28929c0a607c02501e41208645c` verified three
  push workflows (strict 52151694436/kernel 52151694369, each 145/145;
  browser 52151694336/job 161263867697, 196 pass/2 skip). Artifact
  17993611226: Chromium GPU p95/p99 16.7/16.8ms (172 samples),
  WebKit 29/31ms (173 samples), simulation p95 1ms, peak owned
  bytes 4,775,905. Prior parent push browser 52151691740 failed
  WebKit p95 again (37/42ms, 156 samples, 193 pass/1 fail/2 skip).
- HUD `a6e2bca825b6809abc3fdcd20c671584029fc859`: strict
  52152138506/kernel 52152138497 139/139 each, browser 52152138475
  job 161265292018 203 pass/1 fail/2 skip. Sole fail inherited
  WebKit GPU p95 36ms vs 33.4ms (p99 43ms, 132 samples).
  Both new projection and pixel regressions pass. Independently
  retrieved artifact 17993716502: valid nonblack portrait and correctly
  oriented first-person landscape; no stale stretched capture. Does not
  establish physical-device reliability or that the isolated previous
  black capture was a persistent renderer failure. Retain the negative
  timing result, do not declare HUD browser workflow passed.
- Combined source tested locally: strict build and 145/145 unit/kernel.
  The source union preserves both independent commits, existing world
  authority, HUD control IDs, exact first-person projection, canonical
  terrain and bounded camera resource owner. No thresholds, workflow
  sample rules, saves, network or persistence code modified.
- Independent review: existing camera anchor-inside/clearance-limited
  fallback can obscure/over-retract; future native visibility review
  required. Historical CHANGES_REQUESTED review remains recorded; do not
  bypass branch protection. Exact CI and artifact digests/limitations
  in `production/evidence/jw329-integration/continuity.json`.
- Publish to draft PR6 only under exact expected-head non-force update.
  Require three push and three PR checks on combined head/synthetic
  checkout; resolve any reproducible failures. Final outcome must not be
  recorded by changing the just-certified source head. Production HOLD,
  no main merge/deploy/spend/family save mutation.

## JW330 — WebKit opaque-overdraw candidate (2026-12-27)

- Parent PR6 `4cf211b2159561de95ac6ab8f061c1650eb17b5a`, main
  `61d59c95257b862edd2603578142b05ed9a9bb63`; actual hosted results and
  artifact digests preserved in `production/evidence/jw330-overdraw/baseline.json`.
  Four of six workflows passed, two browser workflows failed WebKit GPU
  and Canvas timing. Chromium passed; no prior performance exception carries.
- Implemented conservative first-person opaque-underlay clipping and source
  subrect copying; exact pixel/pick and resource tests. GPU extended ordered
  prefix uses existing bounded indexed range proofs, visibility runs and
  depth sentinel, same geometry and no added backing. Reference is library
  default; isolated candidate explicitly selects extended mode in gameplay
  for unchanged integrated acceptance. No source of authoritative gameplay,
  save, network or simulation changed.
- Local strict build/kernel 148/148; browser tests syntax checked; local
  Playwright engines missing. New hosted exact-output and presentation
  results pending, not certified. No thresholds or acceptance tests relaxed.
  Candidate must demonstrate full browser acceptance and pixel equality
  before integrating. Reconcile current PR head, then six exact workflows.
- Production HOLD. Physical-device, 30-minute heap, true native timing,
  historical family restore and two-iPhone private multiplayer gates open.

## JW332 — exact raster reconstruction and fragment counterfactual (2026-12-27)

- Independently reconciled JW330 `ab8054f114eebc09f7ff8d444170f32bd473b70b`:
  strict/kernel passed; browser 52156909959 209 passed/3 failed/2 skipped.
  WebKit GPU 39/43 ms (148), Canvas 35/81 ms (140); gates 33.4/66.7
  unchanged. Verified ZIP digest and negative evidence in
  `production/evidence/jw332-raster/jw330-result.json`.
  Canvas reduced landscape differed by three channel bytes; do not waive.
  GPU extended exact all ten cases; paired attached p95 31->28 ms;
  retained bytes and index counts equal but integrated frame contract fails.
- Source correction isolates ordinary 1:1 background compositing from
  clipped antialiased geometry; no cropped image path. Adds exact RGBA/
  depth batched DDA preserving original logical samples, conservative
  deferred cutoff proof, and generation-safe synchronous borrowed buffers.
  151/151 local strict/unit; paired Node CPU result mixed, not hardware
  performance. Exact browser comparison and paired raster timing added.
- Diagnostic opt-in GPU flat material prelighting uses validated
  triangle-constant attributes; render comparison keeps identical opaque
  mode, geometry, rendering resolution and fog/grain/day. Unpromoted;
  exact pixels and measured positive gain required before selection.
- JW331 shared stacking probe `809fc0505c7e6aabfe45265d4a787257cf20e663`
  pending independent measurements at time of writing. Do not integrate
  any candidate before all applicable gates and exact-head reconciliation.
  Physical device, native GPU evidence, heap, two-iPhone and historical
  restore remain open. HOLD; no merge/deployment/spending/threshold change.

## JW333 — measured root presentation candidate (2026-12-27)

- Reconciled JW331 `809fc0505c7e6aabfe45265d4a787257cf20e663`:
  strict/kernel pass; browser 52157835471 212 passed/2 failed/2 skipped.
  Exact artifact 17994549432 independently retrieved and digest checked;
  details in `production/evidence/jw333-presentation/jw331-result.json`.
  Both engines/backends and orientations, menu-visible and paused
  unobstructed comparisons: zero composited RGBA differences, exact
  geometry and hit-test checks, reference repeatability.
- Live paired WebKit p95 root-auto GPU 39->37, Canvas 36->35 ms;
  GPU p99 42->40, Canvas 36->38. Containment/combined arms mixed or worse.
  No claim of 33.4 ms acceptance; existing games still failed 44/37ms.
- Integrate only root-auto into isolated JW333 candidate atop JW332 (no
  PR6/main/production change); full screenshot diagnostic uses explicit
  historical isolate baseline. Preserve full HUD opacity, resolution,
  geometry, gameplay and sample rules. JW332 in-flight results remain
  authoritative for its own exact head. Reject combined candidate if any
  new regression or integrated gate fails. Production HOLD.

## JW334 — certified JW333 reconciliation with concurrent PR6 work (2026-12-27)

- JW333 `227e923177dd7dbd6d4d17dc62c4faccdffc4e7e` strict/kernel/browser
  push all passed; browser 52159586050 (224 passed, 2 skipped), artifact
  17996731157 verified. WebKit GPU 30/37ms p95/p99 (164 samples), Canvas
  26/62ms (169 samples); unchanged 33.4/66.7 limits; simulation 1ms both,
  tracked resource peaks 4,775,905 and 2,824,064 B. Exact selected GPU
  prefix, Canvas background path, batched raster and root stacking pass.
  The diagnostic flat-material shader and scenery-clipping alternatives
  show pixel differences and remain unselected.
- JW332 predecessor both runs retained: 52159293950 fails GPU p95 34ms;
  52159583609 passes GPU 33ms. Do not select only favorable samples.
- Concurrent current PR6 parent `784aefc82a14bea2e380626fa42659664addcc0a`
  is twelve commits ahead of JW333 common ancestor. Its six exact-head
  results are 4/6 (browser push 52172190318 GPU p95/p99 34/37ms; PR
  52172195704 37/47ms). Canvas 29/63 and 29/60 pass. Preserve newer
  camera cutout and multiplayer/host hardening rather than reset history.
- Three-way reconciliation preserves both histories and all parent
  authoritative changes. Split draws retain decoration cut uniform and
  self-hidden flag; new obstructed camera anchor/recovery pixel and picking
  regression. 357/357 parent blob hashes independently checked;
  local strict build and 156/156 unit/kernel tests passed.
- Evidence and run IDs/digests:
  `production/evidence/jw334-reconciliation/continuity.json`.
  New head must meet all six workflows with actual checkout identity
  reconciled. Production HOLD; no merge/deployment or weakened threshold.
  Physical hardware timing, real input-visible latency, 30-minute heap,
  real two-device multiplayer and historical restore remain open.

## JW335 — host recovery candidate and negative GPU specialization (2026-12-27)

- Parent 6862ad3dfaf0ed9b0c7b41ef0aee9d52536d55f7; four of six
  exact-head checks passed. Push browser 52185614750 failed WebKit
  host-restart page error (227 pass/1 fail/2 skip); PR browser 52185620507
  failed GPU 41ms frame p95 and Canvas 78ms frame p99 (226/2/2).
  Verified both artifacts by SHA256; preserve passing AND failing timings.
- Trace localizes same-origin sync fetch error to shutdown/reload while
  authenticated state later converges. Candidate event-based same-origin
  RPC settles error/timeout/abort exactly once, retains security and
  durable outbox. Enhanced real outage+quick restart test retains original
  zero-page-error assertion. Original enhanced test passed three local
  repeats, so browser-internal cause not fully established.
- Local strict 159/159; Chromium and WebKit WPE pairing/cooperation 12/12.
  Integrated GPU/Canvas gates 3/4; WebKit Canvas 25/100ms fails p99.
  Native timing/consistent WebKit performance remain OPEN.
- Uncut shader probe: Chromium exact, attached p95 33.3→16.8ms;
  WebKit attached p95 25→25ms; completion proxy 8→4ms, but elevated eye
  and reduced rain differ by one channel byte. Rejected; original renderer
  retained. Raw evidence/patch and prior checkpoint preserved under
  production/evidence/jw335-recovery/. No actual GPU-time claim.
- Independent branch only pending hosted checks. Reconcile current PR head
  before integration; no release gate changes, merge/deploy/spend or
  historical save mutations. Physical device/heap/input latency/restore
  gates remain open.

## JW336 — Canvas tail attribution and verified integration scope (2026-12-27)

- JW335 7228e1b53d0069fb9e6cd2784073197b4b0037c5: hosted strict
  52188745646 and kernel 52188745648 passed; browser 52188745641 had
  227 pass/1 fail/2 skip. The previous host-restart failure did not
  reproduce; only Canvas p99 74ms (161 intervals) exceeded 66.7ms.
  Verified artifact SHA256 and retained hosted raw timing/attribution.
- Reproduced baseline WebKit Canvas 0/3. Tested five variants, including
  viewport scenery culling, guarded cutoff, bounded column queries,
  row invariants and kernel-proven empty sky. Unchanged timing acceptance
  2/3, 0/3, 0/3, 1/5, 0/4, respectively. Original opacity regression and
  separate same-context pixel/depth/startup tests passed 8/8 on D, but
  performance did not. A cross-context wide A/A render differed by three
  bytes; recorded rather than weakening the existing test.
- Retain only minimal 1x1 initial Canvas backing until stage takes ownership
  and independently verified JW335 transport correction. Revert all
  experimental renderer/raster changes; no resolution, cadence, budget,
  sampling or world change. Combined local 159/159 and 2/2 startup.
- Integration is not merge readiness. New exact-head six workflows required;
  Canvas tail remains OPEN. Native input-visible/heap/two-iPhone/historical
  restore evidence remains OPEN. Detailed raw evidence and next direction:
  production/evidence/jw336-canvas/decision.md. Production HOLD.

## JW337 — measured isolated worker raster candidate (2026-12-27 EST)

- Integrated JW336 b8f30c489b1d41904b2a86bacce67d33bb1793db 5/6;
  PR browser passed, push browser failed WebKit GPU p95 41, Canvas
  p95 34/p99 83ms. Exact synthetic checkout/tree verified and both raw
  hosted artifacts SHA256 verified. PR6 stays draft; no release.
- Isolated worker geometry/read-only terrain contract and bounded
  transferable job, cancellation, timeout, resource ownership and
  fallback; integrated prototype fences stale generation, preserves
  complete prior frame and rejects invalid input. 163/163, direct
  worker/interruption 4/4, focused 15/16. Isolated paired prototype exact
  pixel/depth/coverage and cold attached max 137→25ms WPE. Integrated
  walking synchronous draw p99 11–15ms but unstable full frame budget
  (1/3 plus focused failure). Not integrated into PR6.
- Preserve all raw passing/failing data. Next investigate browser
  presentation/runner pressure and moving-camera coherent publication,
  then full exact-head and physical certification. Evidence:
  production/evidence/jw337-worker/decision.md. Production HOLD.

## JW337 — independently hosted verification (2026-12-27 EST)

- Exact isolated c9a692fde269f363fceb81145b517c7999f0884d passed
  strict 52192856285, kernel 52192856232, browser 52192856238,
  artifact 18009507887 SHA256 verified. WebKit GPU 26/29 and
  Canvas 31/54ms, Chromium GPU 16.8/33.3 and Canvas 16.7/16.8ms;
  all unchanged frame and owned-memory/simulation gates passed.
  Five exact worker pixel/depth/coverage cases per browser; zero
  owned allocations after disposal.
- Independent follow-up rejected HUD promotion, new transfer-adoption
  variant and worker bitmap paths: results mixed, local WPE gates
  remained red. Host steal counters correlate with some slow
  intervals, not isolated compositor duration. Preserve findings.
- Integrate only previously verified JW337 source; successor differs
  solely in production documentation and evidence. Final exact-head
  six workflows required. Physical iPhone, input-visible latency,
  native heap, two-phone/restore certification remain OPEN.
  See production/evidence/jw337-hosted/decision.md. Production HOLD.

## JW339 — independent GPU presentation correction (2026-12-27 EST)
- Exact integrated JW337 92ab6d139b5ff26796058fc39755489cc2efae4e
  has 4/6 green; both browser jobs 233/1/2. Canvas passes both
  (30/59 push, 29/49 PR); remaining WebKit GPU p95 38 and 35.
- Isolated exact proved no-color-clear and identical draw-uniform
  caching candidate: 163 unit, 6 paired and 2 recovery browser tests
  passed; 834→279 uniform submissions, identical pixels/geometry/bytes,
  local frame gates 2/12, focused GPU repeat 0/4. Host CPU steal
  20.8–31.5% on recorded repeat, not a proof of sole cause.
- Worker WebGL2 unavailable in pinned WebKit. Do not integrate
  uncertified candidate, lower gates, merge, or deploy. Raw evidence
  and known capture limitation: production/evidence/jw339-gpu-pressure.

## JW341 — bounded static depth query authority
- Independent actual conservative occlusion authority, stable generation
  and exact ordered indices, ≤4 nonblocking queries, ≤128 segments,
  explicit resource admission and retirement; zero inferred omissions.
  167/167 units, 2/2 exact browser with 69 samples per engine, zero
  differing bytes, canonical picks preserved, injected recovery exact.
- Spawn submission 58440→41928; turned 42084→23652; edited
  65370→51546. Both local WPE GPU gates pass; overall 5/8, not
  certified. Hosted independent verification required. JW338 hosted
  failed both modes with zero observed CPU steal, so host steal
  is not sole cause. Production HOLD. No integration yet.

## JW341 — verified independent hosted candidate, exact-head integration (2026-12-27 EST)
- Previous PR6 92ab6d139b5ff26796058fc39755489cc2efae4e at 4/6.
  Both Canvas gates passed; both WebKit GPU p95 gates failed. Candidate
  JW339 987e8202804a1b39c8b3a8634878b44bf92cc354 independently 3/3,
  242 passed/2 skipped, WebKit GPU 25/31, Canvas 22/40 ms.
- Combined JW341 fa8f59ba772f63d66e604ed24461e9672d2d58ad
  independently 3/3 green (strict 52198623489; kernel 52198623496;
  browser 52198623494, 244 passed/2 skipped; exact artifact verified).
  WebKit GPU 27/32, Canvas 24/42; Chromium GPU 16.8/33.3, Canvas
  16.7/16.8. Unchanged 33.4/66.7ms, simulation p95 4ms, owned
  bytes 9,292,800. All four measured acceptance combinations pass.
- 69 exact hosted RGBA comparisons per engine, exact picks, zero
  outstanding leases. Additional local 107 paired frames and 60
  continuously changing camera frames per engine exact; when moving,
  no stale query omissions or outstanding query references. Candidate
  local timing 5/8 retained; WebKit GPU 2/2. Native GPU query bytes
  estimate, not measurement; rare individual peaks persist.
- Only verified candidate tree integrated, documentation/evidence-only
  successor. Final six exact-head checks still required; no merge,
  deployment or production activation. Native device and other
  previously open gates remain open. Evidence:
  production/evidence/jw341-hosted/decision.md.


## JW340 — camera-relative locomotion follow-up (2026-12-28 EST)

- PR6 merged main d3d38365752a518a5b42ae613a4d576cac0958c0 after its
  six exact-head workflows. Physical iPhone playtest then reproduced
  joystick-left moving forward after an orbit. Main still uses cardinal
  screen input as world axes. Baseline regression recorded failures on
  Chromium and mobile WebKit. Private preview is not physical certification.
- Initial isolated branch e0c357230f2d03df1bad54405b9ce071cf6409e3:
  strict 52205539352 and kernel 52205539320 pass, browser 52205539329
  fails: three obsolete compass-axis concurrent-touch assertions and
  WebKit GPU frame p95 38ms vs 33.4ms. Neither failure waived.
- Successor keeps the same authoritative cardinal move, receipts,
  collision, recovery and bounded admission. Radial input, live 3D yaw
  including the third-person orbit offset, inverse valley projection,
  bounded-error diagonal traversal, deflection-dependent cadence and
  committed-position 3D facing. Classic and keyboard/access controls
  retain existing world-axis semantics. No schema or save migration.
- npm test 174/174 passed locally, including exhaustive directional,
  radial and shortest-arc checks. Local browser attempt blocked by
  missing browser executable; new receipt-based browser, diagonal,
  concurrent-contact and release tests require hosted verification.
- No performance limit changed; exact-head push and PR browser gates
  remain open. No physical iPhone re-test, merge or deployment on this
  successor until verified. Discrete canonical grid remains a constraint;
  continuous collision/physics and native visual latency remain future gates.

## JW340 — trusted input oracle and interruption regression (2026-12-28 EST)

- Exact candidate 03db3907beb7442427c37586fada25431d6e1636: push
  strict 52288493796 and kernel 52288493820, PR strict 52288500659
  and kernel 52288500613 pass. Push browser 52288493793: 253 pass,
  1 fail, 2 skipped; PR browser 52288500684: 252 pass, 2 fail, 2 skipped.
  Both WebKit idle GPU frame p95 fail (40 and 38ms vs 33.4ms); the PR
  also fails a nominal-axis test. Both browser gates remain mandatory.
- Artifact 18047657176 SHA256
  06a1ca3f1c07e33be1c60d18cfe9fd26c419969177444610b3f27b00e2fb811a.
  The failing trace displayed a deflection (-23.9354,-1.7591), not
  nominal pure left. Its five receipt steps were (0,1),(-1,0),(0,1),
  (0,1),(-1,0). Reprojecting the observed deflection independently gives
  axis share 0.310636 and a worst prefix error 0.446819 cells (limit
  0.500001); the original nominal-axis expectation gave 0.662927.
  Regression now observes trusted pointerdown coordinates and checks
  both axes and every revision-ordered prefix, actual position, receipt
  count and release; no relaxation of spatial or performance limits.
- Sixteen deterministic DOM/timer lifecycle tests now run in npm test,
  including 2000 interruption stress gestures, pressure/cadence, camera
  change during hold, pointer ownership, neutral and background/modal
  cancellation, no capture/timeouts leaks or late catch-up bursts.
  npm test 190/190 passes; browser test syntax passes. These models do
  not certify native touch or Safari. No production runtime change in
  this evidence-only successor; exact-head hosted rerun required.
- PR performance report: 141 intervals, p95/p99 38/48ms; simulation
  p95 1ms and peak owned 4,776,472 bytes below 9,292,800. Revision 0,
  zero input samples. Independent renderer phases show attached p95
  24ms vs detached/idle 17ms, while timer queries are unavailable;
  integrated GPU normal 28ms vs HUD-hidden 21ms, canvas-hidden 17ms.
  This identifies presentation pressure; it is not native compositor
  time or proof of a sole cause. Preserve renderer recovery/error
  checks, full visibility and every unchanged budget. Independently
  investigate renderer candidates before any integration. Production
  HOLD; neither merge nor deploy until applicable gates are verified.

## JW349 — combined candidate, production HOLD (2026-12-28 EST)

PR8 is unchanged at 2677cfd45b309944288691fd67bf2655e90186fb (4/6); main
is d3d38365752a518a5b42ae613a4d576cac0958c0. JW347 exact parent
22f4d5e31800b06cc1f5c64deb9eea53ee0077e9: hosted strict and kernel pass;
browser 52302318006 has 259 passes, one WebKit GPU directed-latency failure
117ms against 100ms. 44/44 exact paired pixel/pick comparisons, 119 cache
hits, GPU terrain/decor rebuilds 121→2, idle WebKit GPU 25/28 and Canvas
23/44ms. JW348 8d31514d4ce690501ab1c49fa50611b9a4e6c0b5: strict/kernel pass,
browser 52303762407 256 passes, two GPU latency failures (103.9/117ms).
Both artifact ZIP digests verified. Combined isolated source preserves both
corrections, uses exact synchronous command origin after intervening gravity
and before dispatch, consumes only after matching durable receipt, extends
bounded paired timing attribution without weakening acceptance thresholds.
Final local strict build, boundaries and 208/208 tests pass, six affected
browser cases discovered. Evidence: production/evidence/jw349-combined-latency.md.
Next: certify combined exact hosted push; if and only if fully green, review
and integrate source against current PR8, obtain six final exact-head workflows.
Native iPhone, physical visible-latency, heap, endurance, two-phone recovery
and historical restore are not certified. No merge or deployment.

## JW351 — isolated gravity continuity, JW350 certification HOLD (2026-12-28 EST)

JW350 exact 4b5c6fe8be2c80a6ea829e95cad59cef501194fb passed hosted strict
52346700985 and kernel 52346700623; browser 52346700980: 260 pass, 2 fail,
2 skipped. New interrupted-admission browser regressions pass both engines.
Verified artifact 18071944437 SHA256
5e6935a3a9789b516502366a319aadb8cfe3e66fb764953c1f743a13c76bb093.
WebKit GPU 120/145ms directed p95/p99 (100ms p95 gate) and 39/45ms idle
frame p95/p99 (33.4/66.7ms); 480 accepted/submitted, zero pending.
Prior exact JW349 duplicate run 52346681113 also failed three performance
gates. No performance waiver. Actual seed17 post-receipt gravity reproduction
shows a valid horizontal anchor discarded on same-revision Y change; isolated
JW351 permits only proof-bounded downward change, separates independent Y
interpolation, and adds bounded HUD promotion diagnostics (not default CSS).
Local strict/boundaries/build 212/212 pass. Full hosted run required.
Evidence production/evidence/jw351-gravity-continuity.md. PR8 unchanged
2677cfd45b309944288691fd67bf2655e90186fb; main unchanged d3d38365752a518a5b42ae613a4d576cac0958c0.
User conditionally authorizes merge and existing protected private preview
only after verified candidate integration and six passing final exact-head
workflows. Keep production HOLD and physical device/recovery gates open.

## JW352 — progressive bounded static-depth refinement (2026-12-28 EST)

- JW351 exact evidence: browser 52350368460 261/1/2; all 480 movement submissions first directed, WebKit GPU p95 82ms, unchanged 100ms; GPU idle frame p95 39ms exceeds unchanged 33.4ms. Artifact 18073273113 SHA256 verified. Prior HUD promotion rejected. Full numerical evidence in production/evidence/jw352-adaptive-occlusion.md; PR8 comment 8159457357.
- Isolated adaptive static occlusion splits positive coarse ranges only after discovery, maintains exact ordered child queries and unchanged four pending/128 segment bounds. No renderer/shader quality, scene, cadence, simulation, HUD or budget change. Local strict and 216/216 tests pass, 6144 deterministic oracle frames. Browser local executables unavailable; require hosted actual pixel/pick and paired attached timing plus all integrated gates. New candidate not certified. PR8 draft at prior head. Production HOLD; six exact-head results required before authorized merge and private preview. Native and historical recovery gates remain open.

## JW352 hosted gate passed — integration successor

Exact JW352 84f2fea2ecba783f5605f52e119609140d7902bb 3/3 hosted push workflows passed (strict 52354998841, kernel 52354998783, browser 52354998948: 266/0/2). Artifact 18076586486 verified SHA256 eca837cf28b9792292e9349af498576b4fafffe1b35ffb49888a55e384f3a886. WebKit GPU idle p95/p99 32/36ms, Canvas 27/51ms; all 480 directed movement samples complete (GPU WebKit 66ms p95, Canvas 77ms). 240/240 exact RGBA/pick comparisons, resource and recovery proofs; actual geometry reductions and paired timing retained in production/evidence/jw352-adaptive-occlusion.md. No change to runtime/source, tests or acceptance thresholds in this metadata-only successor. Record six exact-head results and checkout/tree equivalence before merge. User authorizes merge and existing protected private preview only upon six passes, no production activation. Physical device, heap, endurance and family restore remain open.

## JW353 — cost-aware static index compaction, isolated candidate (2026-12-28 EST)

- Final JW352 integration 4378c5ffa5c8686dd8438586e6446fdf4fdf8cf6
  5/6 exact-head workflows; PR browser 52399569347 WebKit GPU/Canvas
  40/36ms p95 fails 33.4ms, push 52399562993 33/27ms passes.
  Verified artifact hashes and 480/480 directed submissions each run.
- Optional exact settled-range index compaction preserves original ordered
  geometry and depth proof. One admission/frame; <=192 KiB and six
  entries; original fallback and ownership retirement. Identical borrowed
  snapshot redraw suppression only; no pacing, shader, resolution,
  input, acceptance contract, simulation or save changes.
- Local regressions run. Hosted real pixel/pick and attached timing,
  repeated unchanged integrated gate measurements required;
  no integration or protected preview deployment until verified.
  Evidence production/evidence/jw353-cost-aware-compaction.md.

## JW354 — owner-authorized gameplay-first contract and JW353 reconciliation

Exact JW353 candidate 0ead47319520f3a04de2ace0723040d91ba45a5c:
first browser 52406134492 success, repeat 52406269467 failure solely
WebKit idle p95 GPU 39ms, Canvas 38ms (old 33.4ms). Artifact hashes
verified, both runs preserve 480/480 first-directed movement samples,
240/240 compact pixel/pick comparisons plus 240/240 JW352 comparisons,
bounded resources and recovery. Draw calls 1097->671 with identical indices,
paired WebKit p95 2ms higher, p99 lower. See JW353 evidence; do not claim
the original repeat was green or 25ms goal achieved. Owner explicitly
authorizes preview limits 40/83.3ms; production 33.4/50ms (stricter p99).
JW354-v1 captures both from same unrounded samples, production misses remain
visible; no change to gameplay correctness, simulation or movement latency
gates, memory, persistence, synchronization or sample admission.
Local strict/build/kernel 223/223. Six new push/PR workflows must pass the
explicit preview policy on one final exact head, then verify actual artifacts,
merge under existing authorization and deploy protected private preview only.
Production HOLD; physical iPhone, physical visible latency, native heap,
long endurance, two-device recovery, historical restore open. Next after
private preview: enjoyable controls/camera/mining/building on iPhone,
Founding Valley progression, progressive performance improvement.
See production/evidence/jw354-gameplay-first-contract.md.

## JW370 — independent Claude audit reconciliation (2026-12-28 EST)
Exact main db16d2014a51b8c8c55adedec348e8f2eef9d3df; baseline strict build
and 223/223 local tests pass. Confirmed expiring one-use Cloud pairing,
unbounded history materialization, missing Cloud backups, missing native
integration/solo export/offline/rate limiting and static headers.
Candidate implements bounded 256-row full history verification without deletion,
owner-issued recovery/revoke, persistent setup limit, static headers, lockfile,
and pinned paginated owner export to existing portable format. 500k retained
history synthetic reopen and adversarial corruption test; modeled Worker
transaction interruption, expiry/recovery and 130-command paginated export
with independent Node restore and duplicate receipt proof pass.
See production/JW370_DURABILITY_REGISTER.md for individual issues,
limitations and acceptance criteria. Main browser results not all green.
Native Cloudflare, O(n) checkpoint CPU/storage, automated independent backup,
Cloud restore, historical family data, clean npm ci, two physical iPhones,
and production gates remain OPEN. Separate branch; no merge, deployment,
paid service or live-data changes. PR9/JW360/JW361 untouched.

Final local candidate: 227/227 tests passed (18.136s), 500,000-event
synthetic open+sync 2.633s (157 MiB process RSS including fixture, not
native Cloudflare evidence). Cloud route export tests and all existing
Node recovery/backup regressions pass. Hosted certification pending.

## JW371 — authenticated incremental history audit (2026-12-29 EST)
PR12 predecessor 81fe097cb65c60532dfc188bcde0989c431de86d six hosted workflows
successful: push types 52445720744, kernel 52445720772, browser 52445720730;
PR types 52445724298, kernel 52445724252, browser 52445724216.
Shared validator now supports atomic bounded page processing and independent
HMAC-authenticated checkpoint cursors bound to immutable source hash and target
world state; offline audit CLI never overwrites prior checkpoints. Full live
startup and export validation remain in force. Native Wrangler 4.177.0 installed
and built locally but environment uv_interface_addresses error 1 blocked
server startup. Additional native local-only smoke CI added; results pending.
No historical record deletion or save schema modification. Production HOLD,
no merge/deployment, PR9/JW360/JW361 unchanged. See JW370 register and
docs/JW371_INCREMENTAL_CHECKPOINTS.md. Next independent archival/pin custody,
native CI and actual isolated Cloud restoration; authority startup optimization
requires these proofs.
Final local JW371 successor: 231/231 npm test, clean npm ci in isolated
scratch; 500k retained SQLite history reopen+sync 3546ms / 158 MiB process
RSS. Synthetic 1m semantic verifier, re-authenticated every 256 events,
8140ms / 91 MiB sampled heap / 210 MiB final RSS; not a native resource
pass or persisted 1m recovery certificate. Hosted 6+2 checks pending.

## JW372 — independently authenticated historical archive (2026-12-29 EST)
JW371 830bc0b0bc1a061d2b7655edf080c93a6f459bf4 native push 52527794508
and PR 52527808585 pass actual local workerd restart, identity, duplicate
receipt and export; PR synthetic merge a0fc91f. Types/kernel both events pass;
both browsers still running at inspection. Implemented offline Ed25519 signed
portable archive manifest with parent ancestry, explicit independent expected
pin, separate filesystem pin journal and non-overwrite publication. Restore
after source loss, corruption, rollback, fork, missing pin and abrupt process
interruption tests; reject dropping an already retained history prefix.
Native successor smoke expands to 130-command two-page export, independent
signed archive and restore, restart identity and receipt retry. No live world
data touched or pruned. See JW370 register and docs/JW372_TRUSTED_ARCHIVES.md.
External durable pin/key custody, actual family recovery, automated backups
and resource budgets remain OPEN. Production HOLD, no merge/deployment.
Final JW372 local 236/236 (18.695s), strict/boundaries/build pass; 500k
retained-history reopen+sync 3286ms / 159 MiB RSS. Five new archive adversarial
tests passed, expanded native script syntax verified. Eight successor hosted
checks pending; no change to existing release gates.

## JW373 / JW374 — native scaling and backup acquisition (2026-12-29 EST)
JW372 predecessor 3121143891097b3982f4b01c3436d3c7f384b252 native push
52529701867 and PR 52529708232 passed 130-command independent signed restore,
receipt retry and world identity after workerd restart. Successor scales test
to 1,025 commands with export and cold-sync metrics. Bounded HTTPS acquisition
and dedicated unsigned spool added for operator scheduling; signing remains
independent. No schedule or live backup activated. Local 240/240 tests,
strict build/boundaries pass. See JW370 durability register and
docs/JW373_NATIVE_AND_BACKUP_ACQUISITION.md. Successor hosted checks, native
resource budgets, live family-save restoration and external durable custody
OPEN. Production HOLD, no deployment or merge.

## JW374 — authenticated lost-ack recovery and dual-actor certification (2026-12-29 EST)
Predecessor fadbecb9 native push/PR passed 1,025 retained commands, nine export
pages, independent signed restore and restart. Seven of eight hosted checks;
PR browser failed WebKit page error at cooperation host restart and GPU preview
p95 41ms against 40ms. Preserve both OPEN with unchanged acceptance thresholds.
Added prior-anchor single-successor pin reconciliation with full offline audit,
fsync, no automatic trust update; validate all retained archives before publish
and spool hashes before network access. Route-model lost acknowledgement with
peer progress and restart passed, both receipts duplicate and 1026 retained
rows. Native successor expands to same dual-actor case; hosted results pending.
See JW370 register and JW372/JW373 guides. Production HOLD; no live schedule,
physical custody certification, merge, deployment or unrelated branch changes.

Final local successor: 243/243 npm test (17.935s), strict TypeScript,
build/boundaries and operator/native syntax checks passed; 500k retained
SQLite history reopen+sync 2308ms / 156 MiB RSS (not native).

## JW375 — session lifecycle and bounded host shutdown (2026-12-29 EST)
Predecessor 3276077 native push/PR passed 1026 events, both player duplicate
receipts, independent signed restoration and workerd restart. Six of eight
checks pass at inspection with browser workflows pending. Reproduced stale
view publication after suspension during IndexedDB finalization against exact
predecessor client; fixed lifecycle/cursor/receipt publication and SSE ownership.
Native XHR abort/getter exceptions stay on rejection channel. Added graceful
host drain with admission fence and bounded HTTP connections; real subprocess
SIGTERM and SIGKILL receipt recovery. Existing WebKit and frame failures remain
OPEN until certified; no renderer/gate change. See JW370 register and
docs/JW375_SESSION_LIFECYCLE.md. Production HOLD; no deployment or merge.

Reconciled predecessor browser: PR 52538740215/job 162550689850 passed
270/2 skipped; push 52538724827/job 162550638997 failed only WebKit frontier
preview p95 44ms against 40ms (139 frames), 269 passed/2 skipped. Both browser
runs passed cooperation host restart. Seven of eight predecessor workflows
passed. Earlier intermittent page-error remains tracked; no unrelated renderer
changes or weakened gate. Added real stalled-body HTTP drain-deadline test
(100 Continue confirms admission before shutdown).
Final local successor: 247/247 npm test (18.864s), strict TypeScript/build/
boundaries passed; 500k synthetic retained SQLite reopen+sync 5325ms/159MiB
RSS (local, not native). Stalled admitted HTTP body forced close passed
(2306ms test wall time including process setup). Exact prior client reproduced
stale publication; candidate passed. Browser syntax check passed; hosted
successor CI required. No real family-save access or merge/deploy authorization.

## JW376 — authenticated exact-image startup (2026-12-29 EST)
9990c63 native push/PR 1026 commands, dual receipts, independent signed restore
and restart pass; strict/kernel both pass; browsers pending at inspection.
Implemented optional Node exact-image startup proof, full offline signed audit,
independent pin/key verification, exact byte hash under existing lease, default
and Cloud full validation unchanged. Synthetic 500k full/proof 5121/137ms;
integrated 4974/219ms; actual CLI/host and adversarial tests pass. Prior WebKit
44ms preview miss confirmed from checksum-verified artifact; no proposed
shader had a proven consistent gain, no threshold or renderer change. Owner
prioritized building game and deferred physical test logistics. Live backup,
physical custody/restore and two iPhone gates remain open. Production HOLD.
Final local candidate: 249/249 npm test (19.450s), strict build/boundaries; 500k synthetic full 4889ms vs exact proof 224ms, RSS 159MiB. Actual host CLI test passed. Hosted successor certification remains required.

## JW377 — walking smoothness and notification churn (2026-12-29 EST)
Base 1f0ab4a all eight exact-head workflows passed; checksum-verified browser
WebKit push 34/37ms p95/p99 and PR 26/31ms, preview pass; production variance
remains (Chromium PR p99 83.3ms). Corrected proved flat-step cubic pacing and
stale origin lag, removed routine save status rewrites/forced layout and
unchanged pending-picture invalidation; no command loss or speculative travel.
251/251 local tests; exact base fails both new motion regressions. Added browser
receipt/status/reload regression and explicit batch-state waits without weakening
prior assertions. New exact-head CI and native device performance remain OPEN.
See JW370 register. Production HOLD; PR9, JW360 and JW361 unchanged.

## JW355 — opening chapter and interactive inventory (2026-12-28 EST)

- PR9 remains draft at 45e4a3b37c3d1da69b4b8134ca39e712420663fc. Earlier preflight 846a971024ff8e7b04a124088517a212da54e024 strict/kernel passed, browser 52433961758 266 passed/4 failed/2 skipped; beacon message regression reproduced and corrected in chapter journal candidate. Journal successor 2cc01f7af6c8d13b8085eb62d95c24634da53068 strict 52443305152 and kernel 52443305176 passed; browser 52443305118 pending at isolation. Five existing chapter milestones are derived from canonical durable state; no parallel quest persistence.
- Quick inventory bddec027039fe2d797ca9d15065030a835cab907 and focus/cache successor: direct core terrain equipment, stock-aware cycle, depletion guidance, original canonical picking and durable commands, no frame budget or save changes. Unit and actual browser interaction regressions added. Exact successor certification pending. Evidence production/evidence/jw355-quick-inventory.md. Gates still open: browser artifacts, integration, six final exact-head workflows, native iPhone and historical restore. Production HOLD.

## JW355 — verified opening chapter and quick inventory integration (2026-12-29 EST)

Exact candidate e5aafc93f213b9b0ec6ef184b2310ea7e82f3e40: hosted strict 52444162604, kernel 52444162562 and browser 52444162584 all pass; browser 272 passed, 2 skipped (13.2m). Artifact 18113217670 downloaded and SHA256 verified 30468201cea1c58379c0bbae22c05aad259e4c2b3ed697f85a7b3911ea83526a. Reviewed actual WebKit chapter-journal screenshot; shows all five milestones, personal/shared resources and available tool slots. Idle Canvas Chromium p95/p99 16.700000000000273/16.800000000000182ms (179 samples); mobile WebKit 23/49ms (168), simulation p95 0ms, peak owned 3279232 bytes. Prior journal 2cc01f7af6c8d13b8085eb62d95c24634da53068 browser 52443305118 269/1/2: WebKit p99 84ms exceeded 83.3ms preview threshold; preserve that miss, no budget waiver. Independent placement readiness c5cc96c8f17fae3cd9474ed55419d9204527d7e5 strict 52444294335 and kernel 52444294364 pass; browser 52444294333 266/4/2, all four failures reproduce the beacon-message regression on its older base. Do not promote that branch directly; reconcile against the verified inventory source in isolation and recertify. PR9 expected previous head 45e4a3b37c3d1da69b4b8134ca39e712420663fc, main 1e03e568645c19c90bc4506667a71cf30d043edd. This metadata-only successor changes no source, tests, performance or save contract; six exact-head push/PR checks required. Native device, endurance and historical restore remain open. Draft PR9, no merge or deployment; preserve production HOLD and separate JW360/JW370 scope.

## JW355 — placement review certification and independent finale/outline candidates (2026-12-29 EST)

- Optional placement review exact source d573d3a3cce3f6a3134d51ec177ecbb0ed2593a8: strict 52522903662, kernel 52522903653 and browser 52522903714 passed; 274 browser tests passed, 2 skipped. Browser artifact 18145009229 downloaded, ZIP SHA256 b81aeb9a1775df0a4abf3689217181351b85e7ee127e1ccf6753435771b2a699 verified. Both added review confirm/cancel scenarios passed. Idle Canvas WebKit p95/p99 24/59ms (170 samples), simulation p95 0ms, peak owned 3279232 bytes; Chromium 16.8/16.8ms (178 samples), simulation p95 0.1ms, peak owned 5312752 bytes. Preview budget passed; production p99 50ms target not met. Do not treat idle measurements as native walking certification.
- Chapter finale candidate c349ff2dccf308697c4cb01547a5007c63546e0a (experiment/jw355-chapter-finale): strict 52524861115 and kernel 52524861180 passed; browser 52524861153 in progress. Earlier a0b97bf6adccd6884ca80932ff6338da9a27b3c0 failed TypeScript TS7030, corrected in successor. Canonical West Road chapter completion and stable displayed recipe identity, shared authoritative obstruction checks, actual chapter reload and stale-press regressions. No parallel saved quest state.
- Projected placement outline candidate e245faab98d22d0e7e1085ac20c890aec8cdf5ad (experiment/jw355-placement-outline): strict 52525276610 and kernel 52525276632 passed; browser 52525276671 in progress. Bounded DOM wireframe projected from canonical cell and active perspective, fallback marker when clipped. Not a depth-occluded mesh; visual review across perspectives and real devices still required.
- PR9 remains draft at e3c95d52adf1585ec2100b99fe24be0164e0528b, 5/6 exact-head workflows passed; push browser 52522534297 remains in progress. Main 1e03e568645c19c90bc4506667a71cf30d043edd. Do not move active PR head before certification settles. Reconcile independently certified candidates, smoke test combined gameplay, obtain six final exact-head workflows and review artifacts. Native iPhone, endurance and historical restore remain open; preserve zero recurring cost, historical saves and separate JW360/JW370 scope. No merge/deploy; production HOLD.

## JW355 — verified construction promotion and prior exact-head failure (2026-12-29 EST)

PR9 previous exact head e3c95d52adf1585ec2100b99fe24be0164e0528b finished 5/6: push browser 52522534297 failed (270 passed, 2 failed, 2 skipped); PR browser 52522537257 passed. Failed assertions are mobile WebKit JW310 GPU idle p95 53ms/123 samples and JW150 sustained frame p95 41ms/149 samples, both above the unchanged 40ms preview limit. Production 33.4ms limit also missed. Do not retry-to-green or claim these were fixed by placement UI. Candidate d573d3a3cce3f6a3134d51ec177ecbb0ed2593a8 is a three-commit descendant of prior head and passed all three push workflows (274 browser passed, 2 skipped; evidence above). Its metadata-only successor e8e9c27edc28fac33793c73f41647ec07d73d510 changes only three evidence/register files. Promote verified construction source and evidence by expected-head, non-force fast-forward to this new metadata-only successor; main unchanged 1e03e568645c19c90bc4506667a71cf30d043edd. Six fresh exact-head workflows required; no merge/deploy. Keep chapter finale and projected outline isolated pending browser results. Investigate frame pacing separately with measured evidence; no budget/fidelity change. Production HOLD and historic/native gates remain open.

## JW355 — three certified gameplay lanes reconciled (2026-12-29 EST)

- Finale c349ff2dccf308697c4cb01547a5007c63546e0a: strict 52524861115, kernel 52524861180, browser 52524861153 passed; 274 passed/2 skipped. Downloaded artifact 18147960198, SHA256 6188e8ee5f7477d5b53b6a6de684dc6428b53cff6ed06c41a812280c83d04284 verified. WebKit GPU idle p95/p99 28/34ms (169 samples), Canvas 25/47ms (171). Inspected actual finale screenshot: completion card below fold and sticky Resume obscures progress at bottom. Reconciled candidate moves completion above inventory; hides obsolete crafting panel after first bread; West Road guidance remains visible in its own section. New browser assertions require finale card >=90% in viewport and obsolete card hidden after reload.
- Outline e245faab98d22d0e7e1085ac20c890aec8cdf5ad: strict 52525276610, kernel 52525276632, browser 52525276671 passed; 274 passed/2 skipped. Artifact 18146528686 SHA256 06ca64e5e066ffbfe64f0aefcf6ef120e02ae17e711b6fe641c9460f62b216d7 verified. WebKit GPU 34/39ms (155), Canvas 28/49ms (169). Reviewed Classic placement screenshot showing aligned selected cell and confirmation controls; 3D visual and native device acceptance still open. GPU p95 misses production 33.4ms, preview passes.
- Ingredients c2ccd5a68cc22c5ac91f0069ade9d9e7d486318f: strict 52526622999, kernel 52526623039, browser 52526623084 passed; 274 passed/2 skipped. Artifact 18149050076 SHA256 6a4e2efd60d7757c88d0a9029cc07de9c4311d46b9572306033806596eebbc2f verified. WebKit GPU 34/38ms (157), Canvas 24/46ms (172); production GPU p95 miss preserved. All three sets of measured simulation p95 0ms; GPU peak owned 4823832, Canvas 3279232 bytes. Do not confuse idle measurements with native walking.
- Reconciled against PR9 exact 0ec7d744129535359928fe401d91d0deb061cbb8, main 1e03e568645c19c90bc4506667a71cf30d043edd; deterministic three-way source reconciliation, manual non-overlapping conflict resolution for HTML/CSS/tests, both placement and stale recipe tests retained, ingredient checks retained. Local node --check browser source passed, HTML parser found 53 unique IDs, no duplicates. No local full checkout/build; exact combined hosted workflows required. New independent branch experiment/jw355-complete-chapter-integration. Do not promote until combined workflow evidence and active PR certification settle; no merge/deploy. Native iPhone, endurance, historical recovery remain OPEN. Production HOLD; JW360/JW370 separate.

## JW355 — certified complete-chapter source promotion (2026-12-29 EST)

Combined exact source 3eaebd9645ef9dcd2b0227a933c9e9b7f9a45edb: strict 52529320547, kernel 52529320709 and browser 52529320490 passed; browser 276 passed, 2 skipped (13.3m). Downloaded actual artifact 18147688668, verified ZIP SHA256 1b168f69a212b51bbeaaae1275e9eb989e20e0bd59d92fd57c2855665586af39. Inspected mobile WebKit finale screenshot: top completion card and personal/valley shot counts fully visible; viewport assertion passed. Both optional placement and stale selection regressions passed on Chromium and WebKit. WebKit GPU idle p95/p99 28/32ms (172 samples, simulation p95 0ms, peak owned 4823832); Canvas 25/43ms (168 samples, simulation p95 0ms, peak owned 3279232). Both tiers pass in this candidate; previous failures are not erased. Previous PR exact head 0ec7d744129535359928fe401d91d0deb061cbb8 completed 4/6: push browser 52526176021 273/1/2, GPU WebKit p95 41ms/146 samples, p99 44; PR browser 52526183782 273/1/2, Canvas p95 46ms/120, p99 72. Artifact checksums previously recorded in PR discussion. Both misses exceed preview p95 40ms; no thresholds changed. This successor is metadata-only, source is identical to certified parent. Non-force promotion to PR9 authorized; six fresh exact-head workflows required before protected preview. Main 1e03e568645c19c90bc4506667a71cf30d043edd; no production merge/deployment. Isolated canvas foliage diagnostic candidate 77f3f02a5594ba7c34269340cbf702b6b1326238 is undergoing independent tests; do not promote before certification. Native iPhone walking, endurance, historical save restore remain OPEN. JW360/JW370 separate; production HOLD.

## JW355 main reconciliation — 2026-12-29
Source da2e9c4591e20b698035b66a86b1ed637b23425c + main
0100e3e77fa7706a731bd965dcdc9cc549ca1f1b. Prior PR browser 52532016765
failed only WebKit frontier 41ms p95/40ms preview (152 samples; 275 passed,
2 skipped). Preserve chapter recipes, placement review and canonical terrain
preflight alongside JW377 stable notification, receipt-aligned walking and
explicit save completion. Avoid repeat climb hint geometry scans across
clock-only snapshots; one exact immutable terrain/entity proof, invalidated
by actor, terrain, peer occupancy or seed/version change; command remains
authoritative. 266/266 local tests including 120 clock ticks and obstruction
invalidation. Browser/device performance remains OPEN; budget unchanged.
No merge, deployment or interference with independent PR10/13.

## JW361 — post-merge physical iPhone gameplay regressions (2026-12-28 EST)

User-reported on protected preview of certified PR8 merge `1e03e568645c19c90bc4506667a71cf30d043edd`: choppy walking, repeated save notice and perceived stalls, inverted look, missing local trees/plants (screenshots show compatibility Canvas first-person and possible terrain-edge artifact). Treat as material preview defects even though prior CI passed. Isolated corrective branch only; PR9 Founding Valley work remains separate.

- Movement/save: source diagnosis confirms per-command durable staging/finalization, duplicate deterministic replay in fresh-path drain, snapshot clone for revision check, and forced HUD layout on every saved notice. Candidate reuses independently replayed immutable fresh-batch proof only after an exact checksummed staged-envelope match; existing pending/recovery path still fully verifies, CAS/rollback/receipts/format unchanged. Removes unnecessary snapshot clone and repeated movement HUD mutation; no disabling autosave, no speculative movement. Actual physical input/visible pacing improvement remains unmeasured.
- Camera: conventional direct swipe default, independent persistent X/Y inversion, gesture cancellation when switching; existing directional tests updated to use physically correct swipe direction without changing expected world movement. Unit test checks all axis combinations/clamp.
- Vegetation: existing detailed WebGL2 renderer contains canonical-grounded tree/grass assets; Canvas fallback has only scenery and entity sprites. Expose detailed mode in settings, persist preference independently, release inactive raster resources and retain compatibility fallback. Native forest screenshots and Canvas vegetation parity remain open; do not claim Canvas foliage restored.
- Existing old 25 ms wording is not a merge requirement or current target; owner prioritizes playable responsive movement and gradual improvement under JW354. Physical evidence overrides perceived readiness; do not change preview thresholds or historical save/security gates.
- Focused local Node type-stripped look/journal tests 3/3 passed, source/browser syntax checked (not full strict TypeScript build). New browser coverage: look axis settings + reload, detailed GPU selection/fallback, stable walking HUD and durable reload, fresh batch vs independently recovered faulted stage. Hosted strict/kernel/browser, independent review, native iPhone walk/video and save-pacing investigation required; no merge/deploy authorization for this new PR. Production HOLD.

## JW361 reconciliation — 2026-12-29
Source cd77eabd, main 0100e3e77fa7706a731bd965dcdc9cc549ca1f1b; preserve
JW377 stable autosave and batch state, continuous committed movement, durable
authority, independent camera inversion, detailed vegetation option and exact
fresh journal proof reuse. GPU creation throws now fall back to compatibility
view and clear the unavailable preference; regression added. Local strict
build and 252/252 tests pass. Local browser launch unavailable (missing
Chromium binary); successor hosted browser/native CI required. Actual iPhone
and Canvas vegetation parity remain OPEN. No merge/deployment.

## JW361 / Founding Valley authorized integration — 2026-12-29

PR9 source 864b06a1109a1abb0bcdf90ce78f0b16cde16b48 passed all eight hosted
workflows (52592407858, 52592407727, 52592407598, 52592407600, 52592414054, 52592413934, 52592414079, 52592413926); 266 local tests and 278 browser passes / 2 skips per event.
Owner-authorized merge 9ef10542b94b537c08decad8328b861646f6e699 is main.
PR10 source 9cd99e8ec47e39634a8a6923592617c790007b62 passed eight workflows
(52592398624, 52592398771, 52592398706, 52592398732, 52592413136, 52592413168, 52592413146, 52592413186); 252 local and 280 browser passes per event.
Combined PR10 candidate reconciles overlay and index conflicts: retains chapter
journal, inventory focus/selection/scroll and placement controls, adds independent
camera settings and detailed graphics preference, and refreshes settings when
opening either menu. Preserves staged-envelope proof and authoritative save
recovery. npm test: strict build/boundaries and 267/267 local tests passed;
new combined journal/inventory/settings browser regression syntax verified.
Successor exact-head hosted browser and native-runtime tests required before
PR10 merge; local browser executable unavailable. Native iPhone movement and
vegetation parity in compatibility view remain unverified. PR13 not included.
Production HOLD; no deployment or recurring cost changes.



## JW371 offline follow-up reconciliation — 2026-12-29
Source 2816a202c61cf3e6fb26e1f521d131ff6785dca7 reconciled against main
0100e3e77fa7706a731bd965dcdc9cc549ca1f1b (JW377). Offline shell uses one
content-addressed application build with normal worker activation and no
live session endpoint interception; prevent online/offline version mixing.
Setup-code rotation transactionally revokes both sessions and invites,
preserving progress; injected second-player failure rolls back first.
Focused 4/4 tests pass (including VM worker request tests). Added actual
browser offline reload + durable continuation regression. Pinned dependency
install and successor native/browser workflows required. Production HOLD;
no deployment or historical-save changes.

## JW371 follow-up — offline navigation successor
Predecessor 1fd7a745e721976d72e008de6672221373b4203a: push strict/kernel/
native and PR strict/kernel/native passed; native 1026 events, both actor
receipts, independent restore and restart. Push browser 52592401376 failed
only WebKit offline reload (273 passed / 2 skipped). Verified artifact
18175282651 SHA256 84540e56610a3e9f18aadfa1fd929377c3ec2ce2e20fc1230364daa0afb2d19c;
trace confirms activated service worker, cached root and modules, durable
revision 1, then navigation error on setOffline + reload (no evidence proving
which engine/cache mechanism caused it). Chromium offline test passed.
Corrected worker to use absolute cache keys and synthesize cached HTML for
navigations (preserve requested URL, strip stale transport encoding/length).
No network fallback to mixed versions, no session/API caching. Strengthened
browser test with real isolated origin shutdown, independently proved
transport failure, same URL/page reload and durable continuation on both
engines. 255/255 local tests, 4/4 focused, generated SW/browser syntax passed.
Prior generated worker fails new explicit cache-key/response contract test;
actual WebKit correction awaits hosted evidence. No threshold changes or deploy.

Cross-lane evidence without changing certified heads: PR9 864b06a and PR10
9cd99e8 each 8/8 exact-head workflows pass. PR9 browser 278/2 skipped each,
WebKit preview p95/p99 40/44 and 39/43 (151 frames each), verified artifacts
18176078659 and 18175143671. PR10 browser 280/2 skipped each, WebKit 28/33
and 33/51 (170/157 frames), artifacts 18175273207 and 18175217900.
Main 0100e3e all four post-merge checks passed. Production frame/device/live
backup gates remain OPEN; no other PR source changes or merge.

## JW371 / JW361 offline integration staging — 2026-12-29

Current main 9ef10542b94b537c08decad8328b861646f6e699; combined PR10
11fca62bd7548b8ba3aaca3c4f45975b42d5e8cf; PR13
fe0fde8bcf38020c774b99c07ecc66d603a3417e; common ancestor
0100e3e77fa7706a731bd965dcdc9cc549ca1f1b. Both source heads are 6/8
hosted green (strict, kernel and Cloudflare local runtime on push/PR),
with browser workflows pending: PR10 52597600930 / 52597610241;
PR13 52596810669 / 52596819864. Staged a three-way integration locally
without changing either candidate head; retained Founding Valley controls,
chapter and inventory UI and PR10 graphics settings, registered the offline
worker, retained PR13 pinned dependency/CI and atomic session rotation.
Added cross-feature offline reload coverage checking chapter/inventory and
persisted camera setting after actual origin shutdown; added adversarial
worker installation/activation regression (failed precache leaves prior
build and unrelated cache intact; cleanup only after activation).
Strict build and boundaries pass, 272/272 local tests (5/5 offline focused),
browser syntax verified. Combined exact-head browser/native certification
still pending; no claim of native iPhone, live historical recovery or offline
shared-world correctness. Do not advance PR13 until PR10 merge and PR13
current browser evidence are available; revalidate remote main/head then
stage successor CI. Production HOLD, no save changes or deployment.


## Founding Valley private preview and offline source certification — 2026-12-29

Main 9ef10542b94b537c08decad8328b861646f6e699 completed all four
post-merge workflows (52597132108 strict, 52597132127 kernel, 52597132153
Cloudflare local runtime, 52597132400 browser: 278 passed, 2 skipped).
Owner requested a playable iPhone test link. Existing Harbourview Hobby
Vercel protected preview project deployed this exact Git source as preview
only (dpl_8CBwQPaVEZuQsG8eHePpvSZYRAhx), READY with target null;
https://jozef-reborn-private-preview-5pozln1w2-harbourview.vercel.app/.
Deployment metadata confirms Git SHA; served index (Founding Valley journal)
and compiled main module HTTP 200. Build diagnostic reports no embedded
commit; provenance from provider metadata, not embedded proof. No physical
browser run on deployment; unique origin may have separate local save.
Previous immutable preview retained; no production promotion.

PR13 fe0fde8bcf38020c774b99c07ecc66d603a3417e passed all eight source-head
workflows. Browser 52596810669 / 52596819864: 274 passed, 2 skipped each;
actual-origin-shutdown offline reload and durable continuation passed in
both Chromium and mobile WebKit (0.76–1.1s). This certifies source only,
not staged combined candidate or native iPhone. PR10 11fca62bd7548b8ba3aaca3c4f45975b42d5e8cf
PR browser 52597610241: 288 passed, 2 skipped, including cross-menu,
movement save notices, journal proof and GPU fallback in both engines.
Synthetic merge 154a59b5add782f793f3cb7e7b0b709f8ba0593c tree
f4f0d3f8305d7865c71838134db59ee4ad9304fd matches PR10 exact head.
Push browser 52597600930 still in progress at this checkpoint.
Await last PR10 check before authorized merge; then submit staged PR13
against actual merged main. Production HOLD.
Serving cross-check: served main.js, chapter-journal.js and style.css are
byte-identical to local compiled certified PR9 assets; served index prefix
is byte-identical to local index, with only Vercel's opt-in feedback script
appended. Project SSO protection remains enabled for all deployments.

## JW361 authorized source merge and JW371 combined successor
PR10 11fca62bd7548b8ba3aaca3c4f45975b42d5e8cf all eight checks passed:
52597600913/52597610259 native runtime, 52597600917/52597610240 kernel,
52597600925/52597610245 strict, 52597600930/52597610241 browser.
Both browser runs 288 passed, 2 skipped; combined chapter/settings and stable
save notices verified in Chromium and mobile WebKit. Owner-authorized merge
4ba94f5a929e4892f17901b9aa78bae3e76c06fa equals exact certified source tree
f4f0d3f8305d7865c71838134db59ee4ad9304fd. Physical device acceptance and
Canvas vegetation parity are still open. PR13 combined successor based on
this exact merged main, source fe0fde8bcf38020c774b99c07ecc66d603a3417e;
272/272 local tests and new adversarial install and cross-feature offline
regressions, successor eight hosted workflows required. No PR13 merge,
production deployment, or new costs authorized.


## JW380 — direct iPhone visual feedback, 2026-12-29

Owner screenshots show empty Canvas first-person foreground, plain isometric
grid, walking save notice and a menu missing PR10's three camera/graphics
controls. Cropped hostname does not identify the deployment. Current protected
PR10 preview dpl_FxPoTaPnpiZ4Vt9ecypca9RhWzuJ (main
4ba94f5a929e4892f17901b9aa78bae3e76c06fa) independently returns HTTP 200
with journal, camera and detailed graphics controls; no claim about owner's
browser cache or precise origin. Native physical movement remains OPEN.
JW380 isolated candidate, separate from PR13 offline certification.

- Source diagnosis: default Canvas renderer had no local foliage; only
  distant scenic artwork and a separate optional GPU forest. Add deterministic
  seeded per-column trees and grasses to Classic and Valley surface rendering,
  plus bounded first-person terrain-depth-tested raster billboards. No
  terrain/collision, save, multiplayer, picking, resource or authority changes.
  These are decorative plants, not yet harvestable; GPU forest parity remains
  separate. Valley tile color now varies by coordinate with subtler grid.
- Background successful saves retain text and menu status for accessibility
  and durable verification but are visually silent immediately; manual/nonmove
  explicit saves and errors remain visible. No autosave or timing weakening.
- Visible menu build identity and declared Vercel/GitHub commit metadata
  distinguish development build from previous preview. No forced refresh or
  deletion of existing browser storage.
- Local strict/boundary/build and 271/271 tests pass; focused new 4/4 tests
  pass. Seed 17 four initial directions 5–11 visible plants, 8,926–19,991
  foreground pixels, 60,000 maximum raster pixel visits, depth-occluded work
  paints zero pixels; original authoritative picks and serialized state equal.
  Inspected generated first-person raster (foreground now populated).
  Local Node CPU microbenchmark 40 warm samples: decorative pass p50 0.78ms,
  p95 2.88ms, maximum 7.14ms; not browser/native frame certification.
  Browser screenshot and HUD regression added; syntax verified, hosted
  certification required. Physical frame pacing and native visual quality
  remain open. No threshold reductions, new costs, merge or deployment.

## JW381 — playable First Light, 2026-12-29

Owner confirmed there are no existing family saves and historical family-save
recovery is not a current gameplay priority; physical two-iPhone certification
also deferred for gameplay development. Existing integrity behavior remains
unchanged. No new infrastructure or recurring expenditures.

Baseline: main 4ba94f5a929e4892f17901b9aa78bae3e76c06fa; stacked on JW380
ae7fc3ce2fc687287901ccb14e2b29381d676c16 (PR14), all eight exact-head hosted
workflows completed successfully: push 52604154042, 52604154067,
52604154077, 52604154062; pull_request 52604192430, 52604192418,
52604192451, 52604192421. Native iPhone frame pacing remains unverified.

Implemented direct first-person center-ray mining and placement, with
material-specific input feedback, current canonical reach/stock/protection
preflight and exact actor/revision/camera/target identity. Disable aimed actions
while the player is interpolating, a picture is invalidated, or solo admission
remains pending. Existing tap interaction and optional placement review retained.
Expose actual chapter milestone count and required resources in the playfield;
camera-relative beacon direction when initial recipe stock is sufficient.
Durable world changes generate actual resource and milestone feedback, rather
than routine save overlays. Explicit saves and errors remain visible; all
commands still use the existing durable journal and authoritative multiplayer
gateway. No change to terrain schema or simulation semantics.

Verification: npm test strict build/boundaries and 274/274 local tests passed.
New tests execute actual mining and replacement, verify material conservation,
reject stale camera/actor/tool/revision and blocked/empty/out-of-reach targets,
and execute kiln and beacon commands with canonical progress. Browser regression
syntax verified; full hosted Chromium/WebKit and screenshot acceptance pending.
No physical device claim; new scope does not complete the entire game. Next:
certify exact head, then integrate and provide the correct private playable
build only on authorization. Production HOLD; no merge or deployment.

## JW382 — visible tools, construction art and bounded movement work, 2026-12-29

Isolated successor to JW381 exact head b8202202ace2e4c00a052db2526eaae101c04adc
(PR15). Six non-browser hosted workflows passed (52634876872, 52634876854,
52634876976, 52634883189, 52634883306, 52634883554); both browser workflows
52634876823 and 52634883305 still running at preparation. Do not change their
head while certification is in progress.

Implemented original low-poly equipped pickaxe, hand and selected building
block in first-person play, centered readiness reticle in both rendering
paths, and short independent tool swing/place animation. Animation only
follows a validated, confirmed terrain command whose exact single-revision
canonical cell and inventory change are proven. Solo derives it from durable
finalization; shared derives it from verified accepted host receipt after
outbox finalization, never a duplicate or speculative movement. Suspend or
retire on menu, loss, rotation, background, or perspective change. Reduced
motion suppresses animation. No new full-world raster, new input overlay,
authoritative state, or expenditure. Original canvas construction site now
has stakes, a gold pennant and foundation; kiln has layered masonry, stone
base and flame driven by canonical beacon stage. GPU building meshes unchanged.

First-person foliage column query work now reuses one bounded 529-entry
integer-region window across fractional steps and camera turns, clears on
terrain identity, seed/generator, region or vertical range change; explicit
disposal. Exact pixel/depth/hit equivalence verified across 16 fractional
positions plus terrain/region/seed/height changes. 64 paired warm Node CPU
samples at 176x300 raster: vegetation-only p50 0.429 -> 0.311 ms,
p95 0.968 -> 0.694 ms, max 2.833 -> 1.049 ms. 27,575 cache hits and
1,955 samples across 80 frames (~93% query reuse); no claim about total
browser frame time or physical iPhone performance. No fidelity reduction.

Verification: strict build/boundaries and 277/277 local tests passed after
final art changes; new regression covers exact confirmed mine/place gesture,
rejected/wrong-actor/trade/invalid/stale commands, deterministic cache
equivalence and disposal. New hosted browser test captures equipped tool and
reticle, confirmed mining and menu retirement; syntax verified, actual
browser and physical-device evidence still pending. Production HOLD; no
merge, deployment, save reset or paid infrastructure. Prioritize visible
gameplay and verified interaction over historical family recovery.

## JW383 — iPhone movement continuity and joystick recovery, 2026-12-29

Owner's iPhone report on the protected JW382 preview: glitchy movement and
apparently broken joystick. Parent PR16 exact d2552dcc1e718412b93855689c2b06a90ccd7da4
had all eight hosted workflows passing (push 52637122617, 52637122622,
52637122558, 52637122638; PR 52637127717, 52637127683, 52637127744,
52637127653). This device report is new evidence despite prior browser passes.

JW383-01 input repeat: deterministic reproduction against parent admitted only
6 of 11 full-pressure steps with alternating 0.7 ms handler-clock skew.
Also reproduced lost immediate reversal after crossing neutral and no movement
on capture refusal. Scheduler and gateway now share one monotonic timestamp;
no extra command burst or changed canonical 190 ms cadence. A neutral reversal
resumes at the next legal deadline; cache control bounds for one gesture.
Pointer capture refusal falls back to window routing for the owning pointer
only; outside release, cancel, blur, capture loss and lifecycle interruptions
retire it. Native touch callout suppressed. Mouse release detection included.
Physical WebKit device acceptance remains OPEN.

JW383-02 first-person motion: renderer previously rejected every vertical or
diagonal visual position, snapping to canonical positions on slopes and turns.
Interpolate only existing committed gait samples within bounded displacement;
test swept eye segment against canonical solid cells with clearance. Obstruction,
reduced motion or invalid candidate retains canonical view; no predicted move,
collision authority, targeting bypass or altered save semantics.

JW383-03 movement frame pacing: existing adaptive 300/250/200/400 raster sizes
retained. After three consecutive >24 ms measured complete explorer rebuilds,
allow existing tier downshift after 200 ms during motion instead of three
seconds, with reset on generation change. No detail increase during motion;
fast stationary presentation can recover detail under existing hysteresis.
Worker compute and main-thread draw both considered. Same DDA, textures,
terrain, vegetation, pick and budget thresholds; dynamic resolution can be
temporarily lower when rendering is costly. Raster-only Node CPU comparison
(60 paired warm samples each, 390x664 viewport): 176x300 p50 13.76/p95 22.04 ms,
147x250 p50 9.51/p95 16.05 ms, 117x200 p50 5.87/p95 10.15 ms. Shared runner
load present; not browser frame time or native device evidence. Rejected ray
cache experiment: no p95 benefit, not included.

Verification: old compiled parent fails clock-skew, neutral reversal and refused
capture regressions; candidate strict TypeScript/build/boundary checks and
285/285 npm tests passed. Added native-browser event-routing regression using
trusted browser mouse pointer with simulated capture refusal, direction change
outside pad and no post-release receipts; syntax verified, hosted browser runs
required. Preserve actual saves, protected preview, existing zero-cost services,
main and unrelated branches. No merge or deployment authorized for this
successor; production HOLD. Next: certify exact successor workflows, then obtain
owner-authorized protected preview and actual iPhone play feedback.

## JW384 — touch-first GPU exploration and continuous pressure cadence, 2026-12-29

Owner feedback on the deployed JW383 build 66168e879b66e2d02066154c600d4699352259ad:
movement still choppy/glitchy on iPhone; target is a fluid original block-world
adventure. JW383 exact-head eight workflows passed (push 52651856779,
52651856722, 52651856705, 52651856731; PR 52651862947, 52651862790,
52651862691, 52651862655). Owner-authorized protected Vercel preview
dpl_C9oAdMrh6tvUbUT3aP58JngXpfBR served exact SHA and game HTML HTTP 200.
Native iPhone acceptance FAILED per owner despite those automated passes.

JW384-01 renderer selection: ordinary touch-first 3D now selects existing
WebGL2 retained terrain geometry, not the CPU per-pixel DDA raster path.
Normal Walk 3D enters first person instead of orbit; explicit frontier=1
diagnostic route retains its previous third-person entry, explicit frontier=0
and persisted preference remain authoritative. Context creation failure
retains existing compatibility fallback. Menu hardware selection is explicit.
Active renderer exposed via data-renderer; visible build label and exact SHA
now stamp the current milestone. First-person GPU uses same proved swept-eye
clearance as the compatibility renderer; instrumentation reports actual
submitted rather than unrestricted requested pose. No new terrain authority,
mesh replacement, lower resolution, or modified release limits.

JW384-02 motion continuity: at partial pressure a 400 ms repeat cadence
previously animated a 190 ms step then remained stationary for 210 ms.
Carry bounded 190–540 ms pressure cadence in transient movement admission
metadata through exact durable receipt; no save or wire format change, no
prediction. Match visual horizontal duration to that cadence, and evaluate
prior flat segments at the confirmed perpendicular step's receipt rather than
the stale displayed sample. Vertical physics and reverse safety retained.
New tests against deployed parent reproduced both old failures; corrected
locally with exact continuous displacement for eight successive 400 ms
segments. Shared stream still has fixed default receipt timing and needs
further investigation; simulation remains grid-authoritative (not full
continuous collision physics).

Verification: npm test strict types/build/boundaries and 289/289 tests PASS.
Original local browser executable unavailable. Existing compatibility-path
browser tests now select frontier=0 explicitly (all assertions/sample counts
and performance gates retained). New default mobile WebKit test selects
ordinary path, asserts WebGL2 first person, actual held pointer alternating
movement, eight committed steps, no drift/errors, records every frame interval
across six seconds and applies the unchanged JW354 preview/production limits.
Browser test syntax passes; exact-head hosted execution REQUIRED. This route
is a materially different rendering strategy, not physical iPhone performance
certification. No merge/deploy without separate authorization. Native device
acceptance remains OPEN/failed; production HOLD, zero-cost and existing saves
preserved. Next investigate sustained GPU regional rebuild timings and native
feedback; longer-term continuous collision/locomotion authority requires
explicit deterministic versioned design before changing world protocol.

### JW384 successor — iPhone renderer admission
Exact failed head: 7dbb1275d114ac2721b4db273bd1818d2c18539e.
Push/PR browser runs 52659880262/52659885946 failed the same pre-movement
coarse-pointer/touch assertion; sustained movement was **not** exercised.
Kernel, types and native Cloudflare passed on both events. iPhone WebKit
can report a fine/absent pointer capability; recognize the iPhone UA as
an additional GPU preference, retaining saved/query overrides and actual
WebGL availability fallback. Browser now records capability evidence,
asserts the configured iPhone identity and still requires WebGL2, held
movement, receipts and unchanged frame budgets. Certification remains open.

### JW400 / JW401 — authoritative locomotion reconstruction, first isolated slice
- Prerequisite PR #16 JW384 successor 45f17f7644a34bb741227baa672686f2c2635614:
  push/PR strict TS, kernel and native Cloudflare workflows passed (runs
  52735290521/52735297041, 52735290548/52735297052,
  52735290518/52735297069). Browser runs 52735290599/52735297119 pending
  at observation. No native iPhone result. Parent test suite 289/289.
- Root cause of original locomotion: timed cardinal commands move whole voxels,
  gait only interpolates completed grid transitions; partial pressure changes
  command cadence rather than physical velocity. Repeated durable actions and
  terrain/presentation work can stall movement. JW401 now introduces a versioned
  fixed-point physical body (1024 units/block, 50-ms tick), velocity, radial
  input, bounded six-tick leases, gravity/jump, swept collision, tangent sliding
  and cross-player/body placement protection. The old grid position remains a
  derived compatibility cell; no speculative world position is admitted.
- Runtime uses deterministic drive commands and exact replay. Old worlds are
  unchanged when locomotion absent; malformed state/position/speed is rejected.
  Shared v2 deliberately refuses drive and continuous checkpoint states until
  negotiated protocol, stream and lifecycle integration. Rollback to older
  readers after writing new journal events is not certified: no production use.
- In isolated solo GPU path (?locomotion=1 with GPU), joystick updates analog
  intent independently of discrete cardinal repeats; renewals bounded to
  100/200 ms, neutral on release, stop on hidden/menu/recovery before advancing.
  Jump button, authoritative-sample interpolation and diagnostic position
  applied to real gameplay. Existing compatibility/keyboard routes are kept.
  Normal GPU renderer and existing transactional saves still used. The
  independent simulation/persistence scheduler and chunk work are not complete.
- New local regressions cover actual runtime ticks, pressure/diagonals/reversal,
  wall slide, gravity/jump/head clearance, peer collision, replay, malformed
  snapshots, build occupancy, boundary and receipt/legacy transition, admission
  cadence and presentation. Hosted browser tests include actual held-pointer
  frame evidence, stop/reload and IndexedDB batch replay. No native certificate.
- Next: verify both JW384 and JW401 exact-head hosted runs, repair genuine
  failures; complete input latency, interruption and terrain pick correctness;
  then JW402 GPU chunk pipeline, JW403 persistence scheduling and JW404 playable
  integration. Production HOLD; no merge/deployment, zero-cost unchanged.

JW401 final local verification: 300/300 tests PASS (11 new), strict TS,
layer boundaries and typed build PASS. Aim/placement selection now invalidates
on sub-block origin movement even without a revision/cell change; terrain reach
uses actual origin, stale moving direct taps fail closed. Browser spec syntax
checked; no claim of browser/native device success or full engine completion.

### JW384 successor / JW402-A — sustained mobile renderer correction
Prior exact head 45f17f7644a34bb741227baa672686f2c2635614 completed 7/8
workflows: push browser 52735290599 PASS; PR browser 52735297119 FAIL
(job 163214753757, JW384 held steering p95 = 42 ms; unchanged preview
limit 40 ms). All six strict TS/kernel/Cloudflare runs PASS. Touch default
admission was corrected but frame pacing was not certified.
Source correction: near terrain cache supplies ordered borrowed region
rows directly to the indexed GPU packing stream instead of allocating
three full aggregate Float32 arrays and another tight vertex copy.
Global vertex attributes, index order/width and culling bounds preserved.
Scratch reserved before allocation and released on every path. GPU render
path enabled; diagnostic reference remains available. Added exact browser
pixel/terrain-pick comparison across edits, negative travel and orientation.
Ordinary touch GPU gameplay uses bounded 720/640/560-pixel longest-side
internal backing with 24 rendered-frame observations and sustained fast
recovery hysteresis. Logical viewport, input, interaction authority and
frame limits unchanged; this is an explicit visual-resolution tradeoff
during sustained slow rendering, not a native-device performance claim.
Held WebKit evidence retains every interval and records selected backing.
Paired local Node meshing/packing test, 36 travel/edit cases against actual
JW401 parent source: byte-equivalent packed attributes/indices/ranges 36/36;
22,427,280 aggregate staging bytes avoided over sequence; p50 17.52->16.68
ms, p95 86.55->63.02 ms, max 105.57->81.90 ms. Candidate included extra
diagnostic copy; accounted owner peak rose 1,266,284->1,301,192 bytes because
packed scratch now charged. No WebGL/browser/device timing inference.
JW402-A does not yet implement worker scheduling or independent GPU chunks.
Require exact successor browser evidence, do not merge/deploy. No recurring
cost, legacy world state unchanged.

Final local strict build and npm test: 293/293 PASS (four new JW402-A tests). Browser specs syntax PASS; hosted certification pending.

### JW401 successor — browser-certified parent and ordinary mobile admission
Prior exact JW401 head bd1d87df871e6929a74ecdee97f6627633a1c3ed: all
eight hosted workflows PASS. Push browser 52736647447, PR browser
52736673250; push/PR kernel 52736647517/52736673223; strict TS
52736647958/52736673346; local Cloudflare 52736647535/52736673336.
Prior two-body deterministic stress evidence: 4096 ticks, 2048 drive
commands, 8192 collision assertions, 69 exact replay segment equivalences,
all passed. Local Node Runtime.advance only p95 0.122565 ms, p99 2.014496 ms,
max 5.134536 ms (all samples; not browser/native timing).
Integrate JW384/JW402-A prerequisite fb412f4af8ba5d13f80f83e35337c7ad8c5d4743
in isolated PR17. With previous browser evidence, ordinary mobile solo GPU
play now selects continuous motion without query flags; explicit
locomotion=0, frontier=0, diagnostic frontier=1 (unless explicit
locomotion=1), desktop default, and shared v2 remain conservative.
WebKit actual-pointer/reload test now enters via ordinary URL; Chromium
retains explicit feature exercise. No assertions/performance limits reduced.
New candidate requires fresh exact-head certification; prior native iPhone
gate remains open. No authorized PR merge or deployment.

Final integrated local verification: npm test 305/305 PASS; strict TS,
boundaries, typed build and three browser spec syntax checks PASS.
Previous JW401 browser evidence verified from job logs: 301 passed per
push and PR browser run; both engines passed held joystick/reload and
IndexedDB exact replay. PR synthetic checkout
02df8b486ce80457ae3ecfaac883f594395ee49b tree
2eb494463cc990c14beeb41b78d296a564d046d8 equals prior source tree.
New ordinary mobile default and adaptive backing need fresh browser
certification; physical device, worker and independent persistence gates open.

### JW402-B — bounded ahead-of-travel region worker
Dependency: PR17 16c278327d19836194ad9419afb51c252b67bd8d, base PR16
fb412f4af8ba5d13f80f83e35337c7ad8c5d4743. At observation, both exact
heads have six passing strict TS/kernel/Cloudflare push/PR workflows;
four browser runs remain in flight (PR16 52739386006/52739395080,
PR17 52739806770/52739813863). Preserve those heads; isolate this slice.
Root cause: even with direct streamed GPU packing, regional voxel sampling
and mesh generation occur synchronously when the player crosses a snapped
8-block horizontal window. Engine now forecasts adjacent horizontal window
from authoritative motion, requires repeated forecast, and prepares missing
regions in a real module Worker while gameplay continues. Worker receives
only intersecting canonical chunks plus a one-voxel halo; no full world,
receipts, entities, duplicate terrain generator or authority. One in-flight
job, at most four ready regions, 4096-vertex and 1024-edit caps, timeout,
512 KiB foreground headroom plus accounted typed-array output/halo backing.
Worker result accepted only with identical immutable halo dependency
references and structural/row/backing bounds; ownership lease transferred
to cache. Exact synchronous fallback for late, rejected, stale, dense,
legacy, failed, or unavailable jobs. Old result discarded on edit/turn,
memory priority, renderer disposal, context loss and resize. No movement
prediction affects simulation or terrain picks; worker cannot publish a
world or frame. Main ordinary GPU path enabled (diagnostic fixed paths
unchanged unless explicit continuous mode). No changed frame limits.
Local Node actual worker module test plus fake endpoint adversarial tests:
near-halo invalidation, distant edit reuse, cancelled/late result, malformed
result, admission/failure/timeout and disposal, memory zero on release.
Controlled 12 horizontal transitions with actual worker allowed to warm in
advance: 48/48 region jobs submitted/completed/consumed, packed geometry
byte-equivalent 12/12. Render-preparation only p50 synchronous 11.2861 ms
vs prewarmed 4.5046 ms, p95/max 88.6974 vs 35.8480 ms (12 samples).
Worker warm wait itself p50 23.2785 ms, p95/max 163.3996 ms, intentionally
excluded from foreground benchmark because scheduled ahead. Diagnostic
copies included; owner peak 1,289,648 bytes for CPU region cache/worker
benchmark only. This is not browser frame time or iPhone latency; first
frame, vertical travel, GPU aggregate upload, decor rebuild, and missed
prefetch still synchronous. Added actual Chromium/WebKit module-worker
GPU pixel/pick/ownership equivalence test; hosted verification required.
Remaining JW402: independent GPU chunk stores/uploads and vertical/decor
scheduling. JW403 persistence remains open. No PR merge or deployment.

Final local reviewed source: npm test 311/311 PASS; strict build, package boundaries and worker browser spec syntax PASS. Six new focused tests, including actual Node worker-thread transfer, pass.


### JW401-STEP — iPhone forward/backward joystick report (2026-12-30)
User tested protected Vercel preview dpl_GYXsTxpdd4kWneHRrTGoLtjK8HJF,
exact certified source bd1d87df871e6929a74ecdee97f6627633a1c3ed.
Observed up/down glitch, left/right relatively better. Reproduced independent
terrain traversal defect via actual seed-17 Founding Valley runtime: spawn
foot y=0, four adjacent surfaces y=1. The v1 continuous solver stops after
205/1024 block in every cardinal direction at the spawn lip; legacy grid
solver already had a grounded step-up. Camera-relative analog mapping
produces correct signed intents. This is concrete terrain-blocking evidence,
not proof of all native input/frame-pacing causes. Down/backward also meets
the deliberately solid second player at x=2; collision must remain intact.

Implement explicit journaled step:true for new solo continuous commands;
version 2 locomotion adds bounded one-block grounded terrain ascent via
full-body swept upward, horizontal and downward collision proofs. No ascent
through taller terrain, low ceilings, entities or while unsupported; at
most one block per tick. Existing v1 drive events/states and fingerprints
retain their original physics; v2 receipt identity includes the mode and
legacy replay stays exact. Shared protocol remains gated. Confirmed-pose
presentation takes a collision-safe vertical-first step path. No changes
to save identity, realm, terrain generation, shared protocol, performance
gates or infrastructure. Rollback to older code after writing v2 states
is not certified; separate preview origin and no production activation.

Local original-base code blob hashes verified; actual seed-17 forward
travel 5408/1024 block in 25 ticks, backward 1229/1024 before peer collision,
left/right 5408/1024 each; all four reach surface y=1 and preserve body
clearance. Focused 14/14 and npm test 303/303 PASS including four-direction
world traversal, tall-wall/ceiling/peer rejection, v1/v2 replay and
step presentation. Four new actual pointer browser cases syntax PASS;
local browser executables unavailable, exact-head hosted CI pending.
No iPhone certification, no merge/deploy. Preserve independent PR16/17/18
certification; integrate correction after review; native direction-specific
frame pacing remains open.



### JW410 — Integrated playable world / mobile reliability (2026-12-30)
- Baseline: main 48f65f58065aecc68e92d9451c9c56ac2423c3c6 includes #13 offline;
  integrate #14–18 ancestry through e7994b2245003871518d9faf7fcc8663c854058b,
  and isolated JW401 step hotfix 0d364a01a37b1e3f890e39a9ec9cf5f6fd5ab140.
- Exact-head prior evidence: #14 ae7fc3ce and #15 b8202202 had 8/8 on
  their earlier bases; #16 fb412f4a, #17 16c27832, #18 e7994b22 and #19
  0d364a01 each 7/8 (push Browser failures). #19 push run 52744053844
  job 163244212480: four held-pointer cardinal tests passed in each
  Chromium and mobile WebKit; two sustained WebKit p95 tests 42 ms
  versus preview 40 ms. PR Browser 52744138916 passed. Do not certify
  based on the passing event alone.
- JW410-GROUND: bounded 211x211 absolute ring cache, exact highest-solid
  sampling, invalidate on world/terrain/elevation change, clear entering
  stripes only, reject stale callback, release through pressure/context
  lifecycle. Differential full apron/decor geometry tests across travel,
  negative indices, edits, elevation and world changes.
- JW410-FRAME: severe pressure attack after six of eight >40 ms frames
  with 16-frame cooldown; retain 24-frame normal hysteresis, 180-frame
  recovery, existing tiers and unchanged preview/production gates.
  Isolated spikes do not degrade quality. Actual browser frame
  improvement remains unverified.
- JW410-TLS: initial local parallel suite had TLS fixture failure;
  isolated run passed. Teardown now stops child before deleting its
  SQLite directory. No security assertion weakened.
- Verification: integration full suite 320/320 before final adaptive
  change; after final change strict build and targeted 32/32 PASS.
  Final exact-head full suite and eight hosted workflows required.
- Release: conditional owner authorization for certified merge and
  protected private preview only; no production activation, no paid
  infrastructure. No actual historical family save supplied. Retain
  migration/replay compatibility. Reconcile superseded PRs by ancestry
  only after certified integration. Native iPhone feel not certified.
## JW401 — Valley gameplay reference integration (2026-12-30)

Owner physically tested the external Valley First Camp prototype and directed
the larger Reborn game to follow its smooth gameplay standard. Candidate
based on PR13 merged main 48f65f58065aecc68e92d9451c9c56ac2423c3c6.
Implementation, not a second game: Adventure 3D opt-in profile integrates
proportional joystick, committed analog walk presentation, original character
geometry, camera presets and adaptive viewport resolution with existing world,
saving, progression and Classic view. Local 277/277 tests and 3 focused
Chromium phone-viewport browser cases pass. Native iPhone, hosted workflows,
continuous authoritative locomotion, companion grounding and visual parity
remain open. Evidence production/evidence/jw401-valley-adventure.md. Preserve
all acceptance limits and production HOLD; do not claim full game completion.

## JW402 — canonical subcell locomotion (2026-12-30)

Dependent isolated successor of PR21 9ebc842691fb95f204c92ceba241de97686d17eb.
Replaces cardinal quantization for solo Adventure GPU joystick with validated
1/256-block canonical displacement, proportional pressure, bounded swept
footprint, deterministic sliding, grounded step-up, offset-aware collision/
placement/gravity, validated snapshots and deterministic replay. Same
durable command journal; legacy centered state remains readable. 284/284
local tests, 4 new-profile and 4 existing-control focused Chromium browser
cases. 2000 synthetic prepared movement commands returned to exact origin;
CPU admission/serialization p95 0.559ms (not actual IndexedDB or GPU).
Shared client and legacy defaults unchanged; new journal cannot be read by
older runtimes. Native iPhone/WK, hosted checks, mixed-version recovery,
vertical physics and terrain grounding remain open. Evidence
production/evidence/jw402-continuous-locomotion.md. Preserve production HOLD.

## JW420 — Unified Adventure Engine and Playable World (2026-12-30)

- JW420-01 (critical, implemented locally): reconcile PR20 and PR22/21 with
  one canonical physics drive path. Preserve ancestry of PR14–19 and both
  historic journal encodings. Acceptance: exact replay, no dual pose,
  analog/collision/vertical physics, legacy compatibility and shared recovery.
  Evidence: strict build and 334/334 local tests; browser certification open.
- JW420-02 (high, correction implemented): GPU ray-picking admission must
  refuse under exhausted resource budget instead of evicting optional ground
  cache synchronously. Acceptance: JW323 pressure test on both hosted engines.
- JW420-03 (high, open): WebKit p95 previously 42ms (PR21); no budget change.
  Collect exact-head p95/p99, terrain, joystick, camera and frame pacing.
- JW420-04 (high, open): PR22 mobile host recovery reached same revision but
  reported sync access-control error. Reproduce and certify without weakening
  recovery assertions.
- JW420-05 (high, integration implemented): Adventure launch, character and
  camera presentation, drive controls, contextual tools, offline shell,
  quiet save and chapter continuity. Acceptance: actual playable progression
  and owner iPhone reference comparison; no claim of full world completion.
- Release: eight exact-head hosted checks, owner-certified private preview
  only; no production activation, paid infrastructure, or fabricated device
  evidence. Preserve 40/83.3ms preview and 33.4/50ms production budgets.
- Additional evidence: four focused Chromium software-GPU Adventure tests
  passed; all PR14–22 exact heads are ancestors of the integration. Local
  software GPU is not native iPhone or hosted full-suite certification.

## JW421 — Adventure input lifecycle (2026-12-30)

- JW421-01 (high, implemented): held Adventure keyboard previously entered
  cardinal move gateway while touch used physics drive; unify keyboard intent
  with normalized camera-relative drive, preserve compatibility controls.
- JW421-02 (high, implemented): prevent stale held input after save failure,
  visibility change, view invalidation or blur; reject new input during save
  failure and reject cancelled keyboard autorepeat. First neutral release
  no longer consumes an already-available active cadence slot.
- Evidence: strict TypeScript and 335/335 tests; focused browser test added.
  Exact hosted and physical iPhone verification still required.
- JW422 independent runtime scheduling, JW423 environment streaming,
  JW424 character grounding and JW425 contextual progression remain open.
  No changes to persistence protocol, canonical state or preview gates.
- Focused Chromium software-GPU browser test: 1/1 JW421 passed (5.5s),
  verified canonical drive receipts, no cardinal move receipt and stopped
  position after blur/repeat plus saved neutral velocity.

## JW421 certified release evidence — 2026-12-30

- PR24 eight hosted workflows passed; exact source tree
  d6d14be69bb6b4745a5abb967e9604763c2e23d4. Authorized main merge
  a972535d8b9f8d7b094e97ed3e65754b6d83b88c exactly matches tree.
- PR23 merged by ancestry; its independent failed push browser gate is
  superseded by the certified PR24 combined source, not reclassified.
- Vercel protected preview deployment dpl_6kXfKrQba6MQcnn5yLWJFopDo2hZ
  READY, target null, source metadata matches merge; page and module HTTP
  200. Hobby plan and SSO protection retained. Production HOLD.
- Post-merge browser and physical device gates still outstanding.

## JW422 — independent scheduling (2026-12-30)

- JW422-01 (high, implemented locally): physics and checkpoint criteria
  formerly depended on display callback. Separate timer-owned simulation
  and checkpoint scheduling from rAF projection for Adventure direct
  launch and explicit schedule=independent. Timers are not worker threads.
- JW422-02 (high, tested): epoch-cancel timers, reset elapsed time on pause,
  visibility and retry; keep single deterministic kernel and immediate
  command journal. Shared/legacy remain unchanged.
- Evidence: 337/337 local regression tests; six focused Chromium cases
  passed, including no-rAF movement and automatic settled save. No hosted
  or native device claim. Preview 40/83.3ms budget unchanged. Production HOLD.

## JW422 exact-head gate and JW423 environment streaming — 2026-12-30

- JW422 PR25 exact head d9a04c4c3ef7ddd8c90cbec40f23b481e5348651:
  push strict/kernel/Cloudflare 52846204297/52846204283/52846204344 and
  PR strict/kernel/Cloudflare 52846229867/52846229912/52846230051 passed.
  Both browser workflows 52846204261/52846230798 still running at observation.
  Merge and preview promotion remain gated; existing PR24 preview unchanged.
- JW423-01 (high, local tests pass): camera-relative decorative RNG caused
  world-coordinate relocation, including after tree exclusions changed RNG
  consumption. Absolute 16-block seed/cell generation; bounded 25 cells,
  fixed spawn clearing, deterministic trees/rocks/grass, canonical heights.
  Projection only: harvest, growth and saved vegetation edits are not added.
- JW423-02 (high, local tests pass): ground cache formerly cleared all 44,521
  column slots on directory change. Compare immutable chunk references only
  within overlapping window and relevant vertical slices; invalidate impacted
  cached columns incl. rollback; retain conservative legacy invalidation.
- JW423-03 (medium, local tests pass): worker admission checks headroom
  before speculative snapshot capture; existing bounded transfer, foreground
  priority and exact halo proof remain intact. GPU regional packing retained.
- Evidence: strict build, 339/339 kernel/regression tests; seam stability,
  distant/vertical edit hits, local invalidation, rollback, geometry bounds,
  exact scalar ground, and unchanged near terrain digest. Decor digest
  intentionally revised for stable placement, not a terrain change.
- Outstanding: hosted browser performance, native iPhone comparison,
  further independent GPU-resident regional uploads, and dynamic vegetation
  gameplay. No budget change, no paid services, production HOLD.
- Focused Chromium software-GPU browser evidence: 4/4 passed (32.8s):
  independent near/wide invalidation and interrupted upload recovery;
  Valley third-person view switch and world identity; joystick movement
  and reload; real worker streamed region pixel/pick equality.

## JW422 release and JW423 geometry pressure successor — 2026-12-30

- PR25 all eight completed checks (IDs in engineering checkpoint);
  source/synthetic/merged tree 59f744620012c4f52ac76d8224a5296424bfe9b8.
  Authorized main merge 0d95582feb730f6501eea67f39f7effda3bd019b;
  existing protected Hobby preview dpl_Ccg4coGHugEHWTuE5VTka66H78fT
  READY and verified page/module responses HTTP 200. No production target.
- Prior PR22 exact head included by ancestry; JW420 supersedes its separate
  live solo control lane; no duplicate application of old code.
- JW423-04 (high, certification open): PR26 3e616d0 push browser passes,
  PR browser fails three WebKit frame p95 limits at 46/49/41ms. 324 tests
  passed, three failed. Because JW150 is Canvas-only, vegetation is not
  established as the sole cause. No acceptance changes.
- Implemented exact apron typed-array emission and direct ordered two-span
  packing, preserving signed Float32 values, index order, visibility ranges,
  and shader diagnostic path. 340/340 local tests; 60 alternating paired
  CPU observations p95 19.862→4.628ms, no frame-rate claim. Native and
  hosted exact successor checks remain open. Retarget successor to merged
  main with no core world-state change. Production HOLD.
  Focused local software-GPU Chromium 3/3 passed on final source (23.5s):
  Adventure views, analog/settle/reload and streamed GPU pixel/pick
  equivalence. Native WebKit timing is not certified.

## JW423 exact asset emission and visibility work avoidance — 2026-12-30

- PR26 5e7e671298d9fad98376d1bee138391fdd6d39b9: 7/8 hosted;
  push Browser 52851996961/job 163611697450 failed WebKit frame p95
  JW310 43ms, JW384 48ms, JW400 47ms (40ms gate); PR Browser 52852006962
  passed. No correctness failure identified in those logs. Keep gates.
- JW423-05: original procedural mesh emitter allocated an array per triangle,
  divided identical normals three times and regenerated coincident cone and
  ellipsoid endpoints. Emit original vertex order directly, reuse exact
  interior endpoints and bounded ellipsoid rows, preserve seam arithmetic.
  No asset density, winding, normals, color, viewport, shader or world change.
- JW423-06: skip compact-plan scans before any stable occlusion discovery
  exists; skip generating/uploading retracted hidden local player (keep
  existing owned figure, refresh on visible submission). Exact fallback,
  proof and disposal behavior preserved.
- Benchmark: 12 warm-ups, 60 alternating paired CPU decor generations
  (seed 17, bounded moving centers, deterministic synthetic ground).
  Median 5.820→4.707ms, p95 21.161→13.071ms. Same output hashes against
  predecessor over positive/negative decor, legacy and Adventure figures,
  market. Synthetic CPU metric, not browser frames or native performance.
- Strict build and 342/342 local tests; 5/5 focused Chromium (12s):
  hidden local animation performs no upload and becomes visible correctly,
  exact compact pixels/picks/ownership, paired compact intervals, Valley
  joystick/reload and actual worker streaming. Local WebKit installation
  succeeded but host GTK4/Graphene/WOFF2 libraries absent; no local WebKit
  result. Hosted exact-head correction remains the gate.
- PR27 abcebfffb5052852a1af41853fd087bf0277130d is separate dependent
  character candidate; six non-browser workflows pass, two browser runs
  pending at observation. Do not duplicate old changes or merge before
  upstream exact-head certification. Original feature reconciliation remains
  in PR27. No budget change, added costs or production activation.

## JW424 and original-feature completion reconciliation — 2026-12-30

Commit ancestry is not feature completion. PR15–19 and PR22 exact heads are
main ancestors; PR14/20/21/23/24 are already merged. Keep original capabilities
and classify only the operational slices as implemented, never the full vision.
PR25 is now certified and deployed (see preceding evidence); PR26 successor
5e7e671298d9fad98376d1bee138391fdd6d39b9 is 7/8: push Browser 52851996961
(job 163611697450) failed WebKit p95 JW310 43ms, JW384 48ms, JW400 47ms
against 40ms. PR Browser 52852006962 passed. No merge or budget waiver.

| Original commitment | Source/test evidence at reviewed baseline | Remaining completion gate |
|---|---|---|
| Immersive Classic/3D, keyboard, proportional touch, camera, joystick (#6/#8/#10/#17/#19/#21/#22) | canonical drive, gait, view switching, inversion, four cardinal/replay tests | native feel, sustained performance, co-op drive and interruption |
| Quiet saves, offline and family recovery (#10/#12/#13/#14) | journal, checkpoint, offline shell, export/archive, recovery tests | verified actual device recovery, two-phone pairing, endurance; no family save supplied |
| Trees, plants, tools and atmospheric biome (#14/#16/#20) | original GPU/Canvas decoration, visible tools, canonical height sampling | PR26 failure resolution, resident GPU regions, harvest/growth persistence, biome/shoreline/cave integration |
| Founding Valley and West Road (#9/#15/#16) | mine/build commands, kiln/beacon, cottage/field/feast, mill/trade/football; chapter/recipe/placement tests | cohesive mobile chapter completion, contextual inventory/craft/build feedback and varied recipes (JW425) |
| Family characters (#5/#21) | original distinct meshes, independent pose per actor, canonical fixed-point movement | JW424 grounding/animation; native visual evidence, companion behavior and optional likeness separate JW360 |
| Civilizations, infrastructure, economy, technology | one cottage/crop, Rowan, market/mill and pitch; deterministic bounded farming | multiple citizens/settlements, jobs, production chains, tech progression, modern city management |
| Sports, careers, skills | West Road football command and milestone | interactive sports, durable careers/skills and progression (JW360 independent) |
| Shared solo/co-op world | canonical command authority, replay, co-op transport, secure pairing tests | native two-device access/reconnection, full shared continuous gameplay, endurance |
| Original art/audio | procedural assets, rendering and resource tests | final cinematic assets, animations, audio, accessibility and measured budgets |

JW424-01 (high): Adventure stance shoes previously rotated above ground
simultaneously; now one shoe touches the local canonical foot plane for
every tested stride phase and the other lifts. Distinct family proportions,
bounded mesh ownership, unchanged physics and camera authority.
JW424-02 (high): clock-driven swing continued during airborne and vertical
movement, and heading reverted to legacy heading at rest. Confirmed travel
distance drives the ground cycle; vertical movement uses climb/neutral swing,
stationary heading persists, pauses and reduced motion clear stride state,
and companion pose state is independent. No world modifications.
Outstanding: hosted/browser/native evidence, actual foot planting on every
terrain slope, companion behavior, and the remaining roadmap above.
- Actual final local evidence: strict build and 343/343 tests passed, including
  both silhouettes over 37 stride phases, distance-based gait, airborne
  neutral, heading retention, independent companion, reduced motion and pause.
  Three focused Chromium cases passed (7.8s): Adventure view/world identity,
  joystick and reload, diagonal proportional drive and exact settled reload.
  No native performance claim. This is a dependent source candidate, not a
  preview release or completion of the original feature set.

## JW425-A — actionable West Road contextual progression (2026-12-30)

- Independent gameplay/presentation branch on certified main
  0d95582feb730f6501eea67f39f7effda3bd019b (JW422). PR26 0c0d565 and
  PR27 abcebff remain in hosted browser certification (six non-browser
  checks on both); do not modify their source or claim their gates satisfied.
  This slice uses only existing canonical commands, does not depend on
  unmerged rendering/animation changes, and requires combined certification.
- JW425-01 (high, implemented): after first bread, journal was read-only.
  Added contextual actions for Mira invitation, purchase of missing mill
  stone, mill construction, pitch opening and football shot. Display
  personal/shared costs, existing canonical site clearance, proximity,
  market inventory, flour and shot cooldown. Show resume guidance while
  paused. All use the existing durable action gateway.
- JW425-02 (high, implemented): displayed road action identity/actor captured
  on pointerdown; resolve current proof before dispatch, never substitute
  a newly available action after peer progress, movement or resource change.
  Existing First Light recipe, HUD controls, and canonical reducers remain.
  No save-format or protocol change.
- JW425-03 (medium, implemented): actual revision-backed feedback for
  Mira arrival, mill, pitch and shot; no invented score or reward.
- Evidence: strict build and 338/338 local tests. New unit case uses actual
  reducers through invitation, trade, mill, flour harvest, pitch and shot,
  rejects stale/blocked/wrong-actor/out-of-range/insufficient/cooling action,
  checks resource cost and serialized projection. Focused Chromium 2/2;
  full existing Founding Valley browser journey now exercises journal
  actions, real mining, construction, farming and milling delays, market
  buy/sell, shot and checkpoint reload, finale 9/9 milestones (about 60s).
  Original HUD actions remain visible and canonical; buy/sell also used
  directly. Browser uses Classic compatibility projection, not native iPhone.
- Outstanding: hosted exact-head and combined PR26/27 evidence, direct
  native Adventure journey, dynamic vegetation harvest, broader crafting,
  construction animation, sports, careers and civilization. No production
  activation or paid infrastructure; preserve all existing performance gates.

## JW426 — exact-head combined adventure integration (2026-12-30)
- JW426-01 (high, implemented, certification pending): integrated PR26
  0c0d56567bccf983ed501643ec841496aad615fc (GPU regional vegetation and
  terrain worker), PR27 abcebfffb5052852a1af41853fd087bf0277130d (continuous
  actor animation), PR28 f649f0be8bfbccc95553bc5bf2c08168154d6091 (canonical
  West Road journal). All three source heads preserved as ancestors; only
  append-only register/checkpoint conflicts, both histories preserved.
- Base main 0d95582feb730f6501eea67f39f7effda3bd019b. Combined local
  source tree before this evidence entry 498c55991f9c2ba6cf03b4469df28bebe4a767c1.
  Strict build and full npm test 346/346 pass. Focused combined Chromium
  examination started; not yet a hosted or native device certification.
- PR27 eight hosted passes (52860759266/52860759290/52860759325/52860759307,
  52860767539/52860767617/52860767659/52860767599). PR26 and PR28 each six
  non-browser passes; browser runs 52861598538/52861609174 and
  52862846604/52862851874 still running at observation. Older PR26
  head missed WebKit p95; no budget change or waiver.
- Acceptance: final combined push and PR runs must pass all four workflows
  each, verify unchanged main and final tree; only then authorized private
  preview integration. Preserve production HOLD, 40/83.3 preview and
  33.4/50 production frame gates, zero recurring infrastructure.
- Next independent source: canonical interactive vegetation, expanded crafting,
  construction presentation and civilization progression; no assertion that
  existing scenery is harvestable or that original feature breadth is complete.

## JW427-A — canonical rooted vegetation interaction (2026-12-30)
- JW427-01 (high, implemented; local verification only): GPU trees and grass
  previously moved to the next highest terrain after excavation or construction.
  Added one canonical read-only root support query using original generated
  surface identity, current soil and air above. Classic, isometric, CPU
  explorer and GPU explorer projections now suppress unsupported roots;
  preserve neighboring asset identity and consume unchanged deterministic
  streams. Rock decoration unchanged. Obstruction bounds are emitted only
  with actual surviving tree geometry. No separate foliage state or save
  schema change: existing canonical terrain commands persist removal/restoration.
- Base exact PR29 7dedd894ff69aaa530493ef634af0b647372cfa7, tree
  03d3a179cd274b8530c0ca833e90daf1db17a50e. PR29 local Chromium 6/6
  including full Founding Valley journey and checkpoint; hosted six
  non-browser pass, browser pair 52863704496/52863708778 pending when observed.
- Evidence: npm test 348/348; two new regressions exercise canonical mine/build,
  legacy/generated and flat/chunk worlds, serialized reload, soil restoration,
  burial, immutable prior state, stable neighboring mesh/obstruction geometry.
  Focused Chromium 9/9: camera/picking, Adventure view cycling, input/reload,
  no-WebGL, scheduler under blocked presentation, worker regional equivalence.
- Remaining: actual wood/forage harvest, canonical plant identity across
  rendering styles, timed regrowth and wood inventory/crafting; construction
  animation and civilization expansion remain open. Root soil removal is not
  direct tree chopping or independent plant simulation. Hosted WebKit and
  physical iPhone gates unresolved; performance budgets and production HOLD
  unchanged. Keep this dependent branch separate from PR29 certification.

## JW428-A — Adventure resource targeting and interaction (2026-12-30)
- JW428-01 (high, implemented; local verification): iPhone screenshots showed
  a prominent Mine button in third-person Adventure that only cycled tools,
  with no selected terrain indicator or actionable material feedback. Source
  confirmed first-person aimed action was hidden in third-person. Adventure
  (including Overlook) now explicitly selects a rendered, reachable terrain
  face by tap; shows a marker and separate Mine earth/stone or Place earth/
  stone button; labels the tool selector separately. Legacy direct taps and
  first-person reticle/hand remain unchanged.
- JW428-02 (high, implemented): selected actor, exact command revision,
  interaction origin, current tool, camera and viewport must remain current;
  repick the same screen point at action and revalidate through existing
  canonical terrain and durable command admission. Camera movement retires
  old presented world; motion, menu, blur, resize, tool and perspective
  changes retire the marker. No ray probing on idle without explicit tap;
  no new simulation state, command, save format or resource reward.
- Dependent on PR30 08dbc4eda99fab0012538c63c420d62563d61f3b tree
  f388ad77855fef483bc46ec38386ec0482d17e76. PR26/27 eight passes;
  PR28/29/30 six non-browser passes, browser pairs still executing Playwright
  at observation (52862846604/52862851874, 52863704496/52863708778,
  52864087254/52864092757). Do not modify their exact heads.
- Evidence: npm test 349/349, Chromium focused 9/9 (first-person aimed
  mining and confirmed hand, Adventure perspective cycles, joystick,
  no-WebGL, diagonal/keyboard drive, independent scheduling, real third-person
  tap selection and mine with menu/camera cancellation and reload).
  Extended final JW428 browser case 1/1 additionally spends mined stock
  through selected-face placement and verifies zero inventory after save.
- Remaining: direct tree/rock/object targeting and harvest, wood/forage
  inventory and regrowth, expanded crafting recipes and equipment, construction
  animation, civilization; this is terrain targeting only, not a new resource
  economy. Existing private preview remains unchanged until upstream and
  exact-head certification. Native iPhone behavior unverified. Production HOLD.

## JW429 — combined certification recovery (2026-12-30 EST)
- JW429-01 (high, integrated candidate; certification pending): preserve PR31
  333206d1d8ace9a10deeafb5ca8f47e84a9107a5 and its PR26–30 ancestry,
  current main e02b797654d869ca02b7b424f1964bb335bb592d and PR33
  6cbbd39cf93728821dbaf7da463450a734e16552 as exact source ancestors.
  Merges were clean. Combined initial npm test reproduced one failure:
  PR33's intentional legacy beard depth fix conflicted with JW423's byte
  oracle. Compared the former and current emitted geometry: 36 position
  components, exclusively Z, +0.01; normals, colors and all other positions
  identical. Preserved the other three original hash oracles and updated
  only the corrected mesh digest. PR33's camera distance change retained.
- JW429-02 (medium, implemented and locally verified): rooted vegetation
  reads explicit edits directly after one authoritative elevation query,
  without recalculating procedural terrain for the root and air above;
  exhaustive root/above override equivalence test across legacy/generated,
  flat/chunk, negative seams and world bounds. Continuous pose skips
  collision queries when interpolated fixed position already equals the
  confirmed fixed pose (both branches previously returned the same pose).
  No altered simulation, persistence, budget or collision acceptance contract.
- Local strict compilation and npm test 350/350 pass; git diff --check clean.
  Synthetic Node CPU median over 42,500 unedited-root queries:
  16.96 ms scalar reference versus 13.29 ms new query (15 paired batches;
  scalar reference omits outer validation). Not native GPU, frame or iPhone
  evidence. Local browser binaries unavailable; system Chromium launcher
  fails because its executable is missing. No browser certification claim.
- Hosted status at inspection: PR26, PR27 and PR30 each 8/8; PR28 7/8
  (push 52862846604 WebKit p95 41/44 ms); PR29 6/8 (push 52863704496
  WebKit frame and latency failures; PR 52863708778 WebKit abrupt host
  restart access-control pageerror, despite correct revisions); PR31 7/8
  (PR browser 52865267734 WebKit p95 44/45 ms); PR33 7/8 (push browser
  52868965221 WebKit p95 44/52/50 and Chromium p99 83.40000000000055).
  Preserve 40/83.3 preview and 33.4/50 production thresholds and error checks.
- Main already contains merged PR32 Cloudflare main-push deployment workflow
  (d248e118d57c18fac09b8f4c3a47f24df9ae843b); its browser checks failed.
  This candidate leaves deployment workflow untouched, does not merge or
  activate production; live deployment/protection status not established.
- Next: final combined hosted exact-head push/PR browser and all other gates;
  investigate remaining WebKit pacing and restart error before merge;
  canonical harvestable tree identity/resources, crafting and construction remain
  incomplete. No native iPhone certification or production release. Zero-cost HOLD.

## JW430-A — owner-approved Valley evolution: canonical Surface Nets (2026-12-30 EST)
- JW430-01 (high, implemented engine component; not enabled in gameplay):
  owner selected Valley 3D test(1).html SHA-256
  c8dbb388a0a616a0ae139c533991b36bb3de562a5fda0297b60e4d2c0471dba8
  as the new experiential reference while retaining all prior civilization,
  technology, infrastructure, agriculture, sports, careers and skill ambitions.
  Updated permanent contract and dependency roadmap. No prototype runtime
  or embedded GLB/texture imported; provenance remains unverified.
- Exact base PR34 c490c8850185bb94646076591491fe633fefce69, tree
  658361b82c44b635d667893af533221f7307535f. PR34 at observation
  6/8 hosted successes; browser push 52900328288 and PR 52900345346
  still running. Do not disturb its certification or merge/deploy.
- New dual-grid mesher projects canonical voxel-center signs, with one quad
  per owned sign crossing, stable incident-cell vertices and one-cell halo,
  deterministic face winding/soil colors, bounded typed scratch and final
  admission, x-major rows and packed canonical solid/air face identifiers.
  Surface triangle ray intersection returns exact source identity and point,
  bounded to 8 visual units, not authorized command admission or collision.
- Integrated as an explicit geometry mode of FrontierRegions; existing
  immutable regional tokens, GPU packing, scratch/resource ownership,
  edit-local invalidation and disposal retained. Default voxel mode unchanged;
  reject mismatched voxel worker in surface mode. No active renderer switch,
  no density state, new save version, gameplay rewards or simulated terrain.
- Strict build and npm test 357/357 pass; seven new tests verify flat ground,
  all three seams, generated/legacy, flat/chunk, serialized reload, real
  canonical mining/restoration and stock conservation, adversarial edited
  materials, admission release/rejection, regional cache/packed attribute
  equivalence, remote vs local invalidation, and bounded triangle picking.
- Node synthetic seed17 region 16x25x16, 21 measured runs after five warmups:
  voxel median/p95 0.81/1.34 ms, 1,866 vertices and 67,244 result bytes;
  surface 2.63/2.96 ms, 1,878 vertices and 72,684 result bytes (including
  source-face mapping). This is regional CPU construction, not frame performance;
  surface is currently slower. Local browser executables unavailable; no
  native iPhone or visual certification. Existing preview budgets unchanged.
- JW430-B (open): matching worker protocol, generation-safe ray selection
  across regions, canonical collision/footing and camera compatibility,
  underground cutaways, renderer integration and mobile evidence. Do not
  claim full volumetric density sculpting from this voxel-derived projection.
  Then canonical geography, persistent harvesting, crafting and modular
  construction; preserve every previous progression milestone. Production HOLD,
  zero recurring cost, no merge/deployment.

## JW431 — reference-driven performance and matching surface worker (2026-12-30 EST)
- JW431-01 (high, implemented; hosted certification pending): owner requested
  exceptional engineering capability. Added permanent evidence-driven
  execution cadence to AGENTS.md and reusable tools/benchmark-valley-surface.mjs
  for actual before/after CPU construction evidence, raw timings and digests.
  No budget, production or release gate altered.
- Base exact PR35 32cc9354e0e0bdabe2e38b216a9592a49456d423, tree
  f08413b5f34689e20e94e428bcf635fd3f066ce7. PR34 and PR35 6/8 hosted
  successes at inspection; browser pairs 52900328288/52900345346 and
  52901366613/52901385014 still running. Keep both exact heads unchanged.
- JW431-02 (high): eliminated redundant dual-cell edge enumeration and
  coordinate translations with a fixed 256-case Float64 lookup, rolling
  four-corner plane mask and direct-stride crossing count. Frozen exact
  predecessor digest across all 256 masks at two coordinate offsets
  (negative seams and near world bound) matches positions, normals, colors,
  x rows and canonical source IDs. Three representative benchmark geometry
  digests also exactly match previous implementation.
- Node v24.24.0 synthetic CPU construction, 31 samples/8 warmups per fixture
  (separate before/after runs, not browser frames):
  spawn median 2.369 -> 0.949 ms, p95 3.572 -> 1.133;
  negative seam median 1.596 -> 0.728, p95 1.786 -> 0.969;
  edited volume median 1.669 -> 0.852, p95 1.976 -> 0.981.
  About 49–60% median reduction. Raw timing script reproducible, host
  variability remains; no claim of native iPhone or end-to-end speedup.
- JW431-03 (high): explicit surface worker job/result identity and complete
  typed source-map transfer, separate worst-case scratch/result admission,
  malformed source row/coordinate/normal/alias rejection, immutable halo
  invalidation and synchronous fallback. Voxel worker remains default; no
  changed world or save enum. Actual Node worker executing browser module
  entry transfers byte-equivalent mesh/source map; stale result rejected,
  ownership reaches zero. Surface source mapping still requires authoritative
  command reach and presented generation checks in the active renderer.
- Strict build and npm test 360/360 pass; three added regression tests.
  Existing rendering default unchanged. No native/browser result yet for
  this tree. JW430-B continues with live generation-safe region ray targeting,
  collision/footing, camera and cutaway, then actual iPhone preview.
  Preserve previous chapter, interactive vegetation, modular construction,
  agriculture, tech, civilization, sports, careers and skill milestones.
  Zero cost; production HOLD; no merge/deploy.

## JW432 — presented surface geometry and canonical selection (2026-12-31 EST)
- JW432-01 (high, implemented experimental renderer path; browser pending):
  exact predecessor PR36 bef534b7e7f35c60750bdd282e6c4f5ec0c63e6d,
  tree 861a405c51f0a981c7a80b9c21c344dcc49636bd. Main unchanged
  e02b797654d869ca02b7b424f1964bb335bb592d. Do not disturb existing PR heads.
- Revalidated completed hosted certification: PR34 6/8 (push browser
  52900328288 WebKit JW384 p95 43 ms, PR browser 52900345346 JW384
  47 ms and JW400 45 ms); PR35 7/8 (push 52901366613 JW384 42 ms,
  PR browser 52901385014 success); PR36 7/8 (push 52902303030
  JW400 44 ms, PR browser 52902321396 success). All reported against
  unchanged 40 ms preview p95, no certification override. Prior restart
  failures did not recur in these logs; native and production remain open.
- FrontierRegions now seals surface assembly only after successful consumer
  completion; binds exact immutable terrain dependencies, center, radius,
  selected region keys and cache generation. Ray queries reject stale,
  mismatched, failed, disposed or unassembled states. Bounded slab tests
  skip unrelated region geometry, then nearest actual mesh triangle preserves
  canonical solid and adjacent air identity, rechecked via canonical voxel
  reads. Read-only visual ray limit extended to existing 12-unit camera
  range; no change to command reach, inventory, world or persistence.
- Actual WebGL renderer has an explicit internal terrainGeometry surface
  option, matching worker, packed mesh and exact shader-inverse screen ray.
  Cold vertical GPU reuse disabled in surface mode until matching CPU cache
  ownership is implemented. Successful frame only exposes the matching
  surface lens; resize, context loss and perspective changes retire lens.
  Existing voxel renderer and player-facing game launch remain unchanged.
- Local strict build and npm test 362/362 pass, two added tests for cross-seam
  selection, generation/failed-upload/disposal invalidation and inverse
  projection at multiple yaw/pitch/viewport combinations. New hosted browser
  case checks actual GPU surface selection, edit and view retirement;
  syntax verified locally, not executed (browser binaries unavailable).
- Remaining before player activation: actual browser/visual certification,
  collision/actor footing, camera and underground cutaway parity, correct
  decoration occlusion and edit admission through existing gameplay; address
  WebKit frame-budget failures. No merge/deployment or native iPhone claim.
  Preserve zero recurring cost, production HOLD and all prior progression.

### JW433 | Surface character footing | implemented, certification pending

- Severity: high for natural-terrain visual/canonical agreement; scope is
  draw-only grounding, not a new collision model. Predecessor PR37
  1f4d3809ef52ab58adae8dbaa0ec049cc89f60c7 draws voxel-height feet on
  sloping facets; a controlled adjacent-stone fixture gives a rendered
  height of 1.100000023841858 versus canonical 1.
- Implemented bounded same-cell upward-face projection in experimental GPU
  surface mode, generation-checked by existing region ownership; reject
  airborne/interpolated vertical poses, missing support, mismatched face
  and upper-body obstruction. Preserve both players' canonical coordinates.
- Acceptance evidence: three new kernel/presentation cases including
  actual triangle raise/lower and adverse cases, npm test 365/365,
  browser test added (hosted pending). CPU probe benchmark 500 samples,
  p95 0.037735 ms, owner releases all region bytes. See checkpoint for
  full evidence and comparison digests.
- PR37 actual GPU surface-selection case passed Chromium and WebKit; full
  browser push/PR failed 45–50 ms WebKit p95 versus 40 ms. No budget
  relaxation. PR38 is independent, not integrated. Rendered footing is not
  full collision parity or native iPhone certification; keep JW430-B open.
- Next: certified camera and underground presentation/collision parity,
  actual command admission and frame pacing before default activation;
  roadmap retains vegetation, crafting, construction, civilization,
  agriculture, technology, careers, sports and character progression.

### JW433-R | Certified private preview deployment | deployed (preview only)

- Deployed exact PR30 source 08dbc4eda99fab0012538c63c420d62563d61f3b
  (includes PR26–29), tree f388ad77855fef483bc46ec38386ec0482d17e76,
  eight hosted workflow successes, 327 browser passes on each event.
- Vercel private preview dpl_2FQ4AYPcJjZ4ZB1drrKvKsno5vNM READY,
  protected game page and compiled engine HTTP 200; exact SHA verified.
  See checkpoint for URL and full workflow evidence. No production
  promotion, source merge, Cloudflare deployment or new paid resource.
- PR39 footing passes both browser engines, but complete push browser
  failed WebKit 43/42 ms p95 (40 ms budget); PR38 also 7/8 and separate.
  Latest experimental work is not deployed. Native iPhone gameplay
  still outstanding; preserve all remaining roadmap and release gates.

### JW434 | Visible natural-terrain Adventure trial | source integrated, certification pending

- Owner screenshot at deployed 08dbc4ed confirms older block terrain, not
  a cache problem. Root cause: both game GPU factories omitted the new
  terrainGeometry option. Internal GPU evidence did not mean game exposure.
- Explicit solo Adventure surface trial uses the real input, action gateway,
  rendering, save and inventory. Conservative reference compositor; ordinary
  launches and shared/compatibility remain unchanged. Current renderer
  indicator and actual source build SHA replace ambiguous milestone label.
- 367/367 local tests pass, source-boundary and strict build pass. Exact
  regional camera ray selects and mines canonical earth, rejects stale
  command selection, places material and releases all rendering resources.
  Full actual game browser test with screenshot added for hosted CI.
- Preserve production HOLD, preview budgets, independent PR38 and PR39
  certification. Latest renderer is still a trial; camera/collision/cutaway
  parity, mobile performance, visual geography, expanded vegetation,
  construction and civilization remain open. Do not claim deployed.

### JW440 | Rolling world and visible playable preview | implementation + predecessor certified

- User-authorized JW440–450 contract retained in roadmap. PR40 exact
  ecc9e115 8/8 hosted workflows (335 browser passes each); actual surface
  mine/place/reload verified in both engines. Vercel protected preview
  dpl_4WNUny3bFyWNBZCxrdCzoLnXxYBM READY, live page and JS HTTP 200.
- New versioned canonical geography 2 uses fixed-point smooth rolling
  basin/relief; authored road, sites, old generator, edits and saves retained.
  7985/9409 seed17 columns differ; 4 input directions >40-block fixed-point
  traversal, 225 ticks each, no body overlap and exact save/restore.
  Worker region and scalar/column/root support equivalence proven.
- Explicit rolling preview creates separate new-world save key; no
  silent migration or default/shared launch change. 371/371 local tests
  pass. New real-browser screenshot/movement/reload case pending hosted.
- Do not claim complete natural geography, camera/collision parity,
  native iPhone or rolling-preview certification. Waterways, geology,
  caves, biomes and harvestable plants remain open. PR38 independent audit
  unresolved and auto Cloudflare on main not safe to trigger under HOLD.

### JW441-A — first canonical woodland interaction (2026-12-31 EST)

- Status: source implemented; 374/374 local tests pass; hosted exact-head
  and native iPhone acceptance outstanding. Parent PR41 1adb1e6f; do not
  modify prior candidate or activate production. PR41 six workflows pass,
  two browser workflows pending when checked.
- Acceptance: rolling solo tree identity by seed/cell/slot, nearby explicit
  Chop action, one wood to actor, durable receipt and cleared tree; stable
  render dependency, preserved original legacy forest. All three new
  focused tests pass, nine exact legacy buffer comparisons matched;
  browser test added, not yet run. See ENGINEERING_CHECKPOINT for evidence.
- Limits/open: 2048 harvested trees, no regrowth or craft consumption yet;
  CPU 2D column represents at most one co-located tree. Direct targeting,
  other resource species, visible tools, full construction, settlement
  civilization, technology, agriculture, transport, sports and careers
  remain dependency-ordered. Shared transport not negotiated. No
  production changes or infrastructure expenditure.

### JW441-A certification / JW441-B renewable forests (2026-12-31 EST)

- PR42 head 08c9c5c (tree c8e6e75): all 8 hosted workflows passed,
  including each 339 browser tests; push and synthetic PR merge
  f3d7c77 have identical source trees. Chromium/mobile WebKit real rolling
  traversal and tree chop/reload passed. PR41 alone remains 7/8 (6
  browser failures including p95 60/43ms); combined successor passed.
- Certified protected Vercel preview READY dpl_HaqhsNA3WFQCD2Cedi47ieEddnqM
  target null, exact SHA, authenticated HTML/main.js 200. Existing SSO and
  basic compute retained. Native iPhone not certified. No main merge,
  production activation or new recurring costs. See checkpoint for URL
  and workflow IDs.
- JW441-B successor: v2 timed woodland lifecycle, explicit v1 conversion,
  durable deadlines, no wood loss, bounded idle and maturity scan; same
  authoritative root support, receipt and projections. 377 local tests
  pass; browser regression added, awaiting hosted certification. 30s
  active-simulation regrowth is preview tuning, not final balance.
- Remaining: other plants, scene target selection, equipped tools,
  animation and wood recipes before civilization expansion. Production
  HOLD, shared protocol gate and preview/production budgets unchanged.

### JW442 — stone hatchet and wood economy (2026-12-31 EST)

- Actual owner iPhone feedback: movement and joystick feel good; rolling
  landscape and wood inventory visible. Preserve approved control baseline.
  This is qualitative owner acceptance, not full native-device certification.
- PR43 exact 4f45ac1: six hosted checks successful, PR browser 52984737901
  failed legacy WebKit frame p95 43/41ms (40ms gate); renewable forest
  gameplay passed. Push browser 52984734411 pending at inspection.
- JW442 implementation on isolated successor: canonical one-time hatchet
  craft (wood 1, stone 1), persistent automatic equipment, explicit double
  wood chop, historic hand yield unchanged, actor-isolated balances and
  replay, shared gate unchanged. Visible Adventure third-person held tool,
  no bare mesh differences in 74 exact fixtures; 876 equipped triangles.
  No changes to input/locomotion/camera/scheduling. Local 380/380 tests
  passed, added live browser recipe/chop/save/reload test awaiting CI.
- First-person tool presentation, chopping/construction animation,
  further plant interactions and a broader recipe/settlement loop remain
  open. Cost/yield preview tuning, not final balance. No merged/deployed
  JW442 claim. PR42 remains protected preview; zero-cost and production HOLD.

### JW442-A — survival direction and real harvesting presentation (2026-12-31 EST)

- Owner approved original survival-to-civilization progression, genre
  reference only; roadmap and production contract updated. Preserve
  owner-accepted movement and joystick. PR44 exact 71d1782 six hosted
  checks passed, both browser workflows in progress; PR43 browser failures
  remain open. PR42 remains deployed protected preview.
- Added validated confirmed woodcutting transitions and bounded original
  third-person arm motion (eight phases, 440ms; no gait/collision changes)
  with temporary first-person held hatchet/bare-hand animation. No world
  authority, resource debit, physics or persisted animation change.
  381 local tests passed; focused 4/4 with 96 mesh pose cases, no triangle
  count increase, unchanged planted feet; browser tests added for durable
  confirmed actions in both views, not run locally. Reduced motion and UI
  retirement retained; no full native certification yet.
- Direct targeting/hotbar, modular construction, survival and wildlife
  remain open. 440ms is preview presentation tuning. No new paid service,
  no main merge, no deployment pending combined certification. HOLD.
- Exact predecessor mesh comparison: 148/148 idle/walking equipped and
  unequipped poses unchanged, including positions, normals and colors.

### JW442-B — direct hotbar / PR44 certified protected preview (2026-12-31 EST)

- PR44 71d1782 8/8 hosted, each browser 343 passed, exact synthetic PR
  checkout afd667d has zero file differences from head. Owner-authorized
  exact protected preview READY dpl_GXuSWMKbPnW39NLqXrZq8etRss2V,
  target null, authenticated HTML/main.js 200 and hatchet source verified.
  SSO all, basic build; no main merge, production promotion or new costs.
  See checkpoint for URL/run IDs. Native device certification outstanding.
- PR45 dd012f5 7/8, PR browser 345 passed; push 3 legacy WebKit
  performance failures (JW310, JW384/JW400 p95 51ms vs 40ms); new animation
  browser cases passed in both engines on both events. No budget waiver
  or causal claim. PR45 not deployed.
- JW442-B rolling Valley direct mine/earth/stone hotbar, live counts,
  selected/disabled affordances, keyboard shortcuts 1/2/3 while canvas
  focused, quick wood action uses existing captured tree and canonical
  admission. Legacy modes and world state/simulation/controls unchanged;
  local equipment selection not persisted. 382 tests passed, browser
  syntax verified and new real mine/place/reload and layout checks added,
  hosted execution required. Direct scene tree targeting, expanded
  equipment and construction/survival dependencies open.

### JW442-C — visible stone collection (2026-12-31)

- Owner's iPhone Safari evidence at 10:54: visible grey boulder under reticle did not collect stone; terrain mining credited earth instead. Build mode reported invalid action. Root cause reproduced in source: original deterministic boulder geometry had no canonical identity/command and was absent from surface picking.
- Isolated successor to PR #46 exact head `d0a93351958cf86af7a297dbf73af1f0186758cf`: original cell RNG and triangle geometry preserved; bounded stable rock identities, canonical reach/root validation, idempotent personal stone credit, permanent depletion, snapshot validation, replay and detached presentation. No terrain excavation when collecting a boulder. Inside Rolling Valley surface view, pick actual submitted rock triangles ahead of terrain; both reticle and Adventure tap confirm through existing command journal. Build tool shows explicit switch-to-Mine guidance instead of placing through the rock.
- Deployment scope: solo Rolling Valley only; shared protocol v2 explicitly rejects new command until authorized protocol integration. Finite bounded surface deposits (2048 collected IDs); no regrowth, no pickaxe requirement in this slice. Legacy world generation and controls remain intact. No new dependencies or costs.
- Acceptance: local 385-test suite passed before final near-clip guard; browser regression authored for real reticle-to-collection, inventory, unchanged terrain and reload. Exact-head hosted Chromium/WebKit, real iPhone stone interaction and performance evidence remain required. No merge/production deployment claimed. PR #46 at last check six nonbrowser runs succeeded, two browser runs in progress (52993895057/52993917070). Production HOLD.

### JW442-C1 — combined head browser reconciliation (2026-12-31)

- PR47 exact `5cd420946a548f6a9ef181eeb4a6a1e0d1b88d9b`: six strict TypeScript/kernel/Cloudflare runs passed. Browser push 52995547487 (job 164088610532) and PR 52995565513 (job 164088666574) each 341 passed, 10 failed. Stone reticle/collection/reload test passed in Chromium and mobile WebKit on BOTH events; actual hotbar mine/place/reload, touch-size isolation and equipped hatchet tests likewise passed. Performance checks passed on these exact runs; prior PR46 push had two WebKit p95 failures (49/47ms versus 40). No waiver or change to budgets.
- All ten PR47 failures are JW327 layout audit misclassifying the three descendants of [hidden] legacy hotbar as visible: computed own display is non-none but every bound is exactly zero. Correct audit to exclude semantically hidden ancestors only while retaining all visible size, overlap, hit-testing and screenshot assertions. Explicitly assert legacy hotbar and child visibility and that the audit still observes the actual mode control. Existing rolling hotbar tests enforce 44px bounds and isolation at portrait/landscape sizes. This is a test-oracle correction, not game logic or release gate weakening.
- Full local strict build and 385/385 tests passed against final rock near-clip guard. Browser spec parses. Exact successor full hosted suite pending; no local browser executable available. Combined candidate remains unmerged/undeployed; Native iPhone stone interaction not yet observed. Production HOLD; zero-cost infrastructure.

### JW442-D — direct scene tree targeting and confirmed rock gesture (2026-12-31)

- Isolated successor to PR47 head `c9f5b7c835ee184661a035d8558b63f1a95d038a`, whose six nonbrowser runs succeeded while browser push 52998952298/PR 52998959754 remain in progress. Do not alter that head or authorize production. Existing nearest-tree contextual action remains as accessible fallback.
- Direct first-person reticle and Adventure tap selection now identify the actual visible pine/birch triangle. Use exact original tree builder and Float32 inputs for ray candidates after bounded broad-phase checks; at most 125 lightweight descriptors from 25 cells, no retained duplicate tree meshes. Terrain, rock, near-clip and camera-cut depth bound selection. Original render geometry and RNG unchanged. Canonical validation shared with renewable harvest reducer: exact ID, supported root, reach, capacity, existing receipts and hatchet bonuses; no new command or schema. Build mode explicitly requests Mine rather than editing underlying terrain. Existing harvest animation, wood feedback, regrowth and persistence reused. Forest regrowth invalidates aim even without revision increment. Committed quarry collect now uses existing mine swing in first-person (no animation on rejection).
- Local strict build and 389/389 tests: exact submitted tree vertex run, occlusion/clip, bounded candidates, non-nearest exact selection, depletion/regrowth without revision, stale retarget and committed rock gesture. Browser test authored for real reticle/trunk, exact harvested ID, wood inventory, unchanged terrain, reload. Syntax verified; hosted execution/native certification pending.
- Local Node CPU comparison on seed17, 120 tree/48 rock descriptors, 3600 rays each after warm-up: rock-only p50/p95/p99 0.004747/0.006079/0.009594ms; combined 0.027461/0.076586/0.157137ms. Different hit counts intentional (30/1265). Not full renderer/frame or native evidence.
- Solo Rolling Valley surface mode only; existing shared protocol gate unchanged. No paid dependencies, no production activation. Pending final combined browser gates; retain owner-approved movement, preview budgets, and existing historic failures.

### JW442-E — nearby stone accessibility and truthful geography guidance
- Status: implemented and local strict/kernel verified; hosted browser and
  physical iPhone verification pending. Base PR48 head
  49d673e68ee1cd24b600860716c827667821c8e5, exact base tree
  5cad58b263662342dfe5b6a7bb922b4954ce605e.
- Owner evidence: iPhone screenshots of visible stones returning invalid
  action; C/D direct geometry targeting remains intact. Add a bounded
  nearest reachable stone fallback, same canonical source and command
  authority, captured identity and current revalidation. Incompatible
  build mode never harvests; no added world schema, infrastructure,
  locomotion, save or production changes. Correct rolling world quest text.
- Verification: 390/390 local npm test (including actor isolation, depletion,
  unsupported roots, and legacy scope); browser spec syntax and diff check.
  New actual browser click, durable save/reload and tool-mode regression.
- PR47 C1 push 52998952298 failed JW384/JW400 WebKit p95 47/48ms against
  40ms; p99 64/66ms, 153/150 samples, both 560px adaptive backing. 349
  passed; HUD regressions corrected. Separate JW324 attribution showed
  sustained intervals mostly outside callback. No budget reduction or
  unsupported diagnosis. PR48 push browser 53000594127 green, all six
  nonbrowser runs green, PR browser 53000598762 pending. Preserve original
  PR heads and certification evidence. No production activation.

### JW442-F — field crafting and settlement presentation
Parent PR49 a672d10a48266cca13e855842954d44a9a0bbab2. Browser runs
53003577560 and 53003558033 each passed 356/358 including direct and nearby
stone, tree and hatchet interactions. JW384/JW400 mobile WebKit p95 pairs
41/44 and 52/46 ms exceed 40 ms. Preserve 40/83.3 preview gates. Six other
checks passed. No preview promotion or production activation.
Rolling solo field craft reuses the journal hatchet intent and durable command.
GPU cottage assembles across 20 saved ticks with reduced motion bypass.
Canonical barley and pitch IDs formerly fell through to house geometry.
Show five crop stages, full granary maturity, harvest reset and pitch goals.
Local npm test passed 391/391, including geometry and clock regressions.
Browser recipe regression now exercises both entry points. Syntax checked.
Hosted and native checks pending. Stages are presentation only. Independent
structural placement, further equipment, husbandry and progression remain open.
No infrastructure, world schema, joystick or performance budget changes.

### JW442-G — 3D football feedback
PR50 parent 23fc6722829557e6846fcf7cb48cccbfa9101346. Six nonbrowser
checks passed. Browser 53019261931 and 53019266169 in progress at inspection.
The existing pitch previously displayed no keeper or ball in 3D. Derive
keeper position, shot arc and rebound from canonical clock, flight and
shotScores, with actor-specific last kicks. Reuse two rigid meshes under
the existing figure cap. Reduced motion snaps ball to outcome. No changes
to scores, persistence, input, budget or hosting. Local npm test 392/392
including all 100 keeper start ticks and both motion settings. Hosted,
visual and device verification pending. PR49 WebKit misses remain open.
Production HOLD. Modular placement and expanded equipment remain open.

### JW443-A — guided shelter construction
Base PR51 89f9533be1b4e5f6d8e021552f451bd2f67586a6. PR50 and PR51
six nonbrowser checks each passed. Browser runs 53019261931, 53019266169,
53019777613 and 53019781061 still running at inspection.
Rolling solo journal anchors a temporary 3×3 plan at the player. Nine
foundation cells, fourteen wall cells and nine roof cells use ordinary
terrain, inventory and journal commands. Existing solids count. Explicit
south doorway excavation handles seed 17 spawn. Restore keeps blocks,
not the selected plan. Re-plan at centre for repair. No hinged door,
settlement recognition, new save format, production or budget change.
npm test 394/394 passed including mixed materials, partial restore, repair,
walking through the entrance and floor preservation. New browser path
syntax checked, hosted and native checks pending. Production HOLD.

## Rolling Valley trail map — engineering/valley-trail-map
Stacked on PR #52 at 82508c22. Open Menu → Valley map in Rolling solo.
The generated relief shows nearby rooted trees and surface stone. Track
the nearest of either, the beacon or a selected shelter plan in 3D.
Tracking is session-only. No changes to saves, simulation, joystick or budgets.
Local npm test passed 396 tests including depletion, restoration and yaw.
The 390×844 browser scenario is syntax checked only. Hosted checks pending.
Parent browser push 53020267239 failed, PR 53020271205 passed. Production HOLD.

### JW443-B — stone pickup and camp repairs
Stacked on #53 eeffef6a. Rolling solo previously gated both exact rock
hits and nearby collection on Mine. Allow either pickup with a building
material selected. Preserve range, root, depletion and stale input checks.
The shelter centre is a device bookmark. Journal counts and readiness are
recomputed from canonical blocks, including after mining and restoration.
No settlement credit, food, survival effects or shared construction yet.
397 local tests passed. Mobile browser specs syntax checked, hosted and
iPhone evidence pending. No budget or infrastructure change. Production HOLD.

### JW443-C — removable gate and mobile frame pressure
Stacked on PR #54 e1b87dfd. A supported 3×3 shelter can close its lower
south opening using one earth or stone block. Mine opens it and recovers
that material. Occupancy, protection, reach, placement review and persistence
use existing terrain rules. No hinge animation or settlement benefits yet.
PR #53 WebKit runs 53037214307 and 53037217370 exceeded the preview frame
budget. Detect sustained pressure after the first eight samples and four
over-budget frames within 24. Same tiers, cooldown, input and release gates.
398 local tests passed including blocked passage, restore, material return,
occupied doorway and adaptive quality. Browser scenario syntax checked.
Hosted performance, cooperation and device evidence pending. Production HOLD.

### Valley farm and project navigation
Parent #55 263a8311, six checks passed, both browser runs pending at inspection.
#54 e1b87dfd passed eight workflows including 53039204671 and 53039207861.
Rolling solo map follows the active project interaction site. Track existing
village buildings separately. Forecast uses canonical grain, flour, crop
progress and mill capacity. At overlapping market/mill range a funded mill
can now be built using the existing playfield button. No new save state.
399 local tests passed, including farm to pitch progression and overlap.
New mobile browser test syntax checked. Hosted and device evidence pending.
No changes to joystick, budgets or hosting. Production HOLD.

### JW500 · Rolling Valley visual pass — 2026-12-31
Stacked on #56 at 20670fd. Rolling meadow palette, alpine sky, layered conifers, amber and green birches, flowers and compact controls. Movement and world authority unchanged. Local npm test passed 400 tests including tree picking. Seed 17 spawn scenery measured 13,608 triangles against 24,000 budget. Compared matching camera offscreen GLES terrain and scenery renders. Browser and device verification pending, including touch targets, tree selection and frame pacing (preview p95 ≤40 ms, p99 ≤83.3 ms). No release until combined certification. Production HOLD.

JW500-B · #57 e30f5a3 on 20670fd missed WebKit preview p95 at 43 ms in JW400 and JW384 (53047365997 / 53047369506). Both use ordinary voxel entry. Start adaptive mobile voxel rendering at 560 to avoid early resize pressure, retaining staged recovery and unchanged surface resolution, controls and gates. npm test passed 401. Hosted rerun pending. Production HOLD.

### JW510 · Living Wilderness and phone HUD
Base #57 e2bb1655, protected preview dpl_82ce98zpTc8gpRPfGF9AfEEyuinj. Browser 53049868913 passed, 53049875147 passed on retry. #58 6bc98c5c PR browser 53062018554 warned at 45 and 44 ms p95. Adapted phone layout only, retained strict checks and visible utility test actions. Backup and deployment changes remain separate. Added clock-driven grass tips, meadow variation, directional light and bounded approximate tree and player shadows. Joystick input unchanged. Local npm test 403 passed, browser scripts syntax checked. Hosted browser, frame budgets and iPhone visual review pending. Production HOLD.


### JW511 — live gathering routes and compact objective disclosure
Base PR #59 exact head 2d799324956c1505a7af8b1cf65e9908a3569b9e, base tree c6fb523ead6088968efbf56c719b3518724e2d01. Live main at inspection 2deeb796007c145608fec194115615695febb764; integration lease expired. PR #59 pull-request browser workflow 53068807045 failed 4 tests: both engines reported an ambiguous Plant barley button because the objective text exposed role=button in Classic; mobile WebKit JW384/JW400 p95 45/43 ms exceeded the unchanged 40 ms preview gate. Preserve those failures. Source now scopes the objective disclosure to portrait compact Adventure, gives it a stable accessible name and current objective description, and restores ordinary text across perspective and viewport changes. Real browser regression exercises rotation, keyboard activation and Classic entry. Existing farming test remains unchanged.

Rolling Valley map gathering route now advances to the next nearby supported, unharvested node after collection or canonical root excavation/burial; bounded survey on invalidation only, cached root proof by immutable terrain identity. Stops when exhausted, follows current shelter/project target, preserves camera-relative navigation in Canvas compatibility. No new commands, rewards, persistence schema, joystick physics, renderer assets, performance gate or hosting changes. Real browser regression selects an actual boulder route, collects via existing admitted action and verifies the next canonical target ID. Local reconstructed exact text source verified by Git blob hashes before changes; Node 24 stripTypeScriptTypes transform + staged app, node --test tests/*.test.js 406/406 passed, including durable stone receipt/reload, terrain-root edits, route exhaustion and objective DOM-contract fixture. Browser specs syntax checked. Cached route lookup CPU-only 100,000 calls (1,000 batches of 100): per-call p50 .00002043 ms, p95 .00005638 ms, p99 .000197 ms, max .00114553 ms; not full frame or iPhone evidence. Local npm TypeScript compiler and browser executables unavailable, so strict build, package-boundary and real Chromium/WebKit execution require hosted gates. Preserve all 40/83.3 ms preview and 33.4/50 ms production budgets. Draft successor to JW510 without modifying active PRs; no merge/deployment until exact combined certification. Production HOLD, zero cost.

### JW512 — strict-gate reconciliation and sustained mobile pressure
- Live main `2deeb796007c145608fec194115615695febb764` (PR38) and exact gameplay head PR60 `1bc048ec18eb0b2c47b20d0ec6cfd1fe78b2832f`; verified complete reconstructed PR60 tree `3773800c0082f4e92d9db3313f1af8d5449a1467`. The JW310 lease expired without a competing owner. PR58 `6bc98c5c26437c732e0c0b95fe7e1b1684b7f592` contains main and the portrait layout; reconcile both source lineages, retaining JW510/511's improved layout, real user-visible menu actions and objective disclosure. Restore PR38's backup/export/import, authenticated restore, setup lockout, backup workflow and GitHub reporter without restoring the advisory frame/input gate. The only source overlap with main was two backup wiring lines in game/main.ts. Production workflow becomes explicit manual invocation only, using the existing stronger production frame gate; push/PR browser checks still run at preview tier. No Cloudflare/Vercel deployment performed.
- Certification evidence: PR60 push 53072377978/53072377943/53072378005/53072377952 green; PR 53072399226/53072399224/53072399174 green, browser 53072399215 failed: 370 passed/1 failed/3 skipped, JW384 WebKit held movement p95 44ms vs 40ms. Prior PR59 artifact 18373821279 SHA256 `f020df6d33deef7cbe00ce9d2e44535577ac682161ec1987c5c39a82a6b3eb28` verified: JW384 157 samples p95/p99 45/59ms (24 >40ms), JW400 161 samples 43/63ms (23 >40ms); both already at 560px. Integrated fixed-view diagnostic WebKit normal/HUD-hidden/canvas-hidden p95 35/25/19ms, not isolated GPU/compositor measurement. Separate fog-day shader comparison had exact pixel/pick equivalence in five views in both engines and WebKit attached interval p95 29→26ms, 32 samples per arm (diagnostic, not gameplay certification).
- Correction: retain mandatory original frame p95/p99 40/83.3ms preview; 33.4/50ms production; simulation p95 4ms and directed submission p95 100ms. New hosted-environment test fails exact over-limit and under-sampled reports. Adaptive ordinary mobile voxel renderer uses fog-day shader and admits 480px only after four >40ms frame observations in 24 while already at 560px; staged 180-fast-frame recovery, 16-frame resize cooldown, no new tier for natural terrain or fixed diagnostic path. A 480px backing uses approximately 26.5% fewer pixels than 560 at the same aspect; temporary visual sharpness trade-off only. Logical viewport, terrain, pick coordinates, camera and locomotion unchanged. Browser regression retains all raw samples and frame thresholds; accepted backing-size list includes the opt-in emergency tier and checks actual size. Added exact pixel/pick equivalence arm for combined voxel shader/compositor at normal and adaptive dimensions; hosted execution pending.
- Verification: local complete strict npm test (boundary/type/build and **411/411** Node regressions) passed; pre-evidence source tree `04ddd4aeed70fce08caac045e2e8ff5509bd78ee` (browser-only extra comparison dimensions were syntax checked). Baseline reconciled sources 408/408 before the three new tests. Browser script syntax and diff check passed. Local Chromium wrapper points to missing executable; pinned WebKit executable absent. No local browser or iPhone pass. Combined draft against current main retains exact PR60 and PR58 ancestry; require exact-head hosted workflows including WebKit p95/p99 and synthetic merge tree equivalence before integration. No weakened performance tests, spend, preview promotion or production activation. Production HOLD.

### JW513 — transactional solo import and pre-import recovery (2026-12-31 EST)
- Parent PR61 exact head `d8c7b1a5e378b73e2672c9b81a99ada011eef322`, tree `e1d1fa68daa9c39c7e096ebb6e54e294c3337a79`. Live main `2deeb796007c145608fec194115615695febb764`; GitHub synthetic merge `1dd0d7bca948c2935d11432ef44ae5ad4ee38c5e` verified identical tree. At inspection six non-browser exact-head workflows succeeded; browser runs 53075303897/53075322434 still executing. Latest independent PR62 `cca025338c6774870628e78e4bd5f88de61e86f3` also has six non-browser passes and browser runs 53075636807/53075661089 executing. Verified all PR62 source/test hunks apply cleanly to PR61; append-only register/checkpoint require reconciliation, and PR62's overlay hunk overlaps this isolated successor's menu hook. Preserve both active heads and certify their integration separately.
- Reconciled main solo import previously accepted any physical geography, unconditionally discarded pending/format/journal/sequence, and retained the overwritten world only in the ordinary rotating previous slot. Corrected import admission to require matching geography and an idle, verified journal; normalize candidate, validate current replay/checksum/sequence, perform one compare-and-swap IndexedDB transaction over all five records, advance durable sequence even for identical save, and retain last displaced committed head in independent checksummed recovery record. No automatic restore or family data overwrite. Pre-import export uses verified bytes loaded only in the paused menu and released on close. This is one local recovery point, not independent off-device backup, and replacement is explicit.
- Verification: local strict npm test including boundary/type/build and **417/417** Node tests passed. Six focused adversarial tests cover both wrong-geography directions, durable pending refusal, corruption refusal, staging race, stale writer after identical import, and recovery retention through reopen/later writes and checksum. Browser test extends real import/reload to export prior stock; new real IndexedDB test checks wrong geography and pending journal leave all six records unchanged. Both Chromium/WebKit cases listed and syntax-checked; no local executable, so real browser execution pending. No renderer/budget/hosting changes. Preserve JW354 preview 40/83.3 ms and production 33.4/50 ms, no deployment, production HOLD.


## JW512 — Renewable forage, cottage food and barley-fed goat husbandry (2026-12-31 ET)

Base: PR #60 exact head 1bc048ec18eb0b2c47b20d0ec6cfd1fe78b2832f, tree 3773800c0082f4e92d9db3313f1af8d5449a1467. Live main verified 2deeb796007c145608fec194115615695febb764; prior integration lease expired. Owner-directed Rolling Valley survival expansion (JW441/JW444 dependency), isolated successor, no change to Founding Valley chapter or JW360. PR #60 exact-head pull-request browser run 53072399215 now reports 370 passed and one failure: JW384 mobile WebKit p95 44 ms, threshold 40 ms; prior ambiguous farming and JW400 failure did not recur on that run. Strict TypeScript, kernel regression and Cloudflare local runtime certification passed on the parent pull-request event. Preserve remaining performance gate.

Implemented deterministic independent seed slots for berries, roots and wild goats; root support, reach, actor ownership, bounded stock, exact receipts, renewable active-tick growth (400 ticks), cottage trail and milk ration recipes, up to three goats tamed using personal ration after planting barley, shared herd feed using real settlement barley, autonomous milk after 240 ticks and shared milk balance. Snapshot validation derives food balances, herd/deadline integrity and barley consumption from production counters; legacy saves remain byte-stable, shared protocol v2 rejects new commands pending negotiation. Map pins and live routes, contextual proximity actions, survival journal and durable reward messaging; bounded original plant/goat meshes on GPU and depth-aware Canvas compatibility sprites, owned figure buffers reused by species. No new movement, camera, terrain generator or performance thresholds, no production or external services. Wildlife is currently fixed grazing sites and cottage-side herd visuals; roaming behaviors, built pens, other species, health/hunger, breeding and network admission remain future slices. No claim of physical-device testing or served preview.

Verified each edited predecessor blob and all reconstructed game/packages/server/test files against the exact parent Git tree; final 20 modified/additional source and test blobs individually matched local Git SHA. The full local Node test set matches all upstream Node test files. Restored existing pinned TypeScript 5.8.3 and Playwright 1.56.1 dependencies from local cache. npm test passed strict tsc, package boundaries, static/offline staging and 412/412 regression tests including six new tests for forage, receipts, route, support, ownership, recipe/feed accounting, deadlines, journal replay, restore, invalid states and bounded visible assets. Cached projection + field decision CPU microprobe: 100,000 calls (1,000 batches of 100), per-call p50 0.0001551 ms, p95 0.00147284 ms, p99 0.02046078 ms, max 0.06785042 ms; incidental concurrent runner pressure, not full-frame or hardware evidence. Two new real browser cases discovered in both engines (4 instances); local launches failed before test execution because pinned Chromium and WebKit executables are absent. Hosted exact-head verification required. Browser source syntax checked; no claims of pass or preview. Existing full suite and budgets unchanged. Production HOLD, zero recurring spend.

### JW514 — combined gameplay, strict preview gate and safe import preflight
- Reconciled exact PR63 `3676f4976639fda97dde256110257a00c0c71047` (tree `d4d3d0cfc13ff5411c7684cd212bb82f2d331943`, strict gate lineage PR61) and independent PR62 `cca025338c6774870628e78e4bd5f88de61e86f3` (tree `878ebd4c9984c30da01b4955bc4e90eeccc88af5`). All PR62 source/test blobs match the exact remote hashes except game/main.ts, where the survival journal and PR63 paused-menu backup callback both remain. Both historical evidence appendices retained verbatim. Mandatory browser performance gate, adaptive quality and deployment workflows are byte-identical to PR63. No changes to threshold, sampling, joystick or production HOLD.
- Combined local strict npm test 423/423 passed, pre-evidence source tree `aa668773a5c310efa6e748119a7d1cfd21169b8a`. Additional dedicated combined test imports valid harvested Rolling Valley state, rejects forged food balance without modifying storage, advances canonical regrowth, commits and reloads exactly with prior copy intact; all 7 focused solo-import tests pass. Pre-evidence tree with extra focused test `9e80ba5e7773b091b153dc1c02cac15c5760db08`. Browser regression scripts syntax checked, actual browser certification pending; no physical device evidence.
- Individual #61/#62 six non-browser successes each and four browser runs were in progress at preflight; #63 CI newly started. This combined draft preserves all three heads; do not integrate until exact synthetic merge tree and all required final-head browser/performance/correctness workflows are verified. If any predecessor reports a failure, preserve evidence and resolve it on a new candidate before integration. No deployment or spend. Production HOLD.

### JW516 — portable food and voluntary nourishment (2027-01-01 EST)

- Live main `8d9339c7ea052949c76d92dbf4a0f7d26351b1e0`, exact tree `b0cd83177323bea3328136197e8462933370c998`, reproduced locally from JW514 plus all four changed file blobs. PR64 final head `438af4af549a0b2bfa6bff578d443e545e9ad5e4` has identical tree to merged main. Eight final-head push/PR workflows succeeded: push 53095808679 (types), 53095808640 (kernel), 53095808639 (browser), 53095808688 (Cloudflare local); PR 53095813960, 53095813951, 53095813956, 53095813966 respectively. Both browser artifact archives SHA-256 verified against GitHub (18384038274 `64bb1b822881414f11b0041a9eec4e387fdab1c1b6b877c65ebd160270ce6282`; 18385246263 `0bcaf165e51041c2818fdfe5ed31f77b2a486185533b3b0bb062d97234b9f341`). JW310 GPU WebKit p95/p99 26/32ms (169 samples) and 24/27ms (168); JW150 WebKit 23/51ms (167) and 23/50ms (171). The JW384/JW400 required assertions passed in both browser workflows; individual held raw traces not found in these archives, so no numerical held-specific claim. This is CI, not native phone or production certification. Main push 53138081302/53138081266/53138081286 succeeded; owner-rule deploy-on-merge workflow 53138081372 still running preview browser gate at inspection. Preserve its existing owner-approved trigger, all mandatory 40/83.3ms preview and 33.4/50ms production classifications, and outstanding production/native gates. No competing active lease/PR.
- Existing Rolling Valley food could only be cooked and spent taming goats; add actual portable personal berry and ration consumption through visible paused inventory buttons. Explicit first meal upgrades only that world's survival ledger from v1 to v2; v1/no-survival snapshots and historical command replay retain exact data shape. Meals subtract from canonical available stock and cannot also be cooked/spent on taming; receipt retry/stale admission, ownership, snapshot shape, counts, dates, action totals and material conservation enforced. Berry lasts 300 active ticks (15s), ration 1200 (60s). Prevent wasteful consumption until remaining duration at most one quarter of requested serving; replace, never stack. No wall-time decay, movement/health penalties, compulsory hunger, death, or other stat effect. This is a voluntary nourishment state and food-use foundation, not completed health/stamina/difficulty progression. UI shows positive committed feedback and remaining duration, only rolling solo; shared protocol v2 explicitly refuses command. Projection deeply detaches and freezes new bounded nutrition records; no new tick work, per-frame timer, renderer or deployment change.
- Exact local strict npm test **428/428**, including four new tests for personal food, receipt/replay, expiry, old v1 shape, ration-vs-goat conservation, forged balance/deadline, unsupported shared/legacy, v2 durable commit/import and verified previous export. Pre-evidence source tree `0c7d40e6797e0db3eb5c79dfe7a3df0754705d22`. Browser case tests real menu click, consumption, durable storage and reload in both engines; syntax and discovery pass, pinned local executables unavailable. CPU-only stock microprobe (1000 batches x 100 calls per arm, same v1 fixture) matched output SHA256 `09f7fb4268fcde08c8c15069048fe7cb136e43d33014272b898a929e06edfde9`; baseline v1 p50/p95/p99 0.00004468/0.00036746/0.00178423ms, candidate v1 0.00004897/0.00049822/0.00365852ms, candidate v2 0.00004914/0.00026378/0.00245507ms. Batch averages and incidental host scheduling only, not frame or native evidence. All tests and gates retained. Next: certify exact head push/PR, check final synthetic merge tree and main deploy outcome, then continue functional construction and adjustable health/rest systems. No manual deployment or production certification claimed.

### JW517 — reachable shelter courses and safe roof completion (2027-01-01 EST)

- Revalidated live main `8d9339c7ea052949c76d92dbf4a0f7d26351b1e0`, exact reconstructed tree `b0cd83177323bea3328136197e8462933370c998`. Main #64 automatic Cloudflare run 53138081372 completed browser, deploy and live-address check successfully. PR65 nourishment at `9944521a97a24abb17a37393b51b998b5bc0d46f` is independent: push/PR type, kernel and Cloudflare-local checks green, browser runs 53140283519/53140287757 still running at inspection. Active PR65 head is untouched, prior integration lease expired. Only actual source overlap on later integration is the append-only register/checkpoint; combine both histories and recertify final head against current main.
- Reproduced live-main shelter selector after constructing the seed-1 foundations via canonical commands: at grounded south position (0,1,3), old selector returned `Wall · 9/32 · Out of reach`, although lower wall parts (-1,2,1) and (1,2,1) both passed canonical preflight. The same defect affects incomplete foundations from outside. Now scan a single unfinished horizontal course in stable plan order for an admissible reachable part; reserve the centre roof span for last, require an intact supported foundation, lower-wall support and a directly supported adjacent roof for spanning the room/doorway. Never skip an incomplete course, spend on blocked/occupied terrain or create a second authority. Current course is explicit in the button; accurate total progress remains in the camp report. Existing command revalidation and pointer target identity, journal, save shape, terrain material costs and input/renderer/gates unchanged. Does not add doors as new voxel material, structural physics, or networked construction; scope remains current Rolling solo camp guide.
- Final strict `npm test` **426/426** (live-main 424+2), including support loss/repair, occupied candidate, side-wall construction, no course skipping, exact material use, real Runtime save/restore, complete roof and existing gate tests. New real browser test checks two south wall clicks, one block each, disabled remaining inaccessible course and both restored terrain cells after reload. Syntax/discovery six shelter cases (three each Chromium/WebKit), pinned local browser executables absent; no hosted browser or physical iPhone claim for this head. Pre-evidence source tree `2bc255019c354cb59525738124faf0af74b7665d`.
- CPU-only paired selector microprobe (200 batches x 100 calls/arm per same fixture, alternating arms, concurrent local suite pressure): centre baseline p50/p95/p99 0.07260/0.21789/0.32509ms, candidate 0.08367/0.23227/0.43553ms; south baseline 0.10402/0.19363/0.26660ms, candidate 0.08467/0.17499/0.26714ms. Centre action coordinate identical; south intentionally fixes unavailable action. Bounded scan <=32 parts, no added timer or renderer pass. Small centre CPU increase measured; not full-frame/native evidence. Hosted preview 40/83.3ms and production 33.4/50ms gates remain mandatory. No merge, new deployment or recurring spend by this branch. Production HOLD.

### JW518 — combined certified-candidate integration preflight (2027-01-01 EST)
- Exact current main `8d9339c7ea052949c76d92dbf4a0f7d26351b1e0`, tree `b0cd83177323bea3328136197e8462933370c998`. Independently reconstructed #65 `9944521a97a24abb17a37393b51b998b5bc0d46f` tree `6bf59d47940389e41ac8e27cb8797d98542f5b87` and #66 `be2fac162c204db54c6e0674cef1d2301060a6ef` tree `4eb0322d666bda9691a67515437ba013181dd69e`. All 17 changed source/test blobs apply without conflict and match their exact parent blobs; both historical evidence appendices retained. Combined pre-evidence tree `45d0add1e1fe5cedfc16816e2b0d3fffe75f7de4`. Local strict npm test 430/430; browser source syntax checked. No actual local browser binaries, no device claim.
- #65 original push browser attempt 53140283519: 382 passed, three skipped, one failed; PR browser 53140287757 passed, all six other checks passed. Artifact 18402127734 digest `bd75f463563697678891abd4ed6706f9c4d9c6bfac5ec6c8e28169b885de7157` verified. Failure trace records Classic (not Rolling survival) first mining action committed at revision 1, inventory Earth 1, correct climb label, then a WebKit `pageClosed` event during second click. No root-cause proof of browser process or application fault; existing mining assertions unchanged. Same-head full failed browser job rerun requested; previous result retained in this register. #66 six non-browser checks passed, browser runs pending when inspected. No performance gates waived. Preserve exact parent heads; combined candidate requires all final workflows and identical synthetic merge tree before authorized main merge and automatic protected preview. Production HOLD.

### JW519 — active crop harvesting and in-world husbandry (2027-01-01 EST)
- Live main revalidated `8d9339c7ea052949c76d92dbf4a0f7d26351b1e0`; isolated dependent base is combined PR67 `cb3eaba944d71fdc960a5b7d5e499651e850e826`, exact reconstructed tree `88795d386472e0a4eebc8c2b485675df08144501`. #65 exact push browser failure was a WebKit page closure during unrelated Classic mining (verified trace) not a frame assertion; full same-head rerun still active at inspection. #65 PR browser and six non-browser checks green; #66 push browser plus six non-browser green, PR browser active; #67 six non-browser green, both browser runs active. Keep their heads unchanged. Further exact-head artifact SHA-256 verified: #65 PR 18403075728 `2c9f8e56b42c22a5d46123e05fd9f3c7cec15c81b6d1a4292ffdf1e63ae631e0`; #66 push 18403141932 `25a6a1f88f60924b0eaa878e6ce1fa02da2bbf15992dbbab48cbcc3d820c228d`. WebKit JW310 p95/p99 29/37ms (170) and 25/30ms (172), JW150 21/51ms (169) and 23/52ms (168). Both preview passes; diagnostic production p99 misses remain. The failed #65 push also passed those frame gates (26/31ms n172 and 22/47ms n172), not a full browser pass. Do not claim native or production equivalence.
- Previously Rowan was the sole barley harvester and feeding required the paused kitchen. Add explicit crop-identified `harvest-barley` at the authored field from 120/160 active crop ticks (6 of 8 seconds), reusing canonical grow for the remaining 40 crop-progress ticks without advancing world time. Output exactly one crop into the existing shared granary or mill allocation; no competing crop balance, no snapshot version or passive growth change. Crop identity and receipt fingerprint fence auto-harvest races, stale presses, replay and duplicate commands. Full storage, missing field, premature/distant/legacy and unnegotiated shared actions reject. Field HUD offers harvest, then nearby cottage feeding with real stored barley; tracked reachable wilderness resource keeps priority. Existing goat milk delay and consumption are unchanged. Journal shows barley balance and field guidance; committed feedback reports barley or flour. Existing scope Rolling solo only; does not add animal species, breeding, pens, or hunger penalties.
- Final strict npm test **433/433**, three new regressions for real crop-to-herd chain, auto/early/stale/legacy/full-storage and mill allocation, duplicate receipt, replay, frozen projection caching and save/restore. Browser case exercises actual field and feed clicks without opening journal, requires a harvest receipt, confirms conserved barley/feed, reload and pending milk. Syntax/discovery eight survival cases, four each project; local pinned browser binaries absent, actual browser execution awaits hosted certification. Pre-evidence source tree `365c3af852abfb9e4fe2a789d95ed64cc778a48a`. No renderer/joystick, simulation loop, release budgets or deployment change.
- Cached field-selector paired CPU microprobe (500 batches of 100 calls per arm, alternating, same static worlds, concurrent suite pressure): idle p50/p95/p99 ms old 0.000055/0.000199/0.002489, new 0.000118/0.000406/0.012658; ripe old 0.000079/0.000492/0.023138, new 0.000109/0.001466/0.035458; kitchen old 0.000202/0.004929/0.020750, new 0.000294/0.005490/0.024255. Baseline gave no action in all three; result still none idle, crop/feed offered only near authority. Cache invalidates on ripe threshold, crop/stock identity or movement, not each crop tick. Small cached-selector CPU increase measured, not frame or native evidence. Require final exact-head browser certification after #67 integrates; production HOLD; no recurring cost.

### JW520 — mandatory-gate reconciliation and bounded presentation work (2027-01-01 EST)
- #65 exact `9944521a97a24abb17a37393b51b998b5bc0d46f` passed all eight workflows after a full same-head push-browser retry (53140283525/53140283567/53140283627/53140283519, PR 53140287661/53140287681/53140287697/53140287757). Certified head and synthetic merge 7e8bc9ae27ecb2cea3cc4c0986ddc658eca27a07 had zero changed files; owner-authorized merge to main `b5a1b3d59248da5a2dfde95e2488bf2faf4d293d` has identical tree 6bf59d47940389e41ac8e27cb8797d98542f5b87. Main push type 53145513780, kernel 53145513790, Cloudflare-local 53145513817 succeeded; automatic deployment workflow 53145513823 browser gate still running at inspection. Do not claim it served until browser/deployment/live-address jobs pass.
- #66 PR browser 53141564888 failed despite successful push. SHA-256 verified artifact 18402039919 c7bb7ceebb999e0a4112d99da18b778d926a9d0c15b920e1b91114ebdf09deac: JW310 WebKit p95/p99 43/59ms (137), JW384 50/73 (140), JW400 49/67 (143), JW346 Canvas directed submission p95 101ms (120). #67 push browser 53143444802 passed but PR 53143447869 failed: artifact 18404706078 c97a3410e7f6419cfc672c710075106e1bdc5be55260b2866a4631f7eef2c1e8, JW384 p95 46ms, JW400 43ms, JW150 report preview p95/p99 34/88ms (154); trace also records initial insufficient samples. #68 PR browser 53144140257 passed but push 53144136201 failed: verified artifact 18404661088 04462b5399e0ffeab50f3003dc1e0498cfe8cc91badb6ea7e0636495db42b3a7; JW310 preview p95/p99 41/57ms (145), JW384 p95 45ms, JW400 44ms. JW150 34/80ms (152) passed this push. No farming or shelter interaction failure in those failed-test traces. No gate or sample waiver; prior heads remain unchanged and must not be merged merely on one passing run. Elevated aggregate runner load correlated with misses but does not establish cause.
- Isolated exact #67 source correction tree d28755d61ea7ce114c786cd69525489547ccae76: canonical nearest-tree search reuses generated root and exact actor origin per candidate; bounded projection-only one-entry tree and rock memoization depends on precise fractional origin, seed/generator, terrain identity, actor and corresponding immutable depletion map. Commands still freshly validate reach and stock. Remove woodland/quarry ledgers from general structuredClone after frozen detachment (previously duplicated then discarded every simulation presentation); no authority alias or persistence change. Avoid identical locomotion dataset writes. Enable previously exact-pixel/pick-tested fog-day optimized shader on fixed voxel GPU launch too; natural-surface path and direct reference diagnostic renderer unchanged. Runner pressure reporter now captures JW310, JW384, JW400 and JW346 test boundaries with no added in-frame polling. Existing production and preview parameters unmodified. Independent correction strict npm test 433/433, focused resources/rendering 11/11. No actual local browser binary or native certification.
- CPU-only paired late-world probe, five alternating 180-snapshot/query batches, 1500 synthetic tree and 1500 quarry entries: baseline snapshot ms [3299.570,3359.357,3290.774,4883.500,3592.095], corrected [101.109,30.135,43.210,29.821,67.319], identical output SHA256 0babbae2d11fb1d9d6b9b72db357603e9ac62048a09815817c48c1cc1be9bca5. Baseline nearest lookup [1948.103,703.172,593.328,622.141,603.374], corrected [787.211,205.657,227.673,400.688,253.519], identical output SHA256 71a585d3ad5f427cbe0993b3a9d5d441c62ef97de27481938a7e180ea080e572. Reproducible via tools/benchmark-nearby-resources.mjs against predecessor compiled build. Synthetic CPU measurements under concurrent local test pressure; no assertion of early-game ordinary mobile held-frame improvement, physical GPU/compositor attribution or production/native performance.
- Reconstructed exact #68 `c1d34340ae8341ef309b4887f54a8243e840e50d` tree 86e7e0c25e6e841fdcdb24ad49b21b6917a99073, then applied all eight JW520 source/test/probe changes cleanly in isolated worktree. Combined pre-evidence tree 40d59235e96fb01eaa4ae5f632a2c193786c559b. This retains the complete nourishment, reachable shelter, active crop and goat-husbandry implementation, avoiding separate conflicting certification branches. Require all eight new exact-head checks and current synthetic merge tree equivalence; no merge or deployment merely for passing local tests. Production HOLD; no new costs, native device or production claims.
- Combined final strict `npm test`: 436/436 pass, 0 fail/skip (Node 24.24.0, 88.77s test duration); all three JW519 crop/feeding and three JW520 equivalence/invalidation/copy regressions pass. Exact source plus evidence published as a new draft candidate, pending hosted gates.

## JW521 — Rolling Valley launch and deployment regression
- Live Cloudflare desktop journal b5a1b3d5 (five commits behind ace20510) opens legacy view. Owner screenshots show setup and voxel controls without the Rolling hotbar. Main deploy 53152415327 skipped after JW384/400 WebKit p95 46/44 ms. No proof of client cache corruption. JW500 e2bb1655 is a historical reference, not verified owner acceptance.
- Package solo root as Adventure, surface, generator 2 before offline shell hashing. Explicit query and shared authority unchanged. Revalidate assets. Respond to four voxel budget misses earlier without changing limits, resolution floor or natural terrain.
- Local npm test 438 passed, focused 10 passed. Staged entry marker and distinct shell verified. Require WebKit package/live reference comparison, joystick displacement and live bytes. Reference is the same revision's explicit Rolling launch, not an approved historical golden. Native and live certification outstanding.


## JW522 — canonical goat nursery (2027-01-01 EST)
- Reconciled remote main `ace20510afd061e8e3090c28ae37c318f3794fdf`, tree d5f3cbad59ddd1379e8a6621c3e40c12fd339fc4, #71 consolidated prior survival/farm/shelter and performance work. Read AGENTS.md, master contract, roadmap, checkpoint, register, expired lease; kept independent #70 and #72 untouched; no inclusion of advisory performance change #69. Earlier #71 main deploy run 53152415327 failed mandatory WebKit p95 (46/44ms); not a successful deployment. Owner's latest regression is setup/legacy view instead of Rolling Valley. No new Cloudflare deployment authorized; existing Vercel Hobby private preview only.
- JW522 source-only tree `4f588bf9ea00ef05496c6456a4ea6b76cf04a427` based on exact current main; 16 modified source/test blobs individually matched against local hashes and all 332 reconstructed source/test/config paths checked against main. New `breed-goats` action at cottage after field and two resting tamed goats consumes exactly two shared barley; reserves third and final herd slot and blocks parental feeding during gestation. At 400 active ticks creates unique kid-1; at 300 further ticks matures, then existing feed consumes one barley and yields milk at its usual deadline. One bounded nursery, no new actor loops or movement/camera changes. Version 3 optional ledger stores parents, owner, stage and deadlines; preserves version 1/2 and existing receipted actions, avoids charging a taming ration for a farm-born kid. Snapshot validates canonical parents, ownership, stage/deadline, kid feed restrictions, total grain/food balance. Solo generator-2 only; shared protocol still explicitly rejects these unnegotiated actions. Existing GPU mesh cache and Canvas sprite project kid at 62% adult geometry, then adult; frozen ledger detaches only on transition. Journal shows action, active-play countdown and status; no artificial timer or local-only economy.
- Strict `npm test` Node 24.24.0: 439/439, 0 fail/skip, test duration 41684ms; three new deterministic nursery tests cover exact reservation and birth, cost/receipt/replay/restore, old nutrition, immature milk denial, maturity and milk, corrupt state and unsupported protocol, GPU mesh scale and projection. Browser syntax/discovery succeeded for new cottage journal and reload case in Chromium and mobile WebKit; actual targeted browser launch failed before application execution because both pinned engine executables were absent. Hosted browser acceptance still required, not waived. No native phone claim.
- CPU-only equivalence microprobe on four identical legacy fixtures (base, v1 active herd/regrowth, milk deadline, v2 regrowth and nourishment): five alternating batches of 10,000 growSurvival/foodStock/nourishment queries per build after 1,000 warm-up; baseline ms [59.549,47.047,54.579,8.194,8.365]; candidate [32.043,27.419,15.597,10.778,10.190]. Identical per-batch serialized-output SHA256 e4c863205ee75da96fddeb3dd4ca8edf66b36d86a32c0fcf77c0b78b3a97715c. Synthetic CPU probe, retains output array only for hashing; high warmup variance, no speedup or mobile frame certification claim. Existing per-tick herd remains bounded at three; no new unbounded scan, cache, resource or queue. Reviewed diff and compared all changed base blobs.
- Separate launch recovery #72 exact head fef2471310d4f9c8b0b030adc9f4dae374fd70c3, tree 583bf82fbf831364e89ddf655e37128a8b971580; PR synthetic merge cf5be34359abfb0aa65d03d3ece4e2305a25b8bf identical tree, parent main ace20510afd061e8e3090c28ae37c318f3794fdf. All eight workflows passed: push TS/kernel/cloud-local/browser 53156954857/53156954728/53156954762/53156954723; PR TS/kernel/cloud-local/browser 53156959068/53156959075/53156959293/53156959080. Both browser jobs ran Playwright and packaged Rolling Valley mobile WebKit certification. No performance gate weakened. Neither #72 head nor other candidate modified. Main merge would activate Cloudflare deployment workflow, contrary to current Vercel-only owner directive, so kept separate; no production.
- Deployed only the certified #72 Git SHA to existing Vercel Hobby project jozef-reborn-private-preview, project prj_BzrDKH29CYug0ASlN8e2roQh2C5N, deployment dpl_5Jfu8tq35z5JDH8Y79J7NFyavaZt, READY target null (preview). Build command JOZEF_ROLLING_ROOT=1 npm run build, static .typed-build. Verified protected URL https://jozef-reborn-private-preview-frfu05vos-harbourview.vercel.app/ returned HTTP 200 root with meta rolling-root=1 and visible stamp Living Valley · fef24713; /gpu-certification-build.json exact declaredCommit fef2471310d4f9c8b0b030adc9f4dae374fd70c3 and source vercel-git. Independent local rebuild of exact PR72 source with same environment flags matches served /game/main.js SHA256 2ec6c9078bd8976ee83a8a07b397c20951ad5644beea12fd26d43b8799a5875f and /sw.js 1e2befb3912fd87eebfd41320f06d7d030bf5a2c63ce50361bcf7b3c3d2b27a6 byte-for-byte; served shell matches entire local HTML followed only by Vercel-injected opt-in toolbar script. Protected fetch verified live assets, NOT actual deployed interactive gameplay; hosted packaged WebKit execution is separate evidence. Rechecked project SSO protection enabled for all deployments, live=false, target null; no new project/spend, production promotion, protection change or share-token disclosure. This preview does not include JW522 nursery.
- Next: publish independent JW522 candidate, obtain all eight workflows at the final exact head (including both engines), reconcile branch/tree before any merge and only use authorized Vercel preview. No production activation, no gate changes, native two-phone test deferred.


## JW523 — reproduce and correct the owner-reported wrong playable build (2027-01-01 EST)
- Re-read live main ace20510afd061e8e3090c28ae37c318f3794fdf, tree d5f3cbad59ddd1379e8a6621c3e40c12fd339fc4, active #68–#73, AGENTS/master contract/roadmap/checkpoint/register and expired integration lease. Owner supplied two direct iPhone screenshots of dpl_5Jfu8tq35z5JDH8Y79J7NFyavaZt showing Founding Valley (Earth/Stone, classic perspective buttons and block terrain), not the expected Rolling Valley. No assertion that the screenshot contained an exact query; its displayed address is truncated. The incorrect appearance is accepted as a regression, not dismissed as cached assets.
- Live reproduction on the protected exact fef24713 Vercel deployment using existing temporary Vercel access link (reused; protection unchanged; credential not stored in source): navigating `/?utm_source=chatgpt.com` selected legacy entry, inventory Earth 0 · Stone 0, hidden equipment hotbar, terrain label Natural terrain trial · not currently presented despite identical stamp. Navigating `/?play=valley&terrain=surface&geography=rolling` selected Rolling entry with Wood 0, visible equipment hotbar, Rolling Valley trial label and direct world play. Cloud browser lacked WebGL, fell back to Canvas; this is real deployed-route interaction and shape evidence, NOT a native or live GPU visual pass. No player data altered, original separate world identities preserved. Interim owner route: https://jozef-reborn-private-preview-frfu05vos-harbourview.vercel.app/?play=valley&terrain=surface&geography=rolling. Do not confuse with JW523 combined deployment.
- Root cause confirmed in exact source launchQuery: any nonempty search, even a transport/tracking key, disables packaged Rolling defaults, and /index.html is excluded. Correct both entry paths; explicit game selectors play/terrain/geography/frontier/locomotion/schedule and all non-solo routes remain byte-for-byte unaffected. Preserve unrelated query values (offline, profile, authentication and tracking), derive play/terrain/geography only for packaged solo default. Set actual admitted generator label/title and main data-world-profile only after validated session open. Do not migrate/relabel legacy save, change graphics preference, camera, joystick, natural terrain or GPU/Canvas fallback. New root tests exercise exact reproduced route, /index.html, dummy Vercel-share, offline/profile, explicit compatible and shared/setup routes.
- Prior #72 push WebKit certificate artifact 18408454406 verified SHA256 229e00d038c254988211874ead7c76905ab50a27589b821e2a6cfe82b8c8d6a7, exact head fef2471310d4f9c8b0b030adc9f4dae374fd70c3. Inspect packaged.png and packaged-reference.png: both entirely black in central world area, but HUD touched old crop, producing 88 distinct byte values (old requirement >40). Packaged-moved.png shows the intended smooth-surface scene, trees, tall grass, original rounded characters and hotbar; central 48×64 crop has 1710 distinct RGB values, illuminated fraction 1; both opening crops have one black RGB and illuminated fraction 0 (Pillow offline analysis of exact PNG artifacts). Previous checks only compared two equally black opening frames, so workflow success did not certify opening visuals or owner visual acceptance. Do not use prior #72 evidence as standalone visual approval.
- Correct packaged/live certification: in addition to existing WebGL2 / surface / third-person / hotbar / joystick / movement / max 12 mean RGB difference, verify actual persisted generator 2 and actual session identity. Test actual bare root, packaged /index.html with ancillary query, and tracking-appended route, compare to explicit Rolling reference. Capture/retain first screenshot; wait boundedly for a visibly composited nonblank daylight scene before any movement; sample only central unobstructed region, reject black/HUD-only/flat clears using RGB colour diversity and illuminated-area predicate. Preserve all opening artifacts and actual movement screenshot. Synthetic test specifically reproduces old false-pass conditions. No runtime frame gate, performance fixture, sample or threshold weakened. This gate does not falsely certify native iPhone or exact owner-art fidelity; inspect new artifacts and exact live rendered route after deployment before reporting success.
- #72 exact fef2471310d4f9c8b0b030adc9f4dae374fd70c3, synthetic merge cf5be34359abfb0aa65d03d3ece4e2305a25b8bf had zero changed files; push 53156954857/53156954728/53156954762/53156954723 and PR 53156959068/53156959075/53156959293/53156959080 all successful (prior visual false positive corrected above). #73 exact 71eef0d3b3f93f89454835b40bedccfc5cc96f68, synthetic 558edbfd807290dd5af330a9b2ff7562a2bce634 zero changed files; push browser/type/cloud-local/kernel 53175916955/53175916962/53175916901/53175916903 and PR browser/kernel/cloud-local/type 53175919920/53175919923/53175920031/53175919967 all successful. Preserve exact source work from both parents; #73 nursery is now independently hosted-certified, not served by #72.
- Combined source tree `3e814ebec5ffd4f50e3912425310a5709d35c2b4` constructed with exact #72 base, all fourteen nonoverlapping #73 source/test blobs verified byte-for-byte, game/main.ts clean three-way merge plus session identity correction, all #72 launch and quality/certification blobs checked, both append-only parent register/checkpoint sections retained. Six new/changed blobs independently Git-hash verified. Strict layered npm test 443/443, 0 fail/skip, 45.836s tests (Node 24.24.0); focused root/visual 3/3; browser discovery of actual Rolling and survival specs in both pinned engines (12 tests). Local browser executables unavailable, cloud browser Canvas fallback only; new source browser run requires hosted gating, not waived. Syntax of packaged visual certificate checked.
- Paired launch-only microprobe, five alternating batches of 10,000 calls; baseline ms [2.799,4.212,4.342,3.240,.433], new [54.968,43.213,14.803,22.598,31.767]; explicit compatibility and plain root output digest identical 156193f970c4a4a29b57493ad2cf848e889d2fe39653f68753ab487601f9a055, four ancillary/index routes switch false to true as intended. Full mixed fixture baseline SHA256 ccd205b54117f19312855a6e1c4707cba7bcab3a9b7b53ceff4ef25d12bf80fa; correction 1765788328af273aeaabd5df8feeba5bf37f796db3f16a420eee4b8da698d80c. One launch-time URL parse only, no frame loop or graphics allocation; measurements are CPU-only and not native/mobile frames.
- Next: publish final combined exact-head, all eight workflows plus genuine opening visual artifacts. Reconcile expected live main/tree and protected Vercel-only deployment (no automatic Cloudflare side effect); preserve 40/83.3ms preview and 33.4/50ms production limits; user requires correct visually verified Rolling Valley, not just matching stamp or a link. No production, spend, physical device claim or protection relaxation.


## JW524 — renewable fungi and agricultural kitchen economy; release boundary correction
- Parent is #74 exact 885393b1440486fcbfd02bd9fc54e4e4a6143973, live main ace20510afd061e8e3090c28ae37c318f3794fdf confirmed immediately before publishing. Native device tests deferred. No overlapping active lease or edits to #74. Combined source tree `9bf1e3aaead61c94be21ec2808b25154056573c0`; 16 new/changed blobs Git-hash checked. Prior #74 browser results pending at snapshot; no deployment or production authorization inferred from local tests.
- Added a fourth independent sparse survival slot (Mushrooms) without changing existing random draws, root support, map radius, projection cap of four figures, locomotion, terrain or simulation cadence. Original bounded mushroom geometry and Canvas cap/stem shape; contextual harvest, map route retargeting, stock and committed feedback. One mushroom regrows after 400 canonical active ticks; personal balance is separate from existing foodStock shape. V4 pantry is opt-in on first harvest; v1/v2/v3 remain byte-stable. Validation checks both actor rows, exact shape, capacities, safe counters, regrowth species/deadlines, action counts, nutrition, and conservation of shared barley. One mushroom + 1 actual shared barley produces one ration only at cottage with field/feast; existing ration nourishment and taming consume it once. Nursery continues both upgrade orders, offspring identity, active growth and milk constraints. Solo Rolling Valley only; existing shared-protocol admission is unchanged. No survival penalties or new dependencies.
- Tests strict npm test 446/446, 0 failed/skipped, Node 24.24.0 (52.874s test phase); focused survival 18/18, 2.523s: deterministic regeneration, actor isolation, reach rejection, journal replay/restore, map and projection, original mesh bound, forged pantry/grain rejection, exact spending, food use, both breeding upgrade orders and freeze. Four added browser cases across Chromium and mobile WebKit, 14 total discovered in survival spec; hosted execution awaits required checks. CPU-only deterministic probe 5,476 seed/cell combinations, 2,740 new species nodes, all prior nodes exactly equal, SHA256 6b95a585941cde65a6a9f1562ccde115ca9c5eca270d7064c31c27dd5788207c. Five alternating 21,904-cell batch times old [77.39,41.21,30.47,31.01,30.74] ms, new [90.25,63.69,49.49,36.61,35.65] ms; additional enumeration cost is real, no claim of browser frame performance. Existing projection and map bounds retained. Hosted preview performance gates unchanged.
- Current owner standing explicit Vercel-only, no production or spend supersedes older automatic Cloudflare-on-merge rule. Preserve main push calling Browser gameplay and every original check/threshold. Deploy job now only runs on manual workflow dispatch on main with explicit legacy_cloudflare=true (default false, separate owner authorization required); no automatic Cloudflare publish. Legacy recovery steps and local cloud runtime certification remain intact. No provider settings or secrets changed. JW360 and art work remain independent.
- Exact head push and PR workflows plus packaged opening visual proof, parent integration and expected main/synthetic tree equivalence, private Vercel deployment build stamp/protection verification remain required. No automatic production, no native phone certification.


## JW525 — exact zero-cut opaque depth path and culling work recovery
- Main ace20510afd061e8e3090c28ae37c318f3794fdf; active #75 parent 074cf8162a55bc7cea285e7b3b8c14e66086e6a7, synthetic c73fc0c240e416f08097bc5fef5291ea2e1c4014 remains mergeable. Active #74, #73, #72 ancestors preserved, #68 superseded, #69 weak-gate alternative not selected, #70 independent art untouched. Lease expired. Source-only tree `4f0aa7dad6d8a557ab00f82b62a82eb8b12a437a`, six files; all existing predecessor blobs and all successor blobs checked via local Git hashes and remote identity. No change to #75 in-flight head.
- #74 push browser 53190672038 exact 885393b1440486fcbfd02bd9fc54e4e4a6143973: 387 passed, 2 failed, 3 skipped (see raw log for count). Verified retrieved browser-evidence artifact 18423760018 digest sha256:569e7d7d14554fbcea627ea6b056fe909f71a898c2b6e2fa56270bf727c3e7bf; trace attached JW384 161 intervals p50/p95/p99/max 37/42/56/93ms; JW400 159 intervals 37/45/70/89ms, both 480px. No visual launch failure in PR event: #74 PR browser 53190675338 success, retrieved rolling-preview artifact 18422991616 SHA256 70426d3be7a41bfd0175c746642fcde4686304758cc323762c6b2c2b3e47a946, inspected settled packaged.png, packaged-tracked.png, packaged-moved.png; real natural terrain, trees, avatars, Wood slot and joystick response visible. Raw initial screenshot dark during startup, waited proof pre-input nonblank. No deployment from failed #74. Separate fixed-view WebKit phase diagnostic in failed push reports full vs raster discard finish p95 6 vs 1ms and attached/detached RAF p95 28 vs 17ms, not isolated GPU timings. JW310 frame p95/p99 39/50 with 150 samples; sim p95 1, application draw p95 3ms. Runner four logical CPUs with aggregate load 5.1 and CPU pressure ~24% at failed held movement; not proof of cause. These data motivate actual opaque overdraw reduction rather than lowering thresholds, resolution, or testing concurrency.
- Source implementation: original voxel shader cut=0 cannot discard any rasterized fragment because homogeneous clip z>=-w yields positive eye depth >=.2000834/2.000834; remove only that guard from a second optional linked program, permitting early depth rejection on all zero-cut opaque frames. Positive cut uses exact original cut program; prepass and natural Surface Nets paths excluded. Both use identical vertex/fragment lighting, geometry, fog, textures, draw order and dimensions; share original VAOs with checked linked attribute locations, own uniform handles, force camera/light/per-draw uniform re-submission on transition; existing shader ownership disposes both, failed optional link restores original path. Actual GPU compile/driver optimization and byte-level pixels require hosted evidence. No guarantee of hardware early-Z or frame improvement until measured. New browser diagnostic tests 8 views, positive-cut→zero-cut→positive-cut transitions at same clock, exact RGBA and picks, bytes, release, 48 attached RAF intervals and 24 finish intervals per arm; keep mandatory original tests and samples unchanged. No new extra performance acceptance threshold; test actual correctness of changed renderer.
- Culling computes camera/plane magnitudes once per query while preserving signed-distance operation order and float safety margins. Existing conservative visibility run rule unchanged. Added 432 real-terrain frustum comparisons (3 seeds × 3 centers × 48 cases). CPU paired probe 1,080 terrain/decor views, 84,480 range evaluations per full sweep, 4,251 ordered runs, identical SHA256 fd218497cdcc90c713846144178b994169254b54b7c7b5133c0ebad19db32930. Seven alternating 10x-sweep raw batch timings ms old [1100.892,1068.616,1022.334,1094.583,978.521,850.955,788.184], new [1136.194,854.096,630.749,671.638,585.775,538.444,612.626]; median 1022.334→630.749 (~38.3% reduction), first batch slower, concurrent CPU tests, no browser/native inference. Reproduce after build with node tools/benchmark-frontier-culling.mjs <predecessor .typed-build>.
- Strict npm test 447/447 passing, 0 failed/skipped, 52.943s test phase; focused frontier buffers 5/5, 1.888s. New diagnostic detected in Chromium and mobile WebKit; local pinned browser executables absent (system chromium wrapper has no binary; GTK MiniBrowser has no display/Playwright protocol). Actual pixel/held-input/driver performance remains hosted required. #75 current six successful workflows and two active browser checks, source/head preserved. #75 already removes automatic Cloudflare merge publish while preserving main browser workflow. No merge or deployment prior to complete exact candidate push and PR success, current synthetic/tree proof and server stamp/protection. Preview 40/83.3ms, production 33.4/50ms, production HOLD, zero spend, no native claims.


## JW526 — farm diversification through renewable roots
- Live main ace20510afd061e8e3090c28ae37c318f3794fdf; parent #76 02ba837b7255e6f54819305312ab85854ed6b5cd, full tree 2b6b3473ab477a573231878f6a36f33197f399c8. All 16 changed existing source/test base blobs matched exact remote Git-hash; 17 final source/test/benchmark blobs matched remote Git hashes. Source-only tree `84746f6a9bfccdf0971de909df22e1414341161c`. No active lease; no modification to #74/#75/#76 under certification or #70 art/JW360. #75 push browser 53193001741 completed 392 passed, 1 failed, 3 skipped. Verified retrieved artifact 18424032621 SHA256 de696ab6f55c8bb5f0ed2b21e59abb05634a960a6d859c0e84ca85c722bf6feb; JW384 held 181 intervals, p95/p99/max 41/65/78ms, 480px; 40ms mandatory preview p95 missed by 1ms, no other failure. PR browser 53193006410 success and retrieved rolling-preview artifact 18424022078 SHA256 b906cc72df40c7596ae735e4114860e47e567889322e1db0ee146d7a30e2baa9; inspected settled tracked and moved screenshots showing natural faceted hills, trees, rounded avatars, Wood and equipment hotbar, joystick and actual moved view. This is packaged certification, not a new served deployment. #75 remains unmerged/undeployed. #76 six non-browser exact workflows successful, browser still active, preserve untouched.
- Root garden: canonical actor-specific location immediately south of established barley field on original soil, one gathered root consumed to plant, 400 active ticks (20s), three roots on explicit harvest, one ongoing crop per actor. Ready status derived from existing clock, no new autonomous per-tick loop, timer, worker, route, storage or rendering pass. Exact crop identity and receipt fingerprints, current actor reach, original root/air support, owned ingredient capacity, stale/duplicate/early/blocked rejection. Harvested roots enter the existing personal roots balance and trail-ration cooking (not a competing inventory), allow replanting and preserve shared barley/flour/price, goat and nutrition ledgers. Bounded v5 garden rows (harvest count + planting clock), only upgrade on first planting; v1–4 history untouched. Validation ties per-actor production/spending and possible active-time harvest history to safe integers, settlement chronology, revision and initial wild root; version 5 preserves v4 pantry and all prior upgrade orders. Snapshot detached/frozen. Solo Rolling only; shared protocol v2 explicitly rejects both commands.
- Contextual plant/harvest action, journal labels/active-tick countdown/stock and committed feedback, existing field map route. Render original small sprouts and ripe root mesh in existing GPU/Canvas per-species ownership, capped at four total survival figures with existing herd first. Readiness boolean invalidates cached projection only at threshold. No camera, joystick, ground, graphics quality, performance threshold, world generation, service worker or deployment-policy change. If original soil disturbed, crop remains in ledger but action and visible plant unavailable until ground restored; no free refund or duplicate yield. This is one garden crop, not new animal species/mounts or full technology/civilization progression.
- Node 24.24.0 strict npm test 450/450, 0 failed/skipped (55.106s test phase); focused survival 21/21, 3 new actual Runtime regressions covering plant/harvest/cook, active-time suspension, readiness/projection/freeze, old save, adversarial crop/owner/ground/capacity/chronology, replay/reload and interactions with mushroom stew, nourishment and goat breeding in both upgrade orders. One new actual browser test discovered on Chromium and mobile WebKit (16 total survival cases): field plant, committed storage, reload, active clock growth without accelerating time, field harvest, reload. No local pinned browsers; hosted evidence outstanding. Syntax check and benchmark execution pass.
- CPU diagnostic via node tools/benchmark-root-garden.mjs <predecessor .typed-build>, 200 distinct non-garden late-field positions, ten sweeps per arm, five alternating batches, same canonical v1 root stock. Exact field and four-figure projection output SHA256 17b1b7272b89f26c0942cd2e0c2e8e69cea32babd5a41fbdf8b62e3060eb678c for every arm. Raw batch milliseconds old [139.347,67.483,58.958,118.662,68.241], new [178.745,88.002,68.252,109.706,59.838]; median 68.241→88.002, about 0.0099ms additional per paired query in this synthetic probe; mixed timings, not frame or native device evidence. All performance gates unchanged. Require exact head push/PR eight workflows and equivalent synthetic tree before any merge/preview. Production HOLD, no recurring cost, no deployed or physical iPhone claim.


## JW527 — persistent chicken domestication and egg production (2027-01-01 EST)
- Integration reconciliation: #76 (02ba837b7255e6f54819305312ab85854ed6b5cd) merged as eefce7b2bdd0e3371ebfdaf52ca0aa1e9b6d835b; eight exact-head successful, main push checks 53198586782/785/784/86802 successful, Cloudflare job skipped. Protected Vercel preview dpl_HBRQq41f53V5y9ix61hfFdGUvAaY served exact 02ba837b stamp. #77 (9e5438722d9f1139a8adc1bde748be7c51827db1) eight exact-head successful: push 53197054831/54857/54813/54843; PR 53197058368/58429/58291/58339. Synthetic d889a08b18b7e7277977a839564aaab53de05b68 included then-current main with zero changed files against exact head; expected-head merge 26150c323749bf8811f1f88470d84dc2cd7fb1a9 also zero changed files against certified head, full tree 7f08fd9618cd372ea6a35ce879377765a5fa791e. No performance exception used. Verified rolling proof artifact 18424849714 SHA256 cf7c64bfca097efb4388f119c6f05bf1316fd5888ce457045b237c5394fe233d and 18424354967 SHA256 40d1697ddbab43ba653b3694b254aaf5ed426338c68085060dba1ef7ccb5726e; browser artifacts 18425168745 SHA256 0513e7fdf1fa8618d1e97831be3f95acc8d6efccad24399ca9f9303d424c0824 and 18425980445 SHA256 4d76cbfce49e66691fd6d0d477525c27361e0ecb899024929e56821f398bf515. WebKit JW310 p95/p99 27/34ms push and 31/36ms PR; JW150 22/52ms and 28/58ms (production p99 still exceeds 50ms; private preview passes). Visually inspected packaged settled tracked screenshot showing hills, vegetation, rounded character, hotbar/joystick. Existing Hobby project deployed exact certified #77 head via JOZEF_ROLLING_ROOT=1 npm run build, dpl_GVYLXQxyAK7PiwqbiqX3T5wasuBp READY target null, https://jozef-reborn-private-preview-ffrr7wst5-harbourview.vercel.app. Verified HTTP200 build stamp declaredCommit 9e5438722d9f1139a8adc1bde748be7c51827db1, source vercel-git, tracked root HTTP200 rolling-root meta, versioned service worker HTTP200. SSO enabled all deployments, project live false. Protected cloud browser actual tracked-root game title Rolling Valley and live Canvas compatibility terrain/trees/hotbar/joystick shown; held W changed view, no physical device or live GPU claim. Main push checks 53220522339/394/418 success; browser 53220522382 in progress at observation. No production activation.
- New solo gameplay slice: live main 26150c323749bf8811f1f88470d84dc2cd7fb1a9, 16 existing changed file blobs matched against exact remote base, all 16 new Git hashes matched remote blob creation, source tree 270a1aa4b93806f3bb58ee607a860c020d02dca3. Sparse deterministic wild chicken canonical slot four (separate seed stream, prior flora and goat addresses unchanged); map tracking, current reach and terrain proof, one owned chicken per player (maximum two), tame with one personal gathered or farmed root after establishing a barley field. Actor ownership removes wild identity, one harvested shared barley per feeding, automatic egg after 200 active ticks, six-egg personal capacity including pending, egg + berry makes one ordinary ration at cottage. Canonical receipts, idempotent taming/feed, no extra competing inventory, no wall-time production, no forced survival penalties. Persistent survival v6 on first tame only; v1–5 preserved, v6 retains garden, pantry, nutrition, goats. Snapshot validation checks canonical identity uniqueness, actor rows, deadline, capacity, cumulative possible feeds/actions, root/berry/ration/egg balances and shared grain ledger; detached frozen projection. Shared v2 continues to refuse solo survival commands. Original low-poly chicken mesh and Canvas sprite, stable local map, existing four-figure cap and at most two extra bounded tick rows, no separate scheduler, camera, locomotion or gate changes. Static animal props, not animated roaming AI. Founding Valley/JW360 boundaries preserved.
- Strict build/npm test 452/452 passing, zero failed/skipped, 77.409s test phase; focused survival 23/23 passing, includes new field tame, personal root bait, garden compatibility, canonical grain feed, exact active-tick egg, separate ownership, cooking, roundtrip/replay, adversarial malformed IDs/ledger/deadline/stock/shared protocol, bounded projection and immutable presentation. Twenty survival browser cases discovered (10 per engine, four new cases). Local pinned Chromium/WebKit binaries unavailable; actual browser test outcomes and performance for JW527 pending hosted exact-head workflows. No native device claim. Preview 40/83.3ms, production 33.4/50ms HOLD, no zero-cost infrastructure changes or spend. Require all eight exact-head workflows, equivalent tree and staged/served protected Rolling Valley proof before merge/preview.


## JW528 — living pasture: farm-to-animal interaction (2027-01-01 EST)
Live main 26150c323749bf8811f1f88470d84dc2cd7fb1a9; #78 exact parent 0ee66a7a65a842fbea999e1d3da3d20de5bc9b06 (tree f989135773c650763da0ab31cfdd078776f1e749) has seven successful exact-head workflows; push browser 53221659841 failed its WebKit invite reconnect (Connecting… instead of linked), while PR browser 53221662344 and new chicken cases passed. #78 left unchanged. Independent cumulative successor on that parent, source tree 9e1b9b9e5c0df792b20218b4a38b8abfffd58d6c, exact five existing modified source/test blobs matched predecessor. Owner direction: deepen living interactions before scale (contract/roadmap amended). Canonical goats and chickens now follow bounded same-height supported pasture routes on the active simulation clock, stop at feed position while milk/egg production proceeds, resume at the same phase on delivery; direct contextual feed beside the animal spends existing harvested barley. Existing cottage admission, food ledgers, ownership, all save versions, shared protocol scope, GPU/Canvas figure limits and control/render authority preserved. Actual mining and modular terrain placement split routes; removing obstacles and restoring soil restores the route. Original-ground connectivity cache keyed by immutable terrain; no extra persistent clock, per-tick world scan or entity authority; wild-node enumeration cached separately from local animal motion, held projection reference during resting ticks. Limited lane motion (not full pathfinding/leg animation); fully obstructed lane has no projected animal, legacy cottage feed remains legal; route can relocate on edits. Strict exact source npm test 455/455 (23.557s test phase), focused survival 26/26; new committed-command replay, terrain obstruction/restoration, movement/food ledger, personal chicken ownership, freeze/resume, projection identity and save equivalence checks. 22 survival browser cases discovered, 11 per engine including new in-pasture feeding/reload; local pinned browsers absent, hosted results pending. Remote-field CPU benchmark five alternating 2,000-selector-pair batches, identical non-domestic digest f7c1ef5a0344f99404e94f1f924c590a349bbf27c20889fc90375d26629291e8; old 136.48/46.97/70.32/40.34/61.08ms vs new 98.14/53.06/53.36/43.52/164.50ms, variable CPU-only, no native-frame inference. Next: exact-head certification and protected Rolling Valley preview only when all eight gates and tree proof pass; deepen animal/vegetation/farm and resident construction/work/food loops rather than scale. Production HOLD, no spend, unchanged preview 40/83.3 and production 33.4/50ms, no physical-device claim or JW360 crossover.


## JW529 — track and feed individual living livestock (2027-01-01 EST)
- JW528/#79 exact head fa2f28a50e12db6d5cf0565b19646ce46bdbc41a: all eight passed (push 53238158141/53238158196/53238158139/53238158136; PR 53238178145/53238178067/53238177998/53238178111). All six nonbrowser checkout logs plus both browser logs confirmed exact head on push and synthetic merge 70ea6fefd1d7fcabc822cc009c74f1a417bba037 on PR, zero files different from certified head. Both browser workflows 403 passed / 3 skipped; new pasture feed/reload passed both Chromium and WebKit. Rolling proof artifacts 18442472017 SHA256 25ac0d34a69f4053307358d23586bac276643afb5dab97b4ede1290022386281 and 18442520642 SHA256 b9d5b42b51fb0e0c44643a3202025f23798254a6f712b1f1ab449d075c4cc13e; downloaded, digests verified, inspected tracked settled and moved screenshots showing approved rolling grassland, trees, rounded characters, joystick, hotbar. Browser evidence archives 18442401364 SHA256 9ef12e11d665555019ef027e6bb238686529de5ecffce488e99730cf561362b7 and 18440609981 SHA256 ec13f1a990e31799d6ca5f50096c5aaf8b839b409d28a9a7576452335e9fa0ac verified. WebKit JW310 frame p95/p99 33/41 push and 26/32 PR; JW150 34/62 push and 25/52 PR; preview gates pass, production remains HOLD. Expected SHA merge into main e2c59a31c512d40239b94010f33f7375fb033976, zero-file compare against certified head/tree f425f823545a62993c9bf7d4d96d2dcf766c685d. Ancestor #78 now merged. Main push strict 53242404550, kernel 53242404551, local workerd 53242404563 passed; browser 53242404584 running; Cloudflare deployment job explicitly gated to separately authorized manual dispatch (no dispatch). #70 visual, #69 gate weakening and #68 historical candidate untouched. Expired integration lease.
- Private preview only: existing harbourview Hobby/team project, dpl_4TjFw7bzPt62WNF53uKZ6QFrKqmu READY target null, https://jozef-reborn-private-preview-lp4iqxxr2-harbourview.vercel.app. Build command JOZEF_ROLLING_ROOT=1 npm run build, static .typed-build, no production setting. Authenticated HTTP200 root rolling-root marker, HTTP200 /gpu-certification-build.json exact fa2f28a50e12db6d5cf0565b19646ce46bdbc41a source vercel-git, HTTP200 content-versioned sw.js valley-c68ea29afb59d477. Project live false, SSO enabled all; unauthenticated cloud browser observed Vercel login, no live visual interaction claimed this run (staged browser visuals certified). No protection changes, spend, production activation or physical device claim.
- New independent source on exact main e2c59a31: source-only tree 105ac18c4d8c2c75840f1de868877f9fdff093fa; five existing modified files matched exact main Git blob hashes; six uploaded local Git blobs matched connector hashes. Adds bounded domestic pasture map pins (up to three herd goats and own chicken), distinct from wild identities; bearing follows same active-clock canonical pose used for rendering and feed admission, not a cached marker. Track selected goat/young goat/chicken individually; field feed chooses explicit targeted animal over the ripe crop or implicit herd priority; if resting or inaccessible does not substitute another animal. Untracked pasture chooses nearest reachable animal by canonical Manhattan distance with stable tie order; historical cottage preference and menu commands unchanged. Blocked route stops tracking rather than substituting wild/other animals; personal chicken access checks; no new save schema, commands, ledger, renderer, terrain, locomotion or map scale. Map numbering is a presentation label only; tracking ID is stable. Target preference is session-local, existing saved animal/feed state durable. Existing figure cap means a selected animal may be outside rendered figure budget; no additional world scan or figure allocation. Existing canonical validation and pressed-ID stale action rejection preserved.
- Strict npm test 456/456 (28.663s test phase); focused survival 27/27; actual Runtime mixed-herd test verifies moving canonical bearing, ownership, selected exact committed grain debit, no wrong goat feed, closest valid fallback, obstruction and durable egg production. Twenty-four survival browser cases discovered (12 per engine), including explicit chicken tracking/feed/reload with goat present; no local pinned browsers; hosted exact-head CI pending. CPU diagnostic 5 alternating 2,000-selector-pair batches: unchanged digest f7c1ef5a0344f99404e94f1f924c590a349bbf27c20889fc90375d26629291e8, raw ms old [117.26,80.14,173.96,99.55,89.82], new [116.32,82.36,140.24,120.35,139.78], median 99.55→120.35 (~0.0104ms per paired query), variable CPU-only not browser/frame evidence. Next: certify JW529, then deepen resident farm work/delivery and animal shelter/vegetation interactions in canonical simulation. Existing 40/83.3ms preview 33.4/50ms production gates, zero recurring cost, production HOLD, JW360 independent.

## JW530 — pasture reserve ground and tracked figure priority (2027-01-02)

- Verified live main e2c59a31c512d40239b94010f33f7375fb033976 (tree f425f823545a62993c9bf7d4d96d2dcf766c685d), current draft #80 exact parent de7b66d7fddf21830f7f366e3255ddd6865cf217 (tree edb6b4516457ae645a1919e1621656abeca80c0c), expired integration lease. #70's shader-only edits not touched, #69 weakened-gate candidate and #68 historical candidate untouched. JW529 push/PR six of eight pass; browser push 53243102725 and PR 53243121296 fail WebKit frame p95 (push JW310 42, JW384 46, JW400 41ms; PR JW384 44, JW400 43ms). New individual chicken tracking/feeding case passed both engines/events on JW529; no performance waiver or causal attribution. Main first post-merge browser run 53242404584 had pitch quest failure; second same-head 53243101402 passed. No production activation.
- Source-only tree 5bd35b47f50f9d0ea3e38a7ad2f50b1817a105ca extends #80; all ten predecessor Git blobs matched local baseline; all ten new uploaded blobs match local hash-object. Baseline reproduction: new mixed-farm saturated projection test on predecessor fails selected-one-slot assertion. Root cause: four local survival figures sorted/truncated independent of map target, GPU may then truncate further. Both GPU and Canvas fallback now receive the session-local destination ID, validate owned/communal domestic identity, prioritize actual canonical figure before existing cap, retain cached wild enumeration on selection-only changes, preserve resting reference identity and untargeted ordering. No extra figure pool capacity, no camera/terrain geometry changes. Occlusion and out-of-range culling remain; no guarantee if zero GPU slots remain.
- Canonical pasture now searches an isolated three-column original-soil reserve (Z6..8) only if all cells of its historical lane are unusable. Reserve has checked support, same-height contiguous route and overhead clearance; no mutable secondary simulation store. Direct field admission and tracking use the same route/clock, conservative reach extended to Z10, unchanged historical cottage admission, no added commands or save schema. A real mine command reopens primary lane and canonical replay restores exact route; fully obstructed primary+reserve prevents physical interaction and leaves ownership/kitchen compatibility. Reserve relocation is an immediate deterministic change of route, NOT continuous navigation or enclosure AI; all-blocked animals still have no drawable pose. New tests validate exact replay with reserve milk production, tracking remains same chicken, saturation priority, forged/other-player chicken selection, stable references and no change to untargeted output. Saturating edits in fixtures are synthetic; actual terrain mine/place and feed commands tested separately.
- Local strict npm test 457/457 (19.232s test phase), 28/28 survival and 5/5 targeted JW528–530, 26 survival browser cases discovered (13 each Chromium/mobile WebKit). New blocked chicken pasture browser scenario exercises map tracking, contextual barley debit, reload and egg deadline; local attempt could not launch pinned WebKit binary, no browser result yet. Hosted exact-head eight-run certification required. Existing non-domestic CPU selector benchmark 5 alternating batches of 2,000 pairs each, matching digest f7c1ef5a0344f99404e94f1f924c590a349bbf27c20889fc90375d26629291e8; raw ms old [54.42,73.67,40.40,39.04,39.51], new [64.65,42.59,73.22,37.50,34.69], medians 40.40→42.59 (+0.0011ms per pair); noisy CPU-only, not frame certification. Strict preview 40/83.3ms, production 33.4/50ms unchanged. Source candidate only, physical two-phone testing deferred, no native device claim.
- Latest protected preview remains last certified JW528 served stamp fa2f28a50e12db6d5cf0565b19646ce46bdbc41a (verified previously); no new Vercel deployment until exact-head gates and tree equivalence. Next dependency: certify combined JW529/530, then resident crop-work/delivery integration and broader terrain-aware animal locomotion; scope JW360 remains independent. Zero recurring cost, production HOLD.

## JW531 — Rowan farm-delivery husbandry assignment (2027-01-02 EST)

- Reconciled exact main e2c59a31 and PR #81 head 5b7899e609433d8724e6fbacf6c72a4b117a6448. All eight required jobs passed: push 53255060638/53255060528/53255060537/53255060527 checked out exact head; PR 53255076744/53255076766/53255076746/53255076747 checked out a37c7aa401e2e69da30f720296264922b9edb292, zero-file comparison to head. Both browser events 407 pass, blocked chicken reserve case passed Chromium/mobile WebKit on both events. Downloaded and verified actual rolling-preview archives 18449391909 and 18448792879 SHA256 6e5cda8f668930836d494ae04ee23940eccc5c8cc4dce44c0fe4936145f8a8c8 and e7ef1686e88586c327b26fd34a46c01967134b1d6343fe4b2e22729fd6c4f903; inspected tracked/moved original Rolling Valley screenshots. Expected-head merge #81 -> main 38e4964204cb09aebbf8cbd34a42d0d19bc6be95, zero-file tree comparison to certified head (tree 27fb6a406194969cc083706802929ce9386ecde4); #80 now included, no competing candidate. #70 shader-only, #69 gate weakening, #68 historical untouched. Expired integration lease. Main strict 53258020920/kernel 53258020877/workerd 53258020947 passed; main deploy-cloudflare 53258020879 browser prerequisite running, actual deploy only on manual dispatch legacy_cloudflare=true; no dispatch.
- Owner-authorized protected Vercel Hobby private preview only: deployment dpl_3rxPJrYy5GDnNumXqfNP4VUWRsHP READY, target null, https://jozef-reborn-private-preview-6pa4fqokz-harbourview.vercel.app. Existing project live false, SSO enabled all, hobby team. Authenticated root HTTP 200 rolling-root marker, /gpu-certification-build.json HTTP 200 exact 5b7899e609433d8724e6fbacf6c72a4b117a6448 source vercel-git, /sw.js HTTP 200 valley-63b077fa82f2ee69. No production activation/protection change/spend or physical device claim. Packaged browser evidence, HTTP served stamp, NOT native or independently interacted with served browser this run.
- New isolated source only tree a3c7e64b8dc5d862156f655eaddcdfe2654e997a on verified merged main. All 14 modified existing local files matched predecessor blob hashes; uploaded 15 actual source/test/benchmark blobs matched local hash-object. Baseline acceptance test failed old source (Invalid command type). Add opt-in builder-only at-cottage assign/pause Rowan herd care with explicit boolean command, durable exact receipt, versioned optional nested settlement herdCare ledger. On natural grain delivery ONLY, canonical active-tick scheduler checks Rowan at cottage, protected home-to-field route, surplus beyond 3 barley bread reserve, adult/resting reachable-pasture goat and milk capacity. One existing harvested barley spent and same canonical milk deadline/ledger as manual feed, no synthetic player command or revision, rotating bounded three-goat priority, no personal poultry spending. No autonomous feed on manual early harvest or when blocked/full/resting; preserves manual food, farm and chapter upgrade, old saves without care unchanged. No whole-world search, no separate clock, no renderer/shader/gait change. Journal action/status and one real feed event toast; narrow feed counter triggers a single ordinary checkpoint per autonomous delivery (coalesces pending feed events), no per-movement autosave change. No shared protocol admission until separately negotiated. This is cottage-based care after returning with grain, NOT continuous NPC navigation toward each animal. Full granary without new delivery waits until another natural crop can be delivered; no arbitrary automatic resource spending.
- Strict npm test 460/460 (18.972s test phase); focused 3/3 new resident tests; survival 31 cases; 28 browser survival cases discovered (14 per engine), includes actual assign, automatic IndexedDB checkpoint, reload and pause; local pinned browser binaries unavailable, hosted CI required. Tests: opt-in/peer rejection, replay under active time away from home, no paused-time progression, exactly 3 barley conserved, automatic and manual ledger interlock, full milk cap, pasture obstruction, corrupted state/chronology rejection, upgrade persistence, idempotent receipt and duplicate rejection. Benchmark tools/benchmark-resident-care.mjs five alternating 5000-tick batches, exact unchanged default digest 58e8c99c539d9ae130dfc80a3ff9720e69675039113b04e5a4e21246c3d5c81f; sustained assigned digest 69b47420ae987ddf9515880bf9c15d71ae0dba964a07b880eee7864a34d37801 (12 real feeds, 19 barley). Raw ms old [16.45,12.56,10.10,3.59,9.64] new off [11.38,5.61,6.12,4.93,11.35] care on [11.65,5.89,7.08,6.19,12.34]; variable CPU-only, no frame claims. Production HOLD; exact-head eight gates, previews 40/83.3ms, production 33.4/50ms unchanged. Next: certify this candidate, then deepen functional animal shelter/navigation and resident crop carrying/work/rest, preserve JW360 boundary.

## JW532 — visible early survival encounters and wildlife presentation (2027-01-02 EST)

- Owner screenshots IMG_8079 / IMG_8078 show Rolling Valley chapter 0/5, no barley/cottage, nearby goat/chicken and only the Chop contextual action. The address is truncated, so exact screenshot build identity cannot be inferred. JW531's certified husbandry is downstream of cottage, planted barley and a tamed goat; the previous HUD emitted no survival action at a locked wild encounter. Owner explicitly reports that the changes aren't apparent. This slice addresses actual opening gameplay, not another backend-only dependency.
- Reconciled live main cc8e5588bb6d49aa25aa1055446087a3e1bf0423 (tree 9b0c47bab591d74258353ff5b08fc2e8648f5e8e), PR #82 merged from 1398b0bb1d9f67886e82355b05f9497103a5c5dd. All eight exact-head workflows succeeded; PR synthetic cfb7b96082aaee5480197b76c0ab882f8c181c44 tree equivalent. Push 53258770071/53258770046/53258770088/53258770085; PR 53258773170/53258773089/53258773084/53258773072. Both browser runs 409 passed, including real Rowan assignment and durability; rolling artifact archives 18449738683/18451165675 digest verified and inspected. Main push 53303989272/53303989322/53303989336/53303989373 all succeed. Production activation remains HOLD; no manual legacy deployment. Last authorized private Vercel Hobby preview READY dpl_9rSejq6i4G2TwRWLivLceh19BLxw, https://jozef-reborn-private-preview-9zaule0pn-harbourview.vercel.app, null target, project live false, SSO all, HTTP 200 exact 1398b0bb1d9f67886e82355b05f9497103a5c5dd build stamp; actual shipped survival HUD and kernel JS verified, SW valley-5b172400f24a0602. Release evidence PR #82 comment 8307955131. Old PRs #68 historical, #69 weakened gate and #70 shader-only remain untouched. Expired integration lease.
- Isolated JW532 exact base and source-only tree f6bdbf43123de3cd085e142060ee7ee2e60843b9. New visible thumb dock discovery from first spawn, using on-demand bounded canonical survey 24 blocks and existing compass. Early reachable goat/chicken shows precise settlement/bait requirement; direct track/stop does not mutate world or fake taming. Existing canonical ready action remains exact and now uses the same thumb dock; real forage/tame/feed/crop actions still go through durable receipt admission. Personal acquired food counts appear in gameplay inventory, cached by survival identity/actor. Visible eight-character build ID derives from same verified packaged stamp as journal; no guess from truncated address. Compact landscape Rolling Adventure utilities remain in the existing menu; joystick/camera/terrain untouched. Original bounded faceted goat (including kid) and chicken meshes gained tapered body, face, eyes and goat beard; Canvas fallback also updated. Goat/kid 192 and chicken 148 triangles, same 200 cap and species buffer count. No new animal movement, save schema, resource grant, collision authority, gameplay gate or protocol changes.
- Baseline test reproduces missing wildlife/discovery projection (TypeError wildlifeEncounter is not a function). Final strict npm test 462/462 (18.567s test phase), new focused wildlife guidance and mesh grounding tests passed. Added three real browser gameplay cases per engine: fresh food route/build stamp, early wild goat encounter/track/no state mutation and 320px/landscape bounds, actual thumb-dock forage/inventory/reload. 34 survival browser cases enumerated. Local WebKit launch unavailable (pinned executable missing), not a gameplay result; hosted exact-head browser certification and screenshots required. No physical device claim. CPU benchmark on 5 alternating 5,000 moving fixtures preserves exact old action digest c8b245f8df01839dd3f0041e0b060dbd9353ddb51afb1449898c6d0e94815122 and emits 1651 encounter hints; old [45.42,36.81,38.09,46.51,43.63] ms, new [56.14,44.69,67.11,43.44,43.04] ms, median 43.63→44.69 (+0.00021ms per selection approx); variable CPU-only, not frame evidence. Browser budgets unchanged preview 40/83.3ms and production 33.4/50ms. Exact hosted push/PR gates and tree equivalence before certified protected deployment. Next: inspect attached early-game screenshots including actual assets and certify; then deepen resident work/navigation and physical animal care, not more hidden feature count. JW360 independent, zero recurring spend.
