# JW344 isolated renderer candidate — NOT CERTIFIED

Base PR8 2677cfd45b309944288691fd67bf2655e90186fb; no change to PR8 integration branch, main, or preview.
The prior exact-head push and PR WebKit idle GPU gates failed at 40 and 38ms
vs 33.4ms, while input sample count was zero in the PR artifact. Existing
JW340 standalone shader probes showed exact pixels at five selected views
and a WebKit attached fog-day p95 54→35ms (32 intervals), but the candidate
still exceeded 33.4ms. Other shader arms had mixed/worse timing. These are
not native device or production integration certification.

Apply the existing opt-in fog-day shader only to the two actual GPU construction
paths (initial and recovery), leaving every other production option and gate
unchanged. This moves uniform day lighting calculation out of the fragment path
and bypasses fog only at proven zero haze. No altered resolution, opacity,
weather, timing samples, error checks or command authority. The new browser
regressions compare 69 static time-varying views plus 32 rotating/alternating
views, exact RGBA, static picks, fault recovery, resource disposal and caps.
Separate paired ABBA attached RAF and synchronized completion tests retain all
intervals. Full existing gameplay thresholds remain the authoritative gates.
Local strict build and 190/190 Node tests passed; new browser test syntax passes.
Real browsers unavailable locally; hosted browser results required. Candidate
must be rejected upon any pixel, recovery, gameplay, or unchanged budget failure.
Even a green isolated run is insufficient for merge; reconcile combined exact head
and native physical acceptance. Production HOLD, no deployment.
