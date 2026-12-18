# First Light • private test build

Use a clean checkout, Node 22.13+ with node:sqlite and OpenSSL for the TLS test. Run npm install, npm test, npx playwright install chromium webkit and npm run test:browser. The compiled server is in .typed-build/server. Only the Node host serves shared play. npm start remains a solo preview.

## Preserve the world first

Run npm run build before these commands. Use a private storage directory outside the source tree, configured through VALLEY_DIR. The commands below assume that variable is set. Store the world identifier printed at initialization separately.

- Only for a deliberate new world, run `node .typed-build/server/preserve.js init "$VALLEY_DIR/shared.sqlite"`. The host refuses to create a world on its own.
- For a pre-pin test world, stop the host, preserve an offline copy and run `node .typed-build/server/preserve.js inspect "$VALLEY_DIR/shared.sqlite"`. Confirm the expected identity from an independent record before running `node .typed-build/server/preserve.js pin "$VALLEY_DIR/shared.sqlite" "$WORLD_ID"`. Never pin an unexpected replacement.
- Run `node .typed-build/server/preserve.js backup "$VALLEY_DIR/shared.sqlite" "$ARCHIVE"` with a fresh private destination. Archives contain the complete current shared simulation and command cursors. They exclude pairing credentials and historical solo saves.
- Rehearse recovery with `node .typed-build/server/preserve.js restore "$ARCHIVE" "$FRESH_DIR/shared.sqlite" "$WORLD_ID"`. Create the empty directory first. Test in isolation with new pairing secrets. Compare inventory, terrain, beacon, revision and sequence before switching any client. Stop both hosts before switching directories. Keep the original directory intact for rollback. Never run two serving hosts for one world.
- Startup and five-minute checks rotate 12 verified archives per world under VALLEY_BACKUPS or the local backups directory. Each five-minute bucket has one slot. This does not protect against disk loss unless an independent destination is configured. Monitor stderr and keep separately retained off-device snapshots. The identity pin detects replacement with a different world, not rollback to an older snapshot of the same world. A restored snapshot can lose subsequent edits. Reconcile outstanding intents before reconnecting.

## Pairing

Provision VALLEY_P1 and VALLEY_P2 with different private 32-byte random hex strings from a secure source. Never commit them. Use npm run coop. The default is loopback HTTP for tests. For private HTTPS set VALLEY_BIND to the private interface, PORT to the listening port, VALLEY_ORIGIN to the exact HTTPS origin including any nondefault port, VALLEY_CERT to a trusted full-chain certificate and VALLEY_KEY to its private key file. Keep these outside the served tree. Do not forward a public port. Limit access to a trusted private network.

Open the configured origin followed by /shared# and the intended player's one-use secret on each device. Secrets are removed from the address bar. A new successful pairing replaces that player's prior token. To revoke, run `node .typed-build/server/preserve.js revoke "$VALLEY_DIR/devices.sqlite" p1` or use p2. Keep devices.sqlite private and persistent. Supply a fresh invitation after expiry, revocation or a lost pairing response. Rotate both invitations after restoring a world into a fresh directory. A missing device database cannot validate previous sessions.

## Chapter acceptance

In Classic, gather two earth blocks. Look for the gold marker west of the starting point. Build a kiln within two blocks of the site. Bring one stone from the blue layer below the soil and light the beacon. A second player can deliver the stone. Return home becomes available to both players. Verify that reopening the game preserves the beacon and inventory. Valley is an isometric camera with surface targeting. Switch back to Classic for underground work.

## Remaining release gates

No deployment was performed. Validate on two physical iPhones with trusted private HTTPS, backgrounding, network changes and long sessions. Test restore with an independent archive and isolated client storage. Review privacy, server cost and gameplay with the family before release. Check actual latency, disk writes and memory under large terrain edits. Only the client view and network deltas are geographically bounded. SQLite still serializes the complete world, including distant edits.
