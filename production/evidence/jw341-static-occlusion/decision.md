# JW341 — generation-fenced exact static occlusion candidate
Independent successor of JW339 exact 987e8202804a1b39c8b3a8634878b44bf92cc354;
current PR6 is still 92ab6d139b5ff26796058fc39755489cc2efae4e (4/6).
Do not change PR6 unless independent hosted certification succeeds.

The paired feasibility experiment split existing indexed draw runs into
1536-index ordered segments and proved 16512/57216, 18432/41472,
13824/64146 hidden without a single different framebuffer byte across
clock, orientation and perspective. No query result was unresolved.
Actual conservative query APIs return numeric 0/1 on both Chromium and
WebKit; first prototype safely omitted nothing, evidence retained.

Implemented bounded actual generation-keyed static occlusion authority:
four nonblocking queries maximum in flight, 128 segments max, 12-frame
deadline, only explicit available false or numeric zero proves no
contribution. Identical camera, depth inputs/viewport, terrain/decor
generation, cut and ordered proved path required. Invalidating or lost
geometry always falls back, error clears ownership and invalidates picks.
No added framebuffer, no shader math or render cadence change; estimates
charge 256 bytes per active query (max 1024) against resource owner.
No claim of actual native GPU query memory overhead or physical device.

Corrected implementation: 4/4 focused units, 167/167 full build/kernel.
Two actual browser recovery tests pass, 69 sampled framebuffer comparisons
per engine (all exact) across spawn, turned camera, edited landscape,
clock changes, context resize, interrupted draw and recovered picks.
At spawn 58440→41928 submitted indices (28.25% fewer), turned
42084→23652 (43.80% fewer), edited 65370→51546 (21.15% fewer).
All frames preserve exact pixels and picking; both owners release to zero.
All baseline/failed first-version/query-type and successful evidence retained.

Unchanged integrated local timing (candidate default, no sample omission):
- WebKit GPU 27/51 and 28/34 ms (2/2 pass).
- Chromium GPU 66.7/100, 33.3/66.7 (1/2 pass).
- WebKit Canvas 32/93, 23/67 (0/2 pass; Canvas source unchanged).
- Chromium Canvas 16.8/33.3, 16.8/16.8 (2/2 pass).
Overall 5/8. Record every result, not a certification yet.
JW338 independent hosted alternative failed both WebKit modes at
44/48 GPU and 34/70 Canvas, 236 pass/2 failure/2 skip; artifact
18009239693 sha256 214a94de1bfde672e9ca520ce05e0054f97670e0030fe634738652a6259f33c1.
Hosted runner pressure instrumentation showed zero CPU steal, no cgroup
throttling, 75.34% aggregate busy for GPU failure. Therefore local
host steal is not sole explanation; actual software GPU work matters.
Shader specialization probe paired exact but WPE intervals mixed;
not activated. Only bounded depth-query optimization added to JW339.

Next: hosted exact branch strict/kernel/browser, review raw results and
independent integration decision. Native iPhone, latency, heap, recovery
and restore gates remain open. No main merge, deployment or budget change.
