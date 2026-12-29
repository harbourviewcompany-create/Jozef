# JW375 — shared session lifecycle and bounded host shutdown

## Evidence and scope

Exact predecessor `327607709e65b758e89cd596084fbacacbc2a269` passes hosted
native workerd push 52538724828/job 162550638970 and PR 52538740219/job
162550689735 (synthetic merge `c13da251ef078f511299ab269dfb0c5d273fa34d`).
Both initial and restart restored 1,026 events with both actor receipts and an
independent signed archive, same respective world identity, nine export pages.
Push initial/restart cold sync 14/54 ms, export 85/290 ms, 222,478 wire bytes;
PR 13/39 ms, export 96/124 ms, 222,311 bytes. Max page 25,228 bytes in both.
These are local hosted workerd/client measurements, not live resource limits.
Strict and kernel workflows passed both events; browser workflows remain
separate acceptance gates. JW373's WebKit page error and 41 ms preview p95
remain unresolved until certified; no renderer or budget changes here.

## Reproduced client defect

The browser session previously checked suspension/abort before decoding a
reply, then awaited IndexedDB queue read/finalization and unconditionally
published the view and a connected state. A lifecycle change during that await
allowed a stale poll to publish and restore readiness. The controlled IDB/XHR
boundary regression uses actual outbox, stream decoder and SQLite authority;
against exact predecessor `game/shared.ts` it fails with 3 views instead of 2.
The candidate preserves a verified receipt's durable finalization but guards
publication, readiness and SSE ownership after async work. Suspend, resume,
offline and terminal pause invalidate the active poll; reconnection must obtain
fresh authority evidence. A single HTTP polling lifecycle owns SSE reconnect;
closed source callbacks are detached and cannot schedule stale polls. Native
XHR abort/getter exceptions settle via the existing ordinary rejection channel.
This fixes the reproduced asynchronous state race, not proof that it caused
the prior WebKit engine page error. No console-error filtering or CORS change.

## Graceful host shutdown

SIGTERM/SIGINT create a drain barrier: stop pulse, archive and heartbeat
scheduling, end authenticated SSE, reject incomplete/new mutation admission,
stop accepting new HTTP connections, allow already admitted replies to finish,
and close idle connections. The HTTP drain deadline is two seconds before
forcing remaining sockets closed, then authority/device stores close and the
child IPC channel disconnects. An independently enrolled backup subprocess
may still finish under its existing timeout; this is not a guaranteed whole-
process deadline for every external filesystem or optional subprocess.
SIGKILL/machine-loss still relies on transactional persistence; do not mistake
graceful stop for crash recovery. Real subprocess test exercises two player
receipts, an incomplete command during drain, restart, explicit SIGKILL after
command acknowledgement, and another restart/duplicate. The pre-existing
browser restart test retains its final page-error assertion and explicitly uses
SIGKILL on the rapid restart/reload boundary, in addition to normal shutdown.

## Remaining evidence

Hosted exact-head Chromium/WebKit with unchanged frame gate, native iPhone
Safari, real family-save and physical key/pin custody, scheduled backup
operation, verified native resource limits, and startup optimization remain
open. No live access, schedule activation, merge, deployment or paid service.

## Reconciled predecessor browser results

Both predecessor browser runs completed. PR run 52538740215 (job
162550689850) passed 270 tests, 2 skipped; push 52538724827 (job
162550638997) passed 269, 2 skipped, 1 failure: WebKit frontier preview
p95 44 ms against 40 ms (139 samples). Both browser runs passed the two-player
host restart scenario. The earlier intermittent WebKit page-error finding
remains tracked rather than inferred resolved from these passes. The rendering
failure is outside the isolated durability correction; no budget reduction or
renderer change. A dedicated real-process stalled HTTP request regression
uses 100 Continue to prove header admission, then withholds the remaining
body and checks forced closure after the bounded drain deadline.
