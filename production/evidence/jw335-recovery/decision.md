# JW335 — host-outage recovery and rejected GPU specialization

Parent PR6 source 6862ad3dfaf0ed9b0c7b41ef0aee9d52536d55f7, tree
9412691d51a81ee29ec23aa114bc9ed2863224ef. Main
61d59c95257b862edd2603578142b05ed9a9bb63; PR checkout
5bd374d087e05417b9d4d8cdf947d4d9e149abc7 (previously reconciled identical tree).
Recovered 151 source/test/build files individually verified against the parent
Git tree before changing any source. The remote candidate tree overlays only
the explicitly listed changes onto the authoritative complete 370-blob tree.

## Parent exact-head results — retain all failures

- push Strict TypeScript 52185614554 and Kernel regression 52185614643 pass.
- PR Strict TypeScript 52185620568 and Kernel regression 52185620658 pass.
- push Browser 52185614750/job 161373074432: 227 passed, 1 failed, 2 skipped.
  Artifact 18005999024 was retrieved; SHA256
  ef17b35f6c02005ecc8f34aacfa70f7f3ae28663b15de62dac74c4f6f544a177 verified.
  WebKit GPU 27/34ms (172 intervals), Canvas 21/48ms (171). Sole failure
  cooperative host restart, pageerror Fetch API cannot load same-origin /sync
  due to access control checks.
- PR Browser 52185620507/job 161373093104: 226 passed, 2 failed, 2 skipped.
  Artifact 18006358566 retrieved; SHA256
  33ea7ec87e36eaad6d1dbcefad122cffcda07840d689d29fb1b1aa7f4b22e84c verified.
  WebKit GPU 41/46ms (144 intervals), Canvas 33/78ms (156). Both simulation
  p95 0ms, resource peaks 4,775,905/2,824,064B. Frame p95/p99 gates unchanged
  33.4/66.7ms. Push and PR timing are inconsistent; neither passes both
  integrated browser obligations. No sample omitted or workflow rerun.

## Transport and lifecycle

The failed WebKit trace records valid same-origin POST requests and 200
responses before/after host shutdown. Peer request returned connection refused;
the pageerror for /sync followed reload admission and preceded load completion.
World revision 6 and both authenticated devices subsequently converged. This
does not establish CORS misconfiguration or a general authority failure.
Do not loosen host origin, content type, TLS, cookies, receipt or journal rules.

Replace fetch RPC in shared.ts only with an event-based bounded XHR transport
for the two exact same-origin endpoints. Abort, timeout, error, authentication,
and response identity settle once; abort listener and event callbacks removed.
Durable outbox, cursor, sequence, server and persistent schema remain unchanged.
Tests retain the quick stop/start/reload race and explicitly exercise a real
outage while both documents remain live; original zero-page-error assertion
remains. Additional unit tests verify transport outcomes and listener cleanup.
Initial local enhanced outage test also passed three times on original fetch:
the hosted failure is intermittent and the precise browser-internal cause
remains unproven. This candidate requires hosted revalidation; no claim of a
certain root-cause fix based only on local green results.

## GPU investigation (not selected)

Parent push frame attribution Canvas 23/62ms, GPU 27/31ms; PR Canvas
34/73ms, GPU 41/51ms; many slow PR intervals follow 0-4ms synchronous work.
The unattributed remainder is not actual fragment/GPU/compositor duration.
The newly integrated obstruction shader contains a discard even with cut=0,
which may inhibit early depth rejection. Isolate a cut-free shader program
only when cut is zero, maintain original shader for obstruction, and reset
program-bound view/lighting uniforms at every switch. Compare identical
opaque order, geometry, draw counts, picks, backing bytes and owned disposal;
no additional framebuffer or geometry buffer. Independent local diagnostic:

| Engine | attached RAF p95 reference → candidate | gl.finish completion proxy p95 |
|---|---|---|
| Chromium | 33.3 → 16.8ms | 2.1 → 0.9ms |
| WebKit WPE | 25 → 25ms | 8 → 4ms |

Five ordinary exact scenes in both engines; 12-case obstruction/terrain/weather
suite Chromium exact, WebKit differs by one channel byte in elevated-eye
and reduced-rain cases (max delta 1 each). Reject specialization for production.
The optional source experiment is retained as uncut-probe.patch along with
four raw JSON reports; it is not built or enabled. Shader program resources
are additional and the completion proxy is not native GPU time. Do not waive
exactness or select on synchronous completion alone.

Physical iPhones, actual input-to-visible, reliable 30-minute retained heap,
two-iPhone multiplayer, historical family restoration and production release
remain OPEN. Production HOLD; no main merge, deploy, spend or world save change.

## Final local candidate verification

- Node 24.24.0, pinned TypeScript 5.8.3 and Playwright 1.56.1; all parent
  source/test/build blobs verified. npm test: strict type/build/boundaries,
  159/159 kernel/unit (156 inherited + 3 transport tests). No renderer
  source change relative to parent.
- Local browser host lacked GTK4/graphene/woff2. Installed pinned Playwright
  browser binaries, supplied missing WPE woff runtime files in local browser
  bundle, skipped only Playwright host-requirements preflight. No test or
  application assertion changed. Not physical iPhone.
- Pinned browser cooperation.spec.cjs + invite.spec.cjs, both Chromium and
  headless WPE mobile WebKit: 12/12 pass. Includes original quick recovery and
  deliberate actual host downtime, no duplicate durable replay, spent invite,
  interruption and session continuity.
- Untouched integrated frame-budget tests: Chromium GPU 16.8/33.4ms (158),
  Canvas 16.8/33.4ms (175); WebKit GPU 27/31ms (151), Canvas 25/100ms (161).
  Three gates pass, WebKit Canvas p99 fails (66.7ms contract); peak 190ms,
  walking synchronous p99 33ms. Do not mark consistent rendering certified.
  Raw reports preserved here. All simulation p95 <=1ms. Input samples 0.
