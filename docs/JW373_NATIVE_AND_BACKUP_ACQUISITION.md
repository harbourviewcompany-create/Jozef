# JW373 / JW374 — native history and independent backup acquisition

## Verified baseline

JW372 predecessor `3121143891097b3982f4b01c3436d3c7f384b252` passed
native workerd push run 52529701867 (job 162519692586) and PR run
52529708232 (job 162519714705, synthetic merge ca82043). Logs report 130
retained commands, same world identity across restart, independent signed
restore and duplicate receipt. This is isolated local workerd in hosted CI,
not a live Cloudflare deployment or physical family-save recovery.

## Successor

JW373 extends both initial and restarted native smoke to 1,025 accepted
commands, at least nine history pages, bounded acquisition, independently
signed restoration after removing the acquisition source, duplicate receipt,
world identity and actor revocation. It reports cold sync and export latency,
page count, total response bytes and maximum response bytes. These client-side
measurements are not native memory, CPU, or production resource guarantees.

JW374 begins the independent acquisition pipeline. `cloud-backup.ts` uses
an exact HTTPS origin, no redirects, a 30-second timeout per request, pinned
snapshot pagination and a final manifest comparison. Fixed history/terrain
page sizes are 128/16. Limits: 4 MiB per response, 128 MiB total wire-body
bytes, 1,000,000 history events, 100,000 terrain rows; these are acquisition
admission ceilings, not guarantees that every world fits or that Node memory
is bounded to the wire size. Reject partial, out-of-order, changed or invalid
exports. Complete portable verification is required before publication.

The acquisition spool is a dedicated private directory (0700), on a trusted
operator computer, with an explicit expected world identity and disk capacity
in bytes. Publication uses exclusive temporary creation, fsync, a content-
addressed exclusive hard link and directory fsync. An identical export is
idempotent; capacity exhaustion fails closed, never deletes older exports.
Concurrent acquisition is excluded by `.acquiring`. After abrupt interruption,
inspect any lock or pending file manually before resuming; never automatically
remove uncertain historical material. Existing committed exports are retained.
The operation requires a trusted local filesystem with directory fsync and
hard-link support; it is not designed to defeat a privileged local attacker.

After `npm run build` on an operator-controlled computer:

```
node tools/cloud-backup-acquire.mjs https://YOUR-PRIVATE-ORIGIN EXPECTED_WORLD /private/spool CAPACITY_BYTES
```

Provide `VALLEY_SETUP_CODE` privately in the operator process environment;
never store it in Git, CI artifacts, command-line arguments or the spool.
This opt-in one-shot can be used by an existing local scheduler; no schedule,
credentials, real-world access or paid service is provisioned by this PR.
The setup code is privileged. Keep this computer separate from independent
signing key custody. Transfer verified acquired files to the offline JW372
vault for signed admission, independently retain the latest trusted pin, and
verify restoration into a new destination. A queued export is not yet an
independently authenticated backup. See `JW372_TRUSTED_ARCHIVES.md`.

## Remaining gates

Successor exact-head hosted runs, native resource scaling, real-world isolated
recovery with owner authorization, actual independently retained pins/keys,
automated backup operation and recovery drill, and bounded startup
acceleration. Never shorten historical saves or replace trusted state with an
unverified snapshot. No merge/deploy, no changes to PR9/JW360/JW361.

## JW374 successor evidence and integrity hardening

Exact predecessor fadbecb9ce4c52f3707f54492aa4880c4c8e85d7: both hosted
native workerd jobs passed 1,025 commands, nine history pages, independently
signed restoration and identical world identity after restart. Push run
52533969259/job 162534326036 reported initial/restart cold sync 16/27 ms,
export 132/104 ms, 221,765 bytes total and 25,228 bytes max response.
PR run 52533975792/job 162534348107 (synthetic merge 656680b) reported
10/27 ms, 80/82 ms, 221,625 bytes and same maximum. Push types/kernel/browser
and PR types/kernel passed; PR browser run 52533975769 failed (268 passed,
2 skipped, 2 failed): WebKit cooperation page error on /sync during host
restart and GPU preview p95 41 ms against 40 ms. This remains an OPEN gate;
no assertion filtering, threshold adjustment or renderer modification.

The acquisition spool validates hashes of every retained file before any
remote request, including old files not matching the next export; a corrupt
entry fails closed and is preserved for review. Offline publication validates
all committed history before extending it. `reconcile` recovers a lost signed
pin acknowledgement using the external prior anchor (see JW372 guide).
Native successor tests 1,026 events including a discarded P1 receipt followed
by P2 progression and both players' exact receipt retries after restore and
restart. Local Cloud route-model integration exercises the same sequence;
actual successor hosted native evidence remains pending.
