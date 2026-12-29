# JW372 — independent signed archive and trusted pin custody
Operator-only offline candidate; no credentials, family data, live service,
paid provider or deployment required. Input is the existing portable .valley
export, not a live database. No historical record is pruned and no existing
rotation, authority or save-format behavior changes.

## Trust and storage
Generate an Ed25519 key pair on a trusted offline operator computer. Keep the
private key outside the project and archive/pin filesystem (mode 0600); retain
the public-key fingerprint with the independently recorded world identity.
A verifier needs only the pinned public key, not the signing key.
The archive and pin directories must already exist, be private (0700), and
reside on distinct mounted filesystems; archive must also be separate from the
source export filesystem. Distinct filesystem IDs are a minimum admission
check, not proof of independently durable physical media. Use existing
independent durable media and securely retain the latest exact pin outside both
stores. Test fixtures use temporary /dev/shm only for filesystem separation.

## Publication
The operator CLI accepts:
`node tools/trusted-world-archive.mjs publish VAULT PINS WORLD PRIVATE_KEY genesis SOURCE.valley`
Use genesis only for an intentionally new empty trusted pin journal. For any
successor, replace genesis with the exact independently recorded previous pin.
The CLI copies and verifies the source, checks ancestry against the previous
signed archive (including the retained prefix), drills restoration, and signs
a versioned manifest containing world identity, public-key fingerprint,
generation, previous manifest digest, archive SHA256, both player sequences,
clock, farm time, chronicle head and count. Archive and manifest are published
with non-overwriting hard links and directory fsync before the numbered pin.
The numbered pin is the commit point. No automatic selection of a latest
untrusted archive, no deletion or replacement of prior records. An orphan
archive/manifest after interruption is not trusted and may be safely reused
when the same bytes are retried. Crashed staging directories can be inspected
offline; no automated deletion. If interrupted after pin publication, read the
new pin independently, reconcile its authenticated ancestry to the last trusted
pin, then record it externally; do not retry using a stale predecessor.
Exact repeat of an already trusted export returns the same pin.

## Audit and restore
`node tools/trusted-world-archive.mjs audit VAULT PINS WORLD PUBLIC_KEY EXPECTED_PIN`
Verify all numbered pins and signed manifests, hash and semantically verify
every retained archive, compare successive ancestry and drill latest restore.
`node tools/trusted-world-archive.mjs restore VAULT PINS WORLD PUBLIC_KEY EXPECTED_PIN NEW.sqlite`
Re-verify custody; copy the selected authenticated archive into private
temporary staging, verify its bytes, then invoke existing isolated recovery.
Never overwrite a live family save. Keep the external expected pin and public
key in independent custody: an attacker who can roll back both storage and the
operator's trusted pin, or steal the signing key, defeats this assurance.
Content addressing and signatures detect modification; they are not physical
write-once storage, encryption, key management or backup scheduling.

Full portable archives and historical audit require operator disk/CPU/memory;
the existing portable record parser still materializes complete records.
No bounded native runtime resource or fast startup certification is claimed.
Native workerd successor test expands to a 130-command two-page export,
independent signed archive/restoration and duplicate receipt after source loss,
followed by complete runtime restart with the same world identity.

## JW374 — lost pin acknowledgement
`node tools/trusted-world-archive.mjs reconcile VAULT PINS WORLD PUBLIC_KEY PREVIOUS_PIN`

Use only the separately retained previous pin (or explicit `genesis` for an
empty custody chain). This read-only reconciliation verifies every numbered
pin, signature, archive checksum, semantic history, ancestry and restore drill.
It accepts an identical latest pin or exactly one authenticated successor whose
parent equals the supplied anchor. It refuses skipped generations, unrelated
anchors, corrupt or missing histories, and wrong keys; it fsyncs archive and pin
directories before returning the candidate. The operator must independently
retain the returned pin; this command cannot change external trust state. Do not
run concurrently with publication. An unknown multi-generation gap requires
independent investigation rather than selecting the highest on-disk pin.
Publication also now audits all previously committed generations before extending
an already trusted chain; an accepted old archive must never disappear silently.
These are offline operator workflows; full-chain verification cost grows with
retention and is not a live authority startup optimization.
