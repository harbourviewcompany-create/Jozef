# Code quality standards

Jozef’s World Reborn prioritizes **safety and recoverability over ergonomics**. These rules are enforced by the build, CI, and production HOLD—not optional style preferences.

Related documents:
- `README.md` — engineering contract
- `production/MASTER_DIRECTIVE.md` — permanent product contract
- `production/MASTER_PRODUCTION_REGISTER.md` — evidence and cycle log
- `production/VALLEY_OPERATIONS.md` — setup, backup, recovery, acceptance

---

## 1. Engineering contract

| Rule | Requirement |
|------|-------------|
| Canonical simulation owns truth | Terrain, entities, inventory, construction, time, and progression live in one authority. Renderers are projections only. |
| One world, many perspectives | Classic 2D, 3D, civilization, and sports share the same state and history. |
| Authoritative commands | Validate inputs, use stable identities, revisioned snapshots, and idempotent operations. |
| Private access only | Two-player private co-op and solo. Never commit secrets, pairing tokens, or family saves. |
| Preserve history | Keep the original repository and historical saves. Migrate only after verified backup and reconciliation. |
| iPhone Safari first | Bound rendering and memory. Physical two-device acceptance is a release gate. |
| Zero recurring infrastructure cost | No paid cloud dependency for core play. |

Violating these is a quality failure even if the change is otherwise clean.

---

## 2. TypeScript and build

### Compiler (`tsconfig.json`)

Strict mode is mandatory, including:

- `strict`
- `noUncheckedIndexedAccess`
- `exactOptionalPropertyTypes`
- `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`
- `noPropertyAccessFromIndexSignature`
- `verbatimModuleSyntax`
- `isolatedModules`, `noEmitOnError`
- Target **ES2022**, module resolution **NodeNext**

### Build pipeline (`npm run build`)

1. `tools/check-boundaries.mjs` — package layer imports
2. Clean `.typed-build`
3. `tsc -p tsconfig.json`
4. Typed publisher (`tools/build-typed.mjs`)

### Executable source

- **No** checked-in executable `.js` under `packages/` or `game/`.
- Runtime is served only from `.typed-build`.
- Source JavaScript in those trees fails the architecture gate.
- Pin TypeScript and Playwright versions in `package.json`; do not float majors without an explicit cycle.

---

## 3. Package layer boundaries

Enforced by `tools/check-boundaries.mjs`:

| Layer | May import |
|-------|------------|
| `world-kernel` | itself only |
| `runtime` | `runtime`, `world-kernel` |
| `persistence` | `persistence`, `runtime` |
| `presentation` | `presentation`, `world-kernel` (public paths only: `../world-kernel/index.js`, `../world-kernel/contracts.js`) |

Forbidden in package TypeScript:

- External package dependencies (unless introduced through a deliberate, documented tooling change)
- Dynamic `import()` / `require()`
- Presentation reaching non-public kernel modules

`server/` is outside this matrix but must:

- Compile under the same strict TypeScript config
- Share command decoding and peer-eligibility rules with live and archive paths (one decoder)
- Avoid importing presentation or game UI modules

---

## 4. Authority, history, and recovery

### Validation

- One decoder path for **live submission** and **archived history**.
- Reject unexpected action fields; do not silently drop them.
- Peer concurrency window is a named constant (e.g. `peerWindow`), not scattered magic numbers.
- Command types that are not concurrent-safe require a current revision (e.g. settlement).

### Portable recovery

- **Fail closed.** Missing, truncated, or fingerprint-mismatched history must throw before the restore destination is created or reserved.
- After a successful restore, retried commands that were already accepted must report **duplicate**, not mutate state.
- Backups exclude pairing credentials. Recovery uses a **fresh directory** and new pairing secrets.
- Never run two serving hosts against one world. Keep exclusive authority locks.

### What “verified” means

Command shape and last-acknowledgement checks are required. Full genesis→tip replay of a real family archive is a separate certification and must not be claimed until it is evidenced.

---

## 5. Testing and evidence

| Layer | Expectation |
|-------|-------------|
| Kernel / Node | `npm test` builds then runs `node --test tests/*.test.js`. Cover the exact failure mode. |
| Browser | Playwright Chromium and mobile WebKit. Exercise real gameplay paths, not only mocks. |
| Stress | Loopback concurrency, duplicate recognition, and response-size budgets where relevant. |
| Recovery | Truncation, corruption, fingerprint swap, missing history, post-restore retry. |
| Register | `MASTER_PRODUCTION_REGISTER.md` entries with exact SHAs, pass/fail counts, and explicit remaining gaps. |

**Regression style:** reproduce failure on the prior exact head → fix → green on the new exact head. Prefer synthetic, disposable storage. Do not touch family saves in CI or local experiments.

Hosted CI must pass on the exact candidate SHA before review sign-off.

---

## 6. Style and readability

No ESLint/Prettier mandate. Conventions from the codebase:

- Dense, low-ceremony TypeScript where the domain is local.
- Explicit throws with stable message fragments for assertions (e.g. `/history/i`, `/fingerprint/i`).
- Shared pure helpers over duplicated validation branches.
- Comments explain *why* (e.g. issuing vs applied revision), not *what*.
- Production register is the living ADR and evidence log—factual, SHA-tied, no unsupported certification claims.

Density is intentional for safety-critical paths. Clarity for a second engineer still matters: name shared constants, avoid unexplained magic numbers, and keep recovery paths readable end-to-end.

---

## 7. Production HOLD and release gates

Production HOLD is part of quality control, not a temporary inconvenience.

Before treating a change as releasable:

1. Exact-head strict TypeScript, kernel, and browser CI green
2. Register evidence for the candidate SHA
3. Independent recovery destination (separate volume / vault) rehearsed where recovery is in scope
4. Physical two-iPhone acceptance when the change affects shared play, input, or persistence (see `VALLEY_OPERATIONS.md`)
5. Explicit human approval for merge when family-save paths are involved

Do not merge as a silent production promotion. Merge promotes code into `main`; deployment and real-device certification remain separate gates.

---

## 8. Pull request expectations

- Title and body state the failure mode and the guarantee being added or restored.
- List what is still unverified.
- Link hosted CI runs for the exact head.
- Update `MASTER_PRODUCTION_REGISTER.md` when the change is integrity-, recovery-, or release-relevant.
- Keep secrets, pairing material, and family save bytes out of the diff.

---

## 9. Known gaps (track, do not ignore)

- `server/` is not yet in the boundary matrix; discipline is by review and shared helpers.
- Full historical replay of real family archives is not yet a continuous gate.
- Public API surface of `world-kernel` for presentation is only partially locked.
- No second-engineer onboarding doc beyond this file and the production manuals.

When closing a gap, record the exact head and evidence in the production register.
