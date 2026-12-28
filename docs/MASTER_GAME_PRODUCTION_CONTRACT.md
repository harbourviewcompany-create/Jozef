# JW300 Master Game Production Operating Contract

Standing execution contract adopted from the owner's JW310 directive. One original
persistent family adventure: Daddy and Jozef explore, build and develop civilization
in the same canonical world. The Living Frontier is the permanent artistic identity:
stylized cinematic realism, warm timber, stone, alpine greens, atmospheric mountains,
readable silhouettes and mobile budgets. See design/ART_DIRECTION_BIBLE.md and the
versioned assets/living-frontier manifest and provenance record.

The authoritative architecture remains docs/MASTER_ENGINEERING_CONTRACT.md plus
its world, persistence and multiplayer contracts. docs/DEVELOPMENT_ROADMAP.md is
the only dependency-ordered production queue. production/ENGINEERING_CHECKPOINT.md
is the resumable state; the production register preserves historical evidence.
Read supplementary exact-head records with git notes --ref=jw200 show HEAD after
fetching origin refs/notes/jw200:refs/notes/jw200.

Production cycles must implement actual integrated source/assets, compile, execute
relevant regressions, independently review, repair reproduced defects, capture real
gameplay and performance evidence, commit and record the next executable task.
Independent art/benchmark production can proceed alongside rendering certification;
dependent simulation expansion waits for operational integration of its prerequisites.
Do not replace interactive environments with static concept artwork. Visual quality
is an independent gate; automated success never certifies cinematic quality.

Renderers are read-only consumers of canonical terrain, identities and progress.
No competing terrain authority, synthetic rewards or save rewrites. New generators
require explicit versions and migration/recovery evidence. Graphics must have bounded
allocation admission, owned disposal, deterministic invalidation and context recovery.
Use measured comparisons to select technologies; software WebGL, emulation and short
CI samples never certify native iPhone GPU behavior or long-session stability.

JW354 owner-authorized gameplay-first contract: an enjoyable, responsive, playable
Founding Valley on iPhone takes priority over premature production optimization.
Protected private-preview CI accepts frame p95 <=40ms and p99 <=83.3ms; the strict
production targets are p95 <=33.4ms and p99 <=50ms (tightened from 66.7ms).
Target 25ms p95 and preferred 60FPS remain engineering goals, not preview gates.
Both tiers are measured on the same unrounded frames with unchanged sample counts;
production misses remain visible in the artifacts and register. Reassess and tighten
preview budgets with measured device evidence as the engine matures; no implicit
waiver, sample filtering, retries-to-green or lowered rendering fidelity.
Simulation p95 <=4ms, existing admission and submitted-directed movement p95 <=100ms,
aggregate owned-resource limits and all correctness, security, persistence and sync
checks are unchanged. Physical input-to-visible <=100ms remains OPEN (75ms goal);
submitted transforms are not physical scanout. Six passing exact-head push/PR
workflows remain mandatory for authorized protected previews; preview passes are
not production acceptance. Native multitouch, two physical iPhones, eight-hour
multiplayer, 24-hour simulation, historical-save compatibility and independent
recovery remain strict production gates. Preserve insufficient evidence as OPEN.

Preserve production HOLD. No unauthorized merge, production activation, expenditure,
paid recurring infrastructure, destructive data changes or weakened release gates.
Owner-only Cloud previews are separate from production and can be shared for iPhone
review; shared multiplayer remains subject to existing secure-pairing operations.
Coordinate the hourly automation through production/JW310_INTEGRATION.json and
isolated worktrees; one integration owner, disjoint write surfaces, non-force pushes
only after rechecking the authoritative remote head. Never overwrite concurrent work.

JW355 PR #9 gameplay-production lane: follow docs/JW355_GAMEPLAY_PRODUCTION_CONTRACT.md. Keep PR #8 certification/deployment independent; no PR #9 merge/deploy without authorization.
