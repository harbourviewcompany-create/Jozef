# JW355 — Autonomous game design and production

Owner mandate: build an enjoyable original family civilization adventure; not a collection of demos. This contract complements JW300/JW310/JW354; the roadmap remains the sole ordered work queue.

## Execution and ownership

- Work on PR #9 and isolated subsystem branches based on its verified head. PR #8 remains an independent certification/deployment lane; do not write to it, change its workflows, or deploy from this initiative. Reconcile PR #9 onto main after PR #8 is actually merged, preserving both histories.
- Read AGENTS.md, the master contract, roadmap, current production register and exact remote refs before implementation. Establish a bounded, testable slice; use actual source, not placeholder interfaces, speculative systems or parallel authorities. Review the diff separately against the existing behavior; obtain independent reviewer evidence before integration acceptance.
- Maintain evidence with immutable source commits, test commands/results, screenshots and artifact references, observed regressions and open gates. Each failed/blocked test is explicitly recorded. Recheck the remote head before integrating; never force push or overwrite another owner's work.
- Keep strict TypeScript, canonical command admission and actor ownership, deterministic simulation, historical save and receipt compatibility, secure pairing and replay/recovery. No extra player accounts, paid infrastructure, unauthorized deployments, production activation or merge of PR #9. No save migration without proven historical round trips.
- JW354 private-preview p95/p99 40/83.3 ms; production 33.4/50 ms. Same samples; no hidden waivers, frame filtering, relaxed correctness/latency or production claims. Six exact-head workflows before merge consideration. Native iPhone and two-device play, physical latency, endurance, historical recovery and visual acceptance remain separate gates.

## Chapter 1 — Founding Valley: First Light

Player promise: Daddy and Jozef arrive in a quiet valley and turn it into their own home. Every objective teaches a real mechanic; movement, mining, building and exploring stay available between objectives. No forced tutorial modal or invented reward currency.

| Beat | Player action | Canonical outcome | Feedback |
| --- | --- | --- | --- |
| Arrival | Explore, mine two earth | Actor's stock increases | Resource counts, beacon direction, clear next step |
| First kiln | Find the gold marker and restore its footing if needed | Spend two earth; kiln exists in shared world | Recipe readiness, visible construction, next recipe |
| First light | Mine stone and light the kiln | Spend one stone; shared beacon and return-home action | Warm landmark, new project |
| A home | Gather earth and stone; clear the cottage plot | Spend two earth and one stone; Rowan arrives | Cottage and next objective |
| First harvest | Spend one earth to plant barley; explore while it grows | Shared field and deterministic harvest | Growth, quantities, no idle modal |
| First bread | Consume three shared barley at beacon | Feast milestone persists | Completion; optional trade with Mira, mill and football |

Personal inventory remains personal; structures, barley and milestone state are shared. Each player can explore or contribute independently using existing authority. The journal is a projection of canonical state and registry costs, not a second quest graph with persisted flags. Reject an invalid action without spending or changing revision. Further play should feel rewarding rather than becoming a chore; tune through actual play and preserve original character and visual identity.

## Source audit and delivery sequence

| Surface | Existing baseline | Gap / next acceptance |
| --- | --- | --- |
| Exploration, collision, camera and joystick | Existing Classic, Valley and first/third-person views; canonical voxel movement and camera-relative input | Retain and certify all views; real two-thumb/native device play remains open |
| Collection and terrain placement | Canonical mine/build commands, actor earth/stone and inventory HUD; receipts | Explain targeting and blocked actions; contextual feedback and useful placement preview |
| Inventory/crafting/construction | Blueprint registry, kiln, beacon, cottage, field and feast reducers | First slice: shared reducer preflight and read-only recipe journal; later actual tools/recipes only when justified by gameplay |
| Living valley | Rowan, barley, Mira, mill, football and deterministic cadence | Make the west-road chapter discoverable; improve environmental identity, NPC feedback, meaningful choices before adding breadth |
| Rendering/audio | Existing 2D/3D rendering, weather, sound toggle | No rendering overhaul in first slice; actual portrait/landscape visual evidence and original audio/presentation work still required |
| Solo/co-op and recovery | Runtime snapshot/receipt journal, secure host, per-actor ownership, incremental synchronization | Preserve old saves, reconnection and two-player conservation; actual two-device play and long endurance remain open |

First slice acceptance: automated proof of actor inventory, exact recipe costs, blocked terrain, replay/restore and full chapter progression; real browser clicks through canvas and journal in Chromium and mobile WebKit with screenshots of arrival, kiln readiness, and post-reload cottage. No visual acceptance from unexecuted tests. The next slice targets in-world contextual placement and resource collection feedback, then real crafting/equipment depth, then the west-road continuation. Integrate only after candidate evidence; preserve PR #8 independence and production HOLD.
