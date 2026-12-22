# First Light • private test build

Use a clean checkout, Node 22.13+ with node:sqlite and OpenSSL for the TLS test. Run npm install, npm test, npx playwright install chromium webkit and npm run test:browser. The compiled server is in .typed-build/server. Only the Node host serves shared play. npm start remains a solo preview.

## Preserve the world first

Run npm run build before these commands. Use a private storage directory outside the source tree, configured through VALLEY_DIR. The commands below assume that variable is set. Store the world identifier printed at initialization separately.

- Only for a deliberate new world, run `node .typed-build/server/preserve.js init "$VALLEY_DIR/shared.sqlite"`. The host refuses to create a world on its own.
- For a pre-pin test world, stop the host, preserve an offline copy and run `node .typed-build/server/preserve.js inspect "$VALLEY_DIR/shared.sqlite"`. Confirm the expected identity from an independent record before running `node .typed-build/server/preserve.js pin "$VALLEY_DIR/shared.sqlite" "$WORLD_ID"`. Never pin an unexpected replacement.
- Run `node .typed-build/server/preserve.js backup "$VALLEY_DIR/shared.sqlite" "$ARCHIVE"` with a fresh private destination. Archives contain the complete current shared simulation and command cursors. They exclude pairing credentials and historical solo saves.
- Rehearse recovery with `node .typed-build/server/preserve.js restore "$ARCHIVE" "$FRESH_DIR/shared.sqlite" "$WORLD_ID"`. Create the empty directory first. Test in isolation with new pairing secrets. Compare inventory, terrain, beacon, revision and sequence before switching any client. Stop both hosts before switching directories. Keep the original directory intact for rollback. Never run two serving hosts for one world.
- Startup and five-minute checks rotate 12 verified archives per world under VALLEY_BACKUPS or the local backups directory. Each five-minute bucket has one slot. This does not protect against disk loss unless an independent destination is configured. Monitor stderr and keep separately retained off-device snapshots. The identity pin detects replacement with a different world. The serving host also checks the player sequences recorded in devices.sqlite. A restored snapshot can lose subsequent edits. Reconcile outstanding intents before reconnecting.

## Pairing

Provision VALLEY_P1 and VALLEY_P2 with different private 32-byte random hex strings from a secure source. Never commit them. Use npm run coop. The default is loopback HTTP for tests. For private HTTPS set VALLEY_BIND to the private interface, PORT to the listening port, VALLEY_ORIGIN to the exact HTTPS origin including any nondefault port, VALLEY_CERT to a trusted full-chain certificate and VALLEY_KEY to its private key file. Keep these outside the served tree. Do not forward a public port. Limit access to a trusted private network.

Open the configured origin followed by /shared# and the intended player's one-use secret on each device. Secrets are removed from the address bar. A new successful pairing replaces that player's prior token. To revoke, run `node .typed-build/server/preserve.js revoke "$VALLEY_DIR/devices.sqlite" p1` or use p2. Keep devices.sqlite private and persistent. Supply a fresh invitation after expiry, revocation or a lost pairing response. Rotate both invitations after restoring a world into a fresh directory. A missing device database cannot validate previous sessions.

## Chapter acceptance

In Classic, gather two earth blocks. Look for the gold marker west of the starting point. Build a kiln within two blocks of the site. Bring one stone from the blue layer below the soil and light the beacon. A second player can deliver the stone. Return home becomes available to both players. Verify that reopening the game preserves the beacon and inventory. Valley is an isometric camera with surface targeting. Walk 3D uses the same voxel edits, including underground. Drag to look, tap the visible face to mine or place earth, and use the cardinal movement buttons. Left points west regardless of camera heading.

## Remaining release gates

No deployment was performed. Validate on two physical iPhones with trusted private HTTPS, backgrounding, network changes and long sessions. Test restore with an independent archive and isolated client storage. Review privacy, server cost and gameplay with the family before release. Check actual latency, disk writes and memory under large terrain edits. Current SQLite databases load terrain around both players and a built beacon. Startup checks and complete backups still scan all edits. Older databases keep their original full-snapshot behavior until explicitly restored into a new file.

## Terrain storage compatibility

Fresh worlds and fresh restores of chunked worlds use storage version 2. Each edited chunk has a content checksum bound to the world ID and coordinates. Movement, gravity and command acknowledgements can commit without rewriting distant edits. The previous build cannot read this SQLite layout. Keep the original database and identity file intact. For a legacy world, use the verified backup and restore commands above with a separate destination. Validate the new copy before switching. The portable archive format remains version 1 and contains the full terrain. Never copy just the world table.

