# Jozef’s World Reborn

One persistent family game. Classic side-scrolling 2D, 3D adventure, civilization and sports are perspectives of one world.

## Engineering contract
- Renderer-independent canonical simulation owns terrain, entities, inventory, construction, time and progression.
- Classic 2D uses explicit spatial slices of canonical 3D terrain; preserve mining, crafting and adventure.
- Civilization and sports operate on the same entities and economy.
- Authoritative validated commands, stable identities, revisioned snapshots and idempotent operations underpin multiplayer.
- Private two-player access, solo play, automatic joining and reconnection. Never commit secrets or family saves.
- Preserve the original repository and historical saves; migrate only after verified backups and reconciliation.
- Prioritize iPhone Safari, bounded rendering resources and physical two-device acceptance. Target zero recurring infrastructure cost.

## First playable milestone
Mine and build in Classic 2D, switch to 3D and civilization views, observe the same terrain and inventory, reload and recover the same revision. Then certify two simultaneous players using different perspectives.

## Status
The Founding Valley development build supports Classic 2D, isometric valley and first-person exploration of the same canonical world, mining and construction, settlement progression, farming, trade, milling and football practice. Local persistence and private two-player synchronization are implemented. Main baseline f0efebaf passed hosted TypeScript, kernel and browser workflows. Production remains on hold pending physical two-iPhone acceptance, independent disaster recovery and historical family-save verification.

## Cloudflare durability development
See [JW370 owner recovery](docs/JW370_CLOUD_RECOVERY.md) and
[durability register](production/JW370_DURABILITY_REGISTER.md). Candidate
recovery/export changes require independent native certification; production
remains on HOLD.

## Valley adventure gameplay (JW401 development candidate)

Open the existing game at `/?play=valley`, or select **Adventure 3D** in
the in-game Menu. The immersive profile has a larger analog movement pad,
close and overlooking third-person views, first-person exploration, and
original stylized player models. Switch to Classic 2D at any time. It uses
the same terrain, inventory, chapter progression and local saves as the
rest of Reborn; this is not a separate world or save format. The new profile
is opt-in while native iPhone gameplay acceptance is pending.
