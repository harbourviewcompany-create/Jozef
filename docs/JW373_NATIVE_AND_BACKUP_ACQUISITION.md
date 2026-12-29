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
