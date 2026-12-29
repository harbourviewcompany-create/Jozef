# JW370 — World Durability, Recovery & Multiplayer Reliability
Owner-authorized isolated development; production HOLD. Baseline main
db16d2014a51b8c8c55adedec348e8f2eef9d3df (merge PR11). Claude report dated
2026-12-28, attachment SHA-256 3a3fc58601960d00b3fcb620d8e29a0d8920ce17472100556f0e79539dccfb18.
Read-only baseline build and npm test: 223/223. The audit is not a release
certificate. No live family world, deployment, secrets or other PRs accessed.

| ID / severity | Independently verified baseline evidence | Candidate status / exit evidence |
|---|---|---|
| JW370-001 critical | Cloud setup HMAC per actor, devices.used permanent; 30-day TTL and final-week renewal | Fresh random per-actor hashed 15-minute invite, legacy link disabled on first issuance, replaces selected session only when paired. Cloud 180-day TTL, refresh at most daily; expired/revoked tokens refuse renewal. SQLite route-model tests pass; native iPhone pending. |
| JW370-002 critical | world.checked loads all chronicle rows and events; no deletion. This is full chain validation, not simulation replay. | Startup/identify verify every event in 256-row ordered keyset pages; full export retains legacy format. 500k synthetic persisted events reopen, mid-page corruption rejected, all rows retained. Node RSS remains above 128 MiB including fixture/SQLite; no native resource claim. O(n) validation and stored history still OPEN; design authenticated incremental checkpoints and independently verified archival before any pruning. |
| JW370-003 critical | Node rotation exists; Cloud worker lacks export and scheduled backups | Owner-only read-only export-start/page routes pin to world checksum; bounded SQL pages, abort on changed state; offline CLI verifies complete portable record then publishes without overwriting. Model export 130 commands in two pages and independent Node restore/retry pass. Live backup, Cloud restore procedure, automated independent backup and capacity certification OPEN. No R2 or paid service enrolled. |
| JW370-004 high | Solo saves are browser-local, no save export/import UI found | OPEN; coordinate separate client changes with gameplay PR; require verified recovery without save overwrite. |
| JW370-005 high | Cloud SQL/fs adapters and worker lack runtime-specific tests; integrity PRAGMA shim returns fabricated ok | Actual Worker route model via Node SQLite + real transaction rollback plus 3 route tests; native Wrangler/workerd integration and storage integrity semantics OPEN; do not treat shim as native integrity proof. |
| JW370-006 high | Setup code change does not delete device sessions | Explicit per-player revocation and invite cancellation, active streams checked immediately. Tests preserve other player's session. Code rotation is deliberately separate from revocation. |
| JW370-007 high | No setup guess limit | Persistent global 6 failures/5-minute window; owner-authenticated action clears counter, sixth failure denies subsequent attempts; restart/expiry tested. Shared rate limit can temporarily deny legitimate operator; stronger abuse resistance OPEN. Use high entropy setup code. |
| JW370-008 high | No service worker/manifest in baseline tree | OPEN; requires versioned static cache + strict isolation of private API responses and safe offline outbox reconciliation. |
| JW370-009 high | Home Screen Safari sharing not tested | OPEN; two physical iPhones with Home Screen, expiry, re-pairing, network interruption and historical recovery. |
| JW370-010 medium | No tracked package-lock; install workflow uses npm install | Candidate lockfile for exact existing versions; offline clean install unavailable (ENOTCACHED). CI migration to npm ci requires verified clean install; OPEN. |
| JW370-011 medium | Static assets bypass API reply headers | Cloud prepare copies _headers for static assets. Local staged file verified; actual response headers require native Workers/production-like test. |
| JW370-012 medium | README lacks Cloudflare operations; production HOLD is valid and remains mandatory | Document owner recovery and export in docs/JW370_CLOUD_RECOVERY.md, link README. |
| JW370-013 medium | Dense source/repository evidence footprint | Maintainability concern; no indiscriminate cleanup or history deletion. OPEN. |
| JW370-014 high/privacy decision | Repo metadata reports public visibility | Owner decision required to make private; no setting change. |
| JW370-015 high/release | Main push browser 52442184051 failure; latest main browser 52444721636 in progress at inspection; strict 52444721655 and kernel 52444721709 success | Six final candidate exact-head workflows and independent device evidence required. No broad rendering changes. |
| JW370-016 medium/gameplay | Claude sampled marker/3D view only | Not reproduced locally; refer independent gameplay track without changing PR9/JW360/JW361. |
| JW370-017 informational | Claude reported history secret scan and phone-sized Chromium | Not independently replicated; no claim of secret scan or physical testing. |

## Dependency order
1. Establish independent portable backup + restoration path with existing format.
   Do not change live world before verified, separately retained export.
