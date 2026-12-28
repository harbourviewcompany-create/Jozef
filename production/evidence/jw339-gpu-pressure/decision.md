# JW339 — independent exact-state GPU candidate; NOT certified
Parent PR6 exact 92ab6d139b5ff26796058fc39755489cc2efae4e, base main
61d59c95257b862edd2603578142b05ed9a9bb63; PR synthetic checkout
96fe0093fa9a7a7da4671ae1c2c1f04a42a241ff same tree
7b80d6ac8abd1ea70453ce9de08c64fea0e78d9d.

Final exact head 4/6: strict and kernel pass both events; browser
52194820626 push and 52194826259 PR each 233 pass, 1 fail, 2 skip.
WebKit Canvas 30/59 push and 29/49 PR PASS unchanged; GPU 38/42
push and 35/48 PR FAIL p95. Artifact SHA256 verified: push 18010496389
8bc1ab381e9e76c41730a340831b420fc404baeec919ab61895a5f29f7615f04;
PR 18010186938 9d0e75fcc194108fefad7593178186ca0e3f95ea9b9c06a5de3929efed200cbd.
Selected raw hosted reports retained; full original ZIPs remain at run artifacts.

Independent candidate: omit redundant color clear solely in the already
proved depth-prefix path (opaque geometry writes each non-clear-depth
sample, full sky triangle fills clear-depth samples). Unsafe prefix
falls back exactly. Cache the surface program's identical cut/rotation/
offset uniform values, invalidate on submission error. No changed
shader math, geometry, draw order, cadence, resolution or limits.
163/163 unit pass; 6/6 paired browsers (30 exact RGBA and picking
comparisons), 2/2 injected interruption, wet/edited/reduced/oriented
recovery tests, equivalent bytes/index counts and zero owned leaks.
Driver uniform calls 834→279 in the paired run. WebKit isolated
depth-only p95/p99 73/73→44/47, uniform 64/235→41/61, combined
33/37→35/35. Chromium varied; not stable universal gate compliance.

Full unchanged local gates 2/12. The initial local test shell exited
on the failed test command before copying original raw reports; the full
test output (including failing budget values) is retained, not fabricated.
Separate recorded GPU repeat 0/4, WPE 80/123 and 137/185, Chromium
33.40000000000009/66.70000000000005 and 100/133.4. Aggregate host
CPU steal 20.8–31.5%; neither isolated compositor duration nor causation.
Runner boundary reporter preserved separately; no performance gate changes.
Worker WebGL2 transferred OffscreenCanvas is supported by Chromium,
not pinned WebKit (null GPU context); do not treat it as a viable
cross-browser correction. The proxy does not test physical iPhone.

Candidate only for hosted verification. Do NOT modify PR6 or integrate
unless independently verified; no rerun-to-green substitution, no
merge/deploy, no loosening budget or native acceptance claim. Preserve
both failing final head browser results. Production HOLD.
