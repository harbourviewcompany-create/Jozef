#!/usr/bin/env bash
# Export the cloud world, encrypt it, then restore the encrypted copy to prove it works.
set -euo pipefail
out=${1:?output directory}
: "${VALLEY_URL:?set VALLEY_URL}" "${VALLEY_SETUP_CODE:?set VALLEY_SETUP_CODE}" "${BACKUP_PASSPHRASE:?set BACKUP_PASSPHRASE}"
[ "${#BACKUP_PASSPHRASE}" -ge 20 ] || { echo "Passphrase must be 20+ characters" >&2; exit 1; }
umask 077
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$out"
# An export aborts if someone plays while it runs, so retry.
for try in 1 2 3; do
  node tools/cloud-export.mjs "$VALLEY_URL" "$work/world.valley" && break
  [ "$try" -lt 3 ] || exit 1
  sleep "${RETRY_SECONDS:-60}"
done
file="$out/family-$(date -u +%Y%m%dT%H%M%SZ).valley.gpg"
crypt() { gpg --batch --quiet --pinentry-mode loopback --passphrase-fd 3 "$@" 3<<<"$BACKUP_PASSPHRASE"; }
crypt --symmetric --cipher-algo AES256 -o "$file" "$work/world.valley"
crypt --decrypt -o "$work/check.valley" "$file"
node tools/backup-drill.mjs "$work/check.valley"
