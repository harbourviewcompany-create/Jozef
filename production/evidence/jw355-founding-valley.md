# JW355 — Founding Valley playable adventure

Status: planned; implementation and certification pending. Production HOLD.

Isolated from PR #8 at 0c329d074e412926ed29c99014b39fa2e1982349. Do not modify PR #8 for this initiative. After PR #8 merges, retarget this draft to main and reconcile without losing either history.

First audit existing resource, inventory, crafting, construction and shared progression implementations. Extend the canonical authority rather than duplicate it. Deliver a coherent explore–collect–craft–build loop with contextual mobile controls, clear feedback and cooperative progression. Preserve historical saves, command receipts, security, synchronization, Classic 2D and existing renderer behavior. Use JW354 preview performance limits and retain separate production results. Add outcome-based tests for resource conservation, interrupted actions, reload, multiplayer and mobile gameplay. Record evidence before claiming completion. No merge or deployment of JW355 authorized; zero recurring cost.

## First implementation, 2026-12-28

Supersedes planned-only status above: candidate implemented; certification incomplete. See docs/JW355_GAMEPLAY_PRODUCTION_CONTRACT.md for the source audit and chapter design. PR #9 exact parent 20eae9c594a5895f0a79da0266146d783f4d0ce5. No PR #8 changes.

- `npm test` passed 225/225 including two new tests exercising actual runtime admission, per-actor inventory, blocked footing/no expenditure, repair, construction, field, shared grain, feast and reload. Strict build and package boundaries passed. `node --check browser-tests/game.spec.cjs` passed.
- `npx playwright test browser-tests/game.spec.cjs --grep 'First Light is playable' --project=chromium --project=webkit-mobile` attempted; both launches failed before game execution due absent pinned Chromium headless shell and WebKit executables. No browser screenshot or visual result claimed. Hosted CI must exercise the new assertions and attach real screenshots.
- Source review: extracted validation maintains exact messages/order after receipt and revision validation. Journal is derived, read-only; no new save fields, changes to renderer, controls, sync transport, performance budgets or dependency versions. Separate independent review and physical-device evidence pending.