2. Fresh invite/revoke and rate limit: certify native DO + two physical devices.
3. Design authenticated checkpoint and historical archive: no row deletion or
   skipped validation without independently durable archive + lineage proof;
   500k/1m bounded cold-start CPU/memory and interruption/concurrency tests.
4. Scheduled backups, capacity and Cloud-to-Cloud isolated restore without
   paid plan or overwriting existing family save; identify independent destination.
5. Solo export/import, offline cache and synchronization, native Home Screen
   access; coordinate disjoint gameplay write surface.
6. Exact-head CI, native device/endurance, historical restore and owner approval.

Do not merge or deploy. No production activation or changes to PR9/JW360/JW361.

Final local candidate verification: strict TypeScript, boundaries and build,
227/227 npm test (18.136s); simulated 500k authority open + sync 2.633s,
157 MiB process RSS including fixture and SQLite. Focused run with V8
--max-old-space-size=64 passed (2.566s open+sync, RSS 141 MiB; earlier
candidate). These figures are not Cloudflare memory/CPU acceptance.
Cloud prepare and exact static headers copy verified; node --check Worker,
export endpoint and CLI pass. Fresh offline npm ci failed ENOTCACHED
(undici-types), so CI install migration deferred. No local Playwright
executables or native runtime; hosted push/PR workflows required.

## JW371 successor
Prior PR12 exact head 81fe097cb65c60532dfc188bcde0989c431de86d:
push types 52445720744, kernel 52445720772, browser 52445720730;
PR types 52445724298, kernel 52445724252, browser 52445724216: all success.
Main remains db16d2014a51b8c8c55adedec348e8f2eef9d3df.
JW371-001: shared incremental history cursor and independent HMAC-sealed
offline checkpoint audit, bounded 256-event atomic pages, same-target binding,
trusted minimum revision, immutable publication and source hash verification.
Focused tests reject wrong keys, tampering, target changes, rollback, malformed
pages and source mutation; interruption resumes an earlier checkpoint.
No authority startup shortcut, no archive pruning, no save format change.
JW371-002: Wrangler 4.177.0 installed in isolated scratch; custom build passes,
local bindings selected, then sandbox uv_interface_addresses error 1 blocks
runtime listening. Added independent local-only hosted native smoke workflow
with isolated pinned Wrangler, synthetic setup secret, disposable persistent
state and restart/receipt/export checks. Native execution is OPEN until evidence
passes. It is additional to the six existing workflows.
See docs/JW371_INCREMENTAL_CHECKPOINTS.md. No deployment, live data, paid
services or edits to unrelated PRs.

Final local successor: npm test 231/231 (19.002s), strict TypeScript,
build and boundary checks; 500k retained persisted reopen+sync 3546ms,
158 MiB process RSS. Independent clean npm ci passed in scratch (6 packages).
Synthetic million-event semantic verification, 256/page, HMAC seal and
reopen every page: 8140ms, sampled heap 91 MiB, final RSS 210 MiB
(Node --max-old-space-size=64; not a hard total-memory cap). Repro:
node --max-old-space-size=64 tools/jw371-history-stress.mjs.
Not Cloudflare resource certification and not 1m persisted world recovery.
Final successor hosted 6+2 workflows pending.

## JW372 — independent signed archival successor
JW371 exact predecessor 830bc0b0bc1a061d2b7655edf080c93a6f459bf4:
push native 52527794508/job 162513191538 and PR native 52527808585/job
162513240018 succeeded. Logs show local workerd initial/restart same world
identity, one accepted event, verified export and duplicate retry. PR checkout
synthetic merge a0fc91f with main db16d20. Push types 52527794403/kernel
52527794525 and PR types 52527808482/kernel 52527808433 successful; browser
52527794485 and 52527808425 still running at inspection. No failure observed.
JW372-001: independent Ed25519 manifest authenticates archive bytes, world,
generation, parent, both actor counters, head and chronology. Separate private
archive + numbered pin filesystems, explicitly supplied external expected pin;
exclusive link/fsync publication and all-generation verification. No history
deletion; legacy-style truncation of an already pinned prefix rejected.
JW372-002: independent offline operator audit/restore CLI; isolated source
loss and restore preserving command receipt; wrong key/world, tampered bytes,
missing pins, rollback, forks, SIGKILL before/after pin publication tested.
JW372-003: native hosted smoke expanded to 130 accepted commands, two-page
portable export, signed independent archive/restore after source removal,
duplicate receipt and full runtime restart. New exact-head results pending.
See docs/JW372_TRUSTED_ARCHIVES.md. Temporary separate filesystem demonstrates
admission not durable physical custody. External expected pin/key retention,
automated independent backup schedule, actual family-save/live Cloud restore,
bounded native resource evidence and startup acceleration remain OPEN.
No paid infrastructure, merge, deployment, historical deletion or PR9/JW360/JW361 changes.
Final JW372 local candidate: 236/236 npm test (18.695s); strict build and
boundaries pass; five trusted-archive regression cases pass including actual
SIGKILL at pin link boundaries and shortened valid chronicle rejection.
Existing 500k SQLite reopen remains passing (3286ms / 159 MiB process RSS),
not a native resource certificate. Native smoke and operator CLI syntax pass;
expanded hosted runtime and browser evidence required on final successor.

