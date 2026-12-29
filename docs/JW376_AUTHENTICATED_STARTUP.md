# JW376 — authenticated exact-image startup admission

The independently signed archive and full semantic verifier remain authoritative.
The optional Node admission path is not a mutable-prefix shortcut. It accepts
only the complete byte-identical SQLite image independently audited by an
operator. Full SQLite integrity, terrain, actor receipt and chronicle checks
run before an offline Ed25519 signature is issued. The signer independently
supplies the expected source SHA256 and world identity. A new exact image
proof is bound to the format/domain and world. Retain the returned proof pin
and public key independently from the database and signer private key.

At startup, the existing single-writer application lease is acquired before
admission. The public signature and externally retained proof pin are checked;
the exact file is hashed in 1 MiB reads; symlinks, hard links, WAL/SHM/journal
sidecars, changed byte hash, changed inode/metadata and wrong worlds fail closed.
Read-only header and full terrain validation still run. Only the already proven
image's expensive SQLite integrity check and semantic chronicle scan may be
skipped. The current device guard is still consulted. This is O(n) I/O, not O(1),
assumes private local filesystem and no hostile OS-level writer, and is not
proof of physical custody. Default admission always performs the full scan.
Any mismatch rejects explicitly configured admission; no silent fallback or
re-signing. A changed world needs a fresh full validation or removal of the
optional configuration for ordinary full verification. Never use an old proof
for an active database, and never assume a signed older image is the latest
without an independently trusted current pin.

## Operator workflow (not activated)

On a separately retained journal-free SQLite copy including its `.id` file:

```
node tools/attest-authority-image.mjs FROZEN.sqlite WORLD SOURCE_SHA256 PRIVATE_KEY NEW_PROOF.json
```

The private key is never copied to the host. On a new, isolated exact image
only, configure all three host environment values `VALLEY_STARTUP_PROOF`,
`VALLEY_STARTUP_PUBLIC_KEY`, `VALLEY_STARTUP_PIN`. Partial configuration fails.
The host default and Cloudflare Durable Object startup remain full-validation;
Cloudflare's filesystem adapter explicitly rejects physical image proof calls.
There is no Cloudflare mutable-suffix acceleration or deployed configuration.

## Verification and performance evidence

Synthetic 500,000 chronicle test: full open/sync 5121 ms, authenticated
exact-image open/sync 137 ms (focused run); integrated repeat 4974/219 ms.
Neither includes offline signing cost, which requires full scan. Wrong pin/key,
modified chronicle and journal file rejected; full legacy validation rejects
corrupt history. CLI/actual Node host integration passes. Route-model Cloud
certification remains full-verification; native successor CI needed.

## WebKit performance investigation

Retrieved predecessor push artifact 18153985296, verified SHA256
3c68dcd12a67c7c66d76c829332bd496c6466038c5de038005b6e51589b4550e.
Actual gameplay p95/p99 44/59 ms (139 frames), simulation p95 0 ms,
walking draw-submission p95 4 ms, 76 draws, 5 draw calls, 36,936 submitted
indices, resource peak 4,823,832 B. Separate phase diagnostic (reference,
not identical production options): attached p95 28 ms vs detached 17 ms,
full finish p95 7 ms vs discard 2 ms, GPU query unavailable. These indicate
presentation pressure but cannot isolate compositor or GPU execution. Flat
material changes sampled pixels; fog/day alternatives have no consistent
cross-engine win. Do not promote an unproven shader, lower quality, filter
samples or change budgets. Rendering defect remains open.

Owner subsequently prioritized gameplay development rather than requesting
files or physical-device testing now. Actual family-save recovery, independent
custody, real schedule and two-physical-iPhone acceptance remain deferred gates,
not fabricated passes or blockers to continued development. No merge/deploy.
