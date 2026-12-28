# JW354 — gameplay-first preview policy (2026-12-28 EST)

Owner explicitly requests separate private-preview frame gates 40ms p95,
83.3ms p99 and strict production gates, six final exact-head workflows,
merge and protected private Vercel deployment after certification. Production
HOLD and zero recurring cost remain. Production p95 33.4ms, p99 50ms (the
previous p99 was 66.7ms; stricter production target, not a waiver).
25ms p95 remains an engineering objective, not a preview release gate.

Version JW354-v1: central typed, immutable frame limits and a common
assessment over identical unrounded samples. Diagnostics and native
endurance export both production (existing budgets field) and explicitly
labeled previewBudgets, same counts and observed values, no altered capture
cadence, duration, collection window, percentile or minimum sample counts.
Browser CI explicitly chooses preview; JOZEF_PERFORMANCE_GATE=production
enforces strict production in the same browser tests, unknown values fail.
Tests independently validate both classifications, boundaries and insufficient
evidence. Simulation 4ms, movement submission 100ms, input admission 100ms,
owned memory 9,292,800 bytes and existing correctness checks unchanged.
Native physical input-to-visible, retained heap, multitouch, both real iPhones,
8h multiplayer, 24h simulation, historical restore remain OPEN.

Local npm test strict/build/boundaries/kernel 223/223. New tests demonstrate
strict failures stay visible when preview passes. Source change only adds
tier classifications and tests; no save/joystick/terrain/kernel/security
changes beyond independently reviewed JW353. JW353 original repeated results
are recorded separately including the genuine two old-threshold failures.
No retroactive green workflow claim. Six new exact-head push/PR runs are
required, verify both artifacts and all non-frame gates before merge.
After preview: review controls with user on actual iPhone, mine/build
and improve first playable Founding Valley loop, then incremental world
expansion per roadmap. Record production misses and tighten with evidence.