The authority loads one neighboring chunk in each direction around each player and the beacon when built. This covers ten blocks of gravity per poll, four blocks of interaction reach, the 12-block ledge search and the home landing search. Recheck these bounds before increasing any movement or action distance. Run node tools/bench-terrain.mjs after compiling to compare 50 movements with zero and 2,000 distant edits and verify a complete export. Benchmark timings depend on the machine.

Climb appears when the player is grounded beneath an unobstructed ledge two to twelve blocks higher. The character needs two blocks of clearance and another player cannot occupy the path. For deeper excavations cut intermediate ledges. Climbing changes position without spending or awarding resources.

## First Harvest

After lighting the beacon gather two more earth and one stone. Build a cottage at the beacon, then bring another earth to plant a field. Rowan tends the field and produces one barley per 160 simulation ticks until the granary holds 24. Use three barley at the beacon to bake bread. Reload and verify the field, farmer, inventory and feast. Sound starts muted. Older clients cannot interpret the new settlement state. Update both clients and preserve a pre-upgrade archive before testing.

The shared host wakes every half second and advances the same 20 Hz clock used by requests. After a host restart only crop production and milling catch up, once, capped at 24 hours of wall time. The server clock must be reliable. Solo simulation pauses while hidden. There is no import of solo actions into a shared world.

## Network and recovery checks

The host sends authenticated change notices with no game state. Clients fetch validated deltas and keep polling as a fallback. Up to eight actions per world and player are stored in one IndexedDB queue. Each transaction must finish before its input is previewed. On reload the first unacknowledged intent is retried with its original sequence. The server may reject conflicting or invalid inputs. In that case the client drops dependent successors and asks the player to try again. New inputs are unavailable while disconnected. Confirm changes before closing. A local position preview never grants inventory. The server can reconcile up to eight independent peer moves or terrain changes. It rejects overlapping edits, changed movement columns, invalid destinations and older input outside this window. Retry rejected actions after sync.

In addition to the twelve recent slots, history under the archive root groups copies by world ID. Retain 14 UTC daily, 8 Monday-based weekly and 24 monthly periods plus the first observed lit beacon and feast. Copies capture the first successful archive of each period. Failed milestone saves retry on the next rotation with the then-current state. The history files share the same failure domain unless separately replicated. Check free space for up to 60 full archives and temporary files per world. Rehearse the restore command above against a milestone in a fresh directory. Compare the world ID, player sequences, farm state and inventories before allowing reconnection.

## Older copies of the same world

The host stores the world ID and both acknowledged command sequences in devices.sqlite. It checks them at startup before rotation and before processing requests. It commits the world first and records progress before replying. If interrupted between these writes the server can accept the newer world and recognize a retried command. An older command sequence stops service. Preserve both files and the identity pin and inspect an independent archive. Never clear the progress table to force startup. Deliberate recovery uses a separate directory, a newly paired device database and isolated browser storage.

The upgraded host records the linked command head and simulation clock alongside the device ledger. It rejects equal or longer forks that omit the pinned ancestor and older clocks. The guard starts on first verified startup. Simultaneous rollback of both files is outside its protection. A separate vault compares command ancestry before publishing. The standalone inspection and restore commands deliberately permit older archives. Keep an independent copy of the expected identity and most recent known progress.

## Separate backup destination

Use a private encrypted mounted filesystem physically independent of the serving host. The CLI checks the filesystem device number and world binding. It cannot distinguish a durable remote disk from a second local volume. Archives contain unencrypted game state and both command cursors. Pairing tokens stay behind. Require POSIX hard links, directory sync and private permissions. Keep a trusted world ID separately. Do not use a public folder.

After building, set DB to the absolute shared.sqlite path, VAULT to an existing empty private directory on the mount, and WORLD_ID to the independently recorded ID. Run the first command only when provisioning. Run the second from a separate scheduled process or set VALLEY_VAULT to the enrolled directory on the host for startup and hourly execution. Use one scheduler only. Monitor failures and age of the last successful archive. No remote storage is provisioned automatically.

```sh
node .typed-build/server/preserve.js enroll "$DB" "$VAULT" "$WORLD_ID"
node .typed-build/server/preserve.js replicate "$DB" "$VAULT" "$WORLD_ID"
node .typed-build/server/preserve.js drill "$VAULT/$NAME" "$WORLD_ID"
```

NAME is the filename returned by replicate. Each run restores and re-exports the new candidate and the previous latest copy in private temporary directories. It checks the complete records before publishing. It keeps the 32 most recent distinct checkpoints. The original local rotation and milestone archives remain independent. Allow space for staging, verification and full exports. If the destination goes missing or the latest copy is damaged, stop replication, preserve the evidence and verify a prior copy with drill. After a crash, inspect any .pending file and confirm there is no writer before removing a stale .writing directory. Never re-enroll a missing mount as a shortcut.

