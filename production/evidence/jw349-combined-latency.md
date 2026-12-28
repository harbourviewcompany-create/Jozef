# JW349 — combined exact terrain-generation and committed-motion correction

Independent experimental successor of JW347
22f4d5e31800b06cc1f5c64deb9eea53ee0077e9 (tree
3c8cb3bdb56067acede010b76feda101d01ae766). Source reconciliation from
JW348 8d31514d4ce690501ab1c49fa50611b9a4e6c0b5. PR8 remains draft on
2677cfd45b309944288691fd67bf2655e90186fb and main remains
d3d38365752a518a5b42ae613a4d576cac0958c0. No integration or deployment.

## Verified independent hosted outcomes

Downloaded artifacts and independently checked SHA256 against GitHub:
- JW347 browser 52302318006: 259 passed, one GPU WebKit joystick-latency
  failure (plus registered skips). Artifact 18053772321, digest
  7bf16778c6b67799d165f5cf42b8077ca0b945da3b65cdca182a4fee8d20b81e.
- JW348 browser 52303762407: 256 passed, two GPU joystick-latency failures
  (plus registered skips). Artifact 18055880475, digest
  478065c480629a8aa97668386a23c3e91db34b1deb6fe0bd2d1df70684d7aaf2.
- Both candidates passed their separate strict and kernel push workflows.
- All 960 trusted joystick observations accounted for, 120 per backend
  and engine per candidate, matching accepted and submitted revisions,
  zero pending or unaccounted admissions.

| Pointer delivery to observed directed renderer submission p95/p99 ms | JW346 | JW347 | JW348 |
| --- | --- | --- | --- |
| Chromium Canvas | 56.1/62.7 | 56/56.3 | 39.2/48.3 |
| Chromium GPU | 148.2/181.4 | 68.7/83.9 | 103.9/115.3 |
| WebKit Canvas | 86/102 | 92/103 | 69/77 |
| WebKit GPU | 132/140 | 117/130 | 117/128 |

GPU durable p95 for Chromium/WebKit respectively: JW346 128.7/46,
JW347 47.9/24, JW348 99.6/47ms. JW347 had 119 generation hits and only
2 near/decor rebuilds each (JW346/JW348 121 each). Its paired browser
proof had 22 exact RGBA and picking comparisons per browser (44 total),
no difference, successful forced capacity fallback, 7,031,249 peak
owned bytes under unchanged 9,292,800 and zero after disposal.
Idle WebKit GPU frame p95/p99 25/28, Canvas 23/44 on JW347; JW348
28/32 and 27/44. Both passed unchanged gates in those runs. The
moving WebKit GPU frame p95 remains 37/59ms respectively; the
movement tests enforce unchanged 100ms directed submission p95.
Separate runner samples are not a controlled paired proof of causality;
input timing is not physical screen scanout.

## Combined operational change

Use exact JW347 two-generation cache and JW348 one-use committed gait
anchor together; do not change rendering quality, authority, camera
relative direction, simulation cadence, save representation or budgets.
Add a narrow detached runtime actor-position read before synchronous
command dispatch: an older durable checkpoint is sometimes at y=1
while actual authoritative physics has settled to y=0. A subsequent
valid climb would reject the stale origin even after exact acknowledgement.
Actual seed 17 canonical runtime regression demonstrates this sequence,
verifies a detached position cannot mutate state, checks pre-commit
absence and first-frame advancement only after exact finalization.
Exact directed position/revision/epoch gating and conservative fallback
remain in place; no speculative presentation. A gravity change after
acknowledgement can still intentionally fall back to original sampling.

Bounded diagnostic attribution (512 samples, same window and eligibility):
durable-to-first-successful-submission, first-submission-to-first-directed
change, durable-to-directed, number of first frames already directed.
Each percentile derives from actual paired samples, not subtraction of
unrelated percentiles. No change to pass/fail limits or sample selection.
Raw trusted pointer observations remain retained by existing browser test.

Local final strict build, boundary check and npm test 208/208 passed;
six affected browser cases discovered. Hosted combined exact candidate
required. Native iPhone, physical input-to-visible, native heap, two-phone
recovery, longer endurance and historical restore remain OPEN.
Only subsequently integrate after all applicable hosted tests pass;
then certify all six workflows against final PR8 head. Production HOLD.
