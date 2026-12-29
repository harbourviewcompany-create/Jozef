# JW350 — isolated stable acknowledged presentation during delayed admission

Parent JW349 89a2d55b0d0ebb9a699e8bc6c39c40a06746f25b (tree
36938642bb4a3aa58d021cb588a5251958b72ba4); PR8 remains unchanged at
2677cfd45b309944288691fd67bf2655e90186fb. No integration, merge or deploy.

After an actual seed17 climb and return, the durable checkpoint at z=0
has y=1, but canonical autonomous gravity settles to y=0. The prior
presentation selected that older checkpoint as soon as another command
entered the pending queue. A frame before its durable receipt reintroduced
y=1 as the logical origin; the next exact climb anchor was then rejected.
Reproduced with actual Runtime, restore and gait: first committed frame
z=0 with the old checkpoint, z=0.28371482723429065 with the already observed
settled origin, at receipt+20ms of the unchanged 190ms interpolation.
This is deterministic model evidence, not measured browser latency.

Keep one borrowed detached pre-command presentation snapshot only if its
revision matches the exact synchronous admission and the queue was empty.
It comes exclusively from the pre-existing currentWorld cache, which never
samples speculative pending state. Do not make a new world copy or change
world, persistence, replay, collision, render quality or cadence. Retire on
first durable publication, failure, simulation error, resize, perspective,
mode change and suspension. Later queued admissions cannot replace it;
when not eligible or after interruption use original committed authority.
Every accepted command remains subject to its exact durable receipt.

Local strict build/boundaries and 210/210 tests pass. Two new deterministic
regressions exercise real seed17 physics, actual gait and snapshot selection,
ordered pending, stale revision, interruption and completion. Added browser
regression uses trusted keyboard commands, actual GPU eye uniforms and real
SubtleCrypto digest admission held across multiple frames; checks stored
world identity, no uncommitted translation or elevation rollback, exact
one-revision recovery after release. Two browser cases discovered; hosted
proof pending. Existing JW349 100ms input, 33.4/66.7ms frame, simulation and
resource gates unchanged. Physical device and production HOLD remain open.