For disaster recovery disconnect the original host, mount the backup on another machine, verify the selected archive there and use restore in a fresh directory as above. Confirm the printed progress against independent records before accepting it. The software cannot establish storage independence or rule out loss of actions since the last successful run.

## Two-phone acceptance run

Use a disposable world and separate paired phones over trusted private HTTPS. Once paired, open /shared?profile=1 on each phone. For a solo control use /?profile=1. The local report below the controls resets on reload. It contains timing and event counts only. Keep pairing links out of screenshots. Capture the report before restarting the page.

1. Record the build SHA, phone models, iOS versions, orientation and network type. Start in Classic on one phone and Walk 3D on the other. Hold a direction to walk, release to stop, drag the 3D view and switch views at least 20 times per phone. Compare actual terrain edits and inventory.
2. Mine separate blocks together and then contest one block. Verify one award for the contested block. Finish First Light, establish a field and bake bread while alternating cameras. Play for at least 30 minutes, including repeated travel and construction.
3. Background each phone in turn for a minute. Interrupt Wi-Fi during a command and restore it on the same private network. Compare revision and terrain on both screens, including after a clean host restart. Confirm no duplicate awards or unsolicited movement.
4. Record a failure for any crash, unexpected reload, lost acknowledged action, inconsistent world, blank canvas or undiagnosed error. Rehearse a separate-volume restore before release.

The report shows milliseconds rounded upward, with p95 over the last 512 samples and peak over the session. Frame measures visible animation callbacks. Classic, valley and walking measure CPU drawing, excluding display and GPU completion. Switches time control activation to draw completion. Sync includes network and decoding. Bytes count successful sync response bodies. Recovery starts at observed failure and ends at the next validated response. Time without connectivity is included. Use an external stopwatch for time after Wi-Fi returns. A failed sync increments retries. Revision is the most recent validated shared revision. No payloads or pairing details are retained.

Working acceptance targets are visible frame p95 at most 34 ms, draw p95 at most 25 ms per camera, camera switch p95 under 250 ms, local network sync p95 under 250 ms, convergence within eight seconds after connectivity returns and zero unhandled failures. Record real results per device, including memory pressure, audio interruptions and thermal behavior. Simulated context loss and mobile WebKit automation alone cannot certify these gates.

## The west road

After baking bread, invite Mira from the beacon. Walk west past Rowan’s field to the striped cart. The merchant brings four stone once. Buy one stone for two shared barley or sell a stone back for two barley when Mira has grain and the granary has space. Stock belongs to the one shared market. Use the material control to cycle from Mine to Build earth, then Build stone if carried. Return home takes you back to the beacon. Older saves without a merchant retain the invitation after the feast. Upgrade both clients and host together before trading.

## Engine Integrity and Living World 50.0

Before upgrading, stop the old host and keep an independently verified archive and untouched copy of the original directory. Run the new host on an isolated copy. Use a local filesystem with working SQLite locks. Keep the adjacent .authority file in place. The serving process holds an exclusive transaction there for its lifetime. A second process should refuse startup. After a crash the operating system releases ownership. Never run multiple copies of a restored world or rely on this file to coordinate different machines. Switch back only with the preserved pre-upgrade directory and matching clients.

Shared commands accepted from the upgrade onward append to the SQLite chronicle in the same transaction as terrain and player changes. Each row binds the world, revision, simulation tick, actor, sequence, requested action and previous digest. Full startup, backup and restore verify linkage. The separate ledger pins progress before a successful reply. Retain both databases. Backups now include the command history and grow with play. Older actions cannot be reconstructed from compacted receipts. Clock pulses do not each have a history row. Solo remains a local checkpoint with bounded replay. This guard detects divergent commands while the independent ledger survives. It does not defend against replacement of all trusted records.

Active device sessions renew for 30 days when a sync occurs in their final week. Revocation or inactivity through expiry requires a new invitation. Shared play still requires contact with the host. Do not pair the same player on competing devices.

After a purchase walk four steps west from the east side of Mira’s cart. Build the windmill using one stone. Ellis mills incoming harvests into up to four sacks of flour. When the flour store fills, barley accumulates again. Walk west toward the goal and spend two flour for the opening picnic. Time a central shot against the moving keeper. Each player has separate shots, goals and best streak. The host decides the outcome at the accepted tick with a 12-tick flight and a 20-tick cooldown. Football practice is separate from any future league competition.
