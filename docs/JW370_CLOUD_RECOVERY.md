# JW370 owner recovery (development candidate, not deployed)
The Cloudflare worker uses one durable family world. Keep the owner setup code
high entropy (at least 16 characters; prefer a securely generated 32-byte secret).
Do not commit or share it. The existing production HOLD remains.

The candidate /setup page can issue a fresh 15-minute one-time invite for one
player or revoke that player's current session and outstanding invite. A fresh
invite disables that player's old deterministic invite, but does not sign out
the current device until successful pairing. Revoke explicitly if a session is
compromised. Six wrong guesses lock setup attempts for five minutes globally.
Cloudflare sessions last 180 days and refresh on authenticated sync at most once
per day. Existing unexpired sessions are extended on the next sync; expired
sessions need an owner-issued invite. Node host behaviour is unchanged.

## Manual owner export (candidate only)
The existing Node portable backup format is supported by the paginated Cloud
export. The operator must use an authorized, trusted computer; do not run against
a live deployment until this candidate is authorized and certified.

1. Stop active gameplay and let shared activity settle; any checkpoint change
   during export aborts the operation. Never overwrite an existing backup.
2. Build the checkout using the pinned package dependencies and Node 22.13+.
3. Set VALLEY_SETUP_CODE securely in the operator shell environment (not in
   command history or source), then run:
   `node tools/cloud-export.mjs https://YOUR-EXACT-ORIGIN /secure/path/family.valley`
4. Export requests are same-origin owner-code authenticated. The CLI receives
   a pinned manifest, 128 history rows or 16 terrain chunks per page, checks
   cursor/count consistency and validates all hashes and actor receipts before
   publishing the existing portable record. It does not include session tokens.
   Store the result securely and retain independent copies; it is private family data.
5. In an isolated Node restore destination, call the existing server/world
   recover function with the archive's independently recorded world ID. Run
   verifiedRecord, openAuthority and compare world identity, actor sequences,
   terrain, inventory and original receipt retry before using the recovered world.
   Never restore over the live Cloudflare object; Cloud-to-Cloud restoration
   is an open gate. Large exports require sufficient trusted computer memory;
   the cloud endpoint is paginated but the CLI assembles a complete archive.

Synthetic route-model export/restore passed. Native Cloudflare runtime, storage
integrity semantics, actual family-save export, automated independent backup,
native iPhone and production certification remain OPEN. No R2 binding or
recurring infrastructure is introduced.

## Restoring a backup to Cloudflare
This replaces the live world. Take a fresh export first and ask players to close the game.

1. `gpg --decrypt family-DATE.valley.gpg > family.valley`
2. `npm ci && npm run build`
3. With `VALLEY_SETUP_CODE` set: `node tools/cloud-restore.mjs https://YOUR-ORIGIN family.valley --replace`
4. Players reload. Delete the decrypted file.

## Solo save files
Solo **Export save** downloads the current physical snapshot. Import accepts
only the selected Valley geography and requires a verified, idle journal.
An accepted import atomically initializes a new journal base and increments
the persistent sequence, preserving the last displaced committed checkpoint
in a separate checksummed recovery record. The paused menu offers **Export
pre-import save** after that record has been verified. Subsequent ordinary
autosaves do not rotate this recovery record; another explicit import replaces
it. Keep independent downloaded copies if more than one recovery point is
needed. The recovery record is local browser storage, not a remote backup.