## JW373 / JW374 — native scaling and bounded backup acquisition
JW372 exact head 3121143891097b3982f4b01c3436d3c7f384b252: native push
52529701867/job 162519692586 and PR 52529708232/job 162519714705 pass;
PR synthetic merge ca82043. Logs confirm 130 retained commands, verified
signed independent restore and identical world across restart. Push strict
52529701843/kernel 52529701889/browser 52529701872 succeed; PR strict
52529708182/kernel 52529708362 succeed; PR browser 52529708224 last observed
in progress. JW373-001 extends synthetic workerd test to 1,025 commands and
client latency/byte/page metrics on initial and restart; hosted successor OPEN.
JW374-001 implements bounded HTTPS acquisition with snapshot pin/world
validation, full portable verification, independent unsigned spool, exclusive
publication, disk capacity and no pruning. JW374-002 tests reject corrupt,
partial, out-of-order, changed or oversized responses, wrong world, overlap,
crash residue, exhausted capacity and changed existing file. Local 240/240
(17.985s), strict TS/build/boundaries, four focused acquisition cases and
all three operator/native script syntax checks pass; 500k SQLite retained
reopen+sync 2177ms / 159 MiB RSS. Not native resource certification.
See docs/JW373_NATIVE_AND_BACKUP_ACQUISITION.md. Real scheduled execution,
independent physical key/pin custody, actual family save recovery, successor
hosted CI, native scaling and safe authority startup acceleration remain OPEN.
No live credentials, recurring expenditure, historical pruning, deployment,
merge or unrelated branch changes.

## JW374 — independently anchored acknowledgement recovery / multiplayer
Predecessor fadbecb9ce4c52f3707f54492aa4880c4c8e85d7: 7/8 hosted workflows.
Native push 52533969259/job 162534326036 and PR 52533975792/job 162534348107
passed 1025 retained commands, nine pages, verified signed restore and same
world on restart. PR synthetic merge 656680b4d25b8ea0abe9cbe5e08365aaea913af8.
Push strict 52533969272/kernel 52533969190/browser 52533969198 pass, PR strict
52533975952/kernel 52533975775 pass. PR browser 52533975769/job 162534347757
failed 2 (268 passed, 2 skipped): WebKit cooperation page error `/sync due to
access control checks` at final no-page-error assertion, revisions converged;
GPU preview p95 41 ms vs 40 ms (146 frames). Both defects OPEN, no retry to
green, no thresholds or unrelated renderer changes. See JW373 guide.
JW374-003: signed publication may commit before external pin acknowledgement;
implemented offline one-step reconciliation using the independently retained
prior pin, full lineage/archive/restore audit, directory fsync and no automatic
trust-state update. Tests include actual SIGKILL after pin link, wrong anchor,
wrong key, skipped generation, missing pin and historical bytes corruption.
JW374-004: verify every previously committed archive before extending chain;
validate all content-addressed spool entries before contacting remote. Retain
corrupt files for operator investigation. No pruning/auto-signing.
JW374-005: route model proves 1025 P1 commands then lost P1 receipt, P2 advances,
restart, both exact duplicates and 1026 unchanged chronicle rows. Hosted native
smoke expanded to same sequence, detached signed restore/dual receipt; results
pending. No live access, schedule activation, spending, merge or deployment.

Final local successor: 243/243 npm test (17.935s), strict TypeScript,
build/boundaries and operator/native syntax checks passed; 500k retained
SQLite history reopen+sync 2308ms / 156 MiB RSS (not native).

