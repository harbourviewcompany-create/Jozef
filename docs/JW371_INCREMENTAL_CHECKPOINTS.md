# JW371 — authenticated resumable chronicle audit
This candidate does not alter the live world format, prune history, or authorize
skipping history checks at startup. Independent archival and native runtime
certification are mandatory before introducing a fast authority-start path.

The same incremental verifier is used by the existing full history check and
the new offline checkpoint audit. It tracks the global revision, previous
digest, monotonic clock, both player sequences, prior applied revisions and the
final receipt fingerprints. Each page has at most 256 events and advances
atomically: any invalid event leaves the prior cursor intact. An HMAC-SHA256
seal binds the exact cursor to the independently retained source SHA256, world
header checksum, target world identity, final head/actor cursors, count and
clock. The operator supplies an independent 32-byte key and trusted minimum
revision; a valid but old checkpoint cannot be distinguished from a newer
checkpoint without this independent pin. Key secrecy and external pin custody
are operational requirements, not provided by the application.

## Offline operation
Use a frozen, independently retained SQLite database copy (no WAL/shm/journal)
and its independently recorded byte SHA256. Never use the active family DB.
Set JW371_CHECKPOINT_KEY securely to a random 32-byte hex value; never commit it.

After building, run:
`node tools/verify-history-checkpoint.mjs FROZEN.sqlite SOURCE_SHA256 NEW.json - 0 16`

On later invocations supply the preceding checkpoint instead of '-' and the
last independently recorded revision as the minimum. Use a new output filename.
The last argument is 1–64 pages per invocation. The tool rehashes the complete
source before and after each invocation, rejecting changes; the file hash pass
is O(n) I/O but the semantic verification work is bounded. It publishes only
after validation and uses an exclusive hard link with directory fsync; it will
not replace an old checkpoint. The complete result is chronicle evidence only,
not a full world snapshot/terrain or restoration certificate. A world with no
chronicle uses the existing genesis validation path.

## Native runtime check
A separate push/PR workflow runs pinned Wrangler 4.177.0 in local-only mode
and a unique disposable state directory. It uses only loopback with a freshly
generated synthetic setup code. It exercises both players, invite single use,
accepted/duplicate receipts, owner export, explicit revocation and persistence
across a complete runtime restart. No remote bindings, deploy, or live data.
The execution sandbox blocked local Wrangler network-interface enumeration
(uv_interface_addresses, error 1); hosted evidence remains required.

Next: independent archival manifest and rollback-resistant trusted pin; real
restoration verification and resource measurements; only then design a bounded
authority-start path with a post-checkpoint suffix and an explicit historical
scrub policy. Do not misrepresent an authenticated cursor as proof that mutable
records in a live database remain unmodified.