## JW375 — session lifecycle / controlled shutdown
Exact predecessor 327607709e65b758e89cd596084fbacacbc2a269 native push
52538724828/job 162550638970 and PR 52538740219/job 162550689735 passed
1026 retained events, both actor duplicate receipts after independent signed
restore and workerd restart, nine export pages; PR synthetic merge c13da251.
Push strict 52538724850/kernel 52538724833, PR strict 52538740577/kernel
52538740273 pass. Browser 52538724827/52538740215 pending at inspection.
JW375-001: exact predecessor client defect reproduced by controlled async
IDB/XHR test (3 view publications vs expected 2 during suspension). Guard
post-finalization lifecycle, clear readiness and invalidate cursor on suspend,
abort on terminal pause, reconnect from fresh reply. Single SSE owner, detach
stale callbacks, close failed stream; guard native XHR getter/abort exceptions.
JW375-002: Node host graceful SIGTERM/SIGINT drain, 2s HTTP deadline and
mutation admission fence after incomplete request body; close authority and
device stores, retain SIGKILL durability. Real process test validates both
players, partial command denied, exact receipt retry and hard kill/restart.
Browser test preserves original final page-error assertion and explicitly
retains abrupt SIGKILL/reload as well as normal shutdown/restart. Prior WebKit
page-error and preview p95 defect OPEN, no renderer, thresholds or CORS policy
changes. See docs/JW375_SESSION_LIFECYCLE.md. No live access, scheduling,
merge/deployment, paid services, history deletion or unrelated-PR changes.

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

## JW376 — exact-image admission and evidence reconciliation
Predecessor 9990c63be0c8937cc275646f7ce1cf1e68440922 native push 52578141932
(job 162687680524) and PR 52578150637 (job 162687707758, synthetic merge
6033111c765780a0cd02bb6781e6e0775dcc3deb) passed dual receipt/1026 retained
commands, independent signed restore and restart. Push strict 52578141897 /
kernel 52578141882 and PR strict 52578150851 / kernel 52578150690 passed;
browser runs 52578141855/52578150780 in progress at inspection.
JW376-001: Node exact SQLite image signed only after full offline audit;
verify externally retained pin/signature, whole-file SHA256 and identity under
existing authority lease, retain header/terrain checks and device guard. No
mutable history prefix shortcut; normal and Cloudflare startup unchanged.
Adversarial tamper, stale/wrong pin/key, journal, and corrupt historical audit
rejection; 500k synthetic full vs proof 5121/137ms, integrated 4974/219ms.
Offline CLI and actual opt-in Node host integration pass. No live keys or
configuration activated. Initial Cloud route-model failed due missing fs alias
exports; corrected to fail closed for physical file proof calls, route tests pass.
JW376-002: previous 44/40ms performance defect remains OPEN; verified artifact
18153985296 SHA256 3c68dcd12a67c7c66d76c829332bd496c6466038c5de038005b6e51589b4550e.
Frame 44/59, simulation 0ms, submit p95 4ms; reference phase attached 28 vs
detached 17ms, full finish 7 vs discard 2ms, no GPU timer. No proven renderer
correction, budget/sample alteration or changes to other branches.
Owner deferred actual family backup and physical iPhone test logistics in
favor of development; keep open gates (no actual live restore, backup schedule,
independent physical custody, native devices or production certification).
See docs/JW376_AUTHENTICATED_STARTUP.md. No merge/deployment/spending.
Final local candidate: 249/249 npm test (19.450s), strict build/boundaries; 500k synthetic full 4889ms vs exact proof 224ms, RSS 159MiB. Actual host CLI test passed. Hosted successor certification remains required.

## JW377 — walking presentation and save-feedback pacing
Base 1f0ab4a09cfc02b46047059a6a563848960ef25b: all eight workflows passed
(push native 52580277439, kernel 52580277222, strict 52580277250, browser
52580277210; PR native 52580286346, kernel 52580286258, strict 52580286291,
browser 52580286409). Browser evidence archives 18171476713 and 18171450535
verified SHA256 against GitHub. WebKit frontier push p95/p99 34/37ms (156
samples), PR 26/31ms (175); both preview pass. Chromium PR p99 83.3ms
(preview pass, production fail); WebKit push production p95 fails 33.4ms.
The older 44ms miss was not reproduced by these runs; variability remains OPEN.
JW377-001 reproduced both new timing regressions against exact base motion:
cubic per-step ground displacement front-loads movement, and stale sampled
origins cause cadence-dependent lag. Linear flat travel uses canonical interval
and receipt-time continuation; climbs/vertical easing, heading, reduced motion,
block/collision authority and receipt-only visibility retained.
JW377-002 routine movement no longer repeatedly displays Saving or forces
offsetWidth layout; identical status/HUD text is not rewritten. Manual and
nonmovement feedback, storage failures and durable save/retry logic retained.
Pending admission only redraws if the selected snapshot differs; committed
publication still invalidates. Explicit batch state (pending/saved/failed)
strengthens browser durability assertions; added real browser five-receipt
status MutationObserver and reload test. No persistence schema/authority change.
Local 251/251 npm test (18.731s), strict build/boundaries; exact base fails
both new regression tests, candidate passes; browser syntax checks pass.
Hosted successor results and real iPhone performance are OPEN; no physical
device/file logistics requested. No unrelated PR changes, merge, deploy or cost.
