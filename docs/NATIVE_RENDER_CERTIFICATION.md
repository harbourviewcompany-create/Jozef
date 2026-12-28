# JW320 — Native iPhone rendering evidence procedure

**Production HOLD.** This procedure is a test, not release authorization. Use an
owner-only, exact-source private preview and disposable test saves. Never test
with irreplaceable family data. No public deployment or paid services are needed.

## Native 30-minute evidence (two actual iPhones)

1. Record exact source SHA, private build provenance, device model, iOS/Safari
   version, orientation, battery/thermal conditions, and tester attestation.
   A Playwright/WebKit user agent cannot prove physical hardware.
2. Open the verified preview with `?frontier=1&endurance=1` in native Safari.
   The **Start 30-min test** control is opt-in; the recorder itself makes no
   network requests, records no commands or saves, and sends no telemetry.
3. Start and keep foreground for at least 30 minutes. Exercise ordinary
   movement, camera gestures, mining/building and perspective round trips;
   repeat in portrait/landscape. Do not artificially idle the game, lower
   resolution, disable visual systems or change time/sample thresholds.
4. Once the recorder completes, select **Export test report**. Preserve the
   JSON with the exact-source and real-device attestations. A short or background-
   interrupted test is explicitly incomplete. Compare frame p95 <=33.4 ms,
   p99 <=50 ms (JW354 production), simulation p95 <=4 ms and owned-resource limit
   9,292,800 bytes. A separate preview classification (40/83.3 ms) is reported
   from the same samples; it never satisfies production or native acceptance.
   The historical 66.7 ms minimum sample-density denominator is unchanged.
   All measured intervals are retained in bounded preallocated buffers; overflow
   invalidates completeness. No percentile rounding or slow-sample exclusion.
5. Repeat on the other physical iPhone. Include distinct foreground 30-minute
   runs per device and explicit perspective, gesture, recovery and multiplayer
   results. Do not claim aggregate certification from a single device or run.

The optional user-agent-specific memory API requires reliable browser support
and isolation; unsupported Safari returns **unavailable**. The API, where
available, reports memory rather than true retained JS heap; it is identified as
a proxy and cannot by itself certify the <=16 MiB retained-heap growth gate.
The recorder tracks owned-resource counts and per-view last/peak values; these
are not a direct browser/driver memory measurement or proof of zero leaks.
For reliable retained-heap measurements use independently collected native
instruments with matching baseline/end scopes and record the method.

## Separate interruption and gameplay tests

- Repeated Classic/Valley/first/third-person transitions, orientation during
  native two-touch gestures, suspend/resume and camera/input interruption.
- Mine/build an independently specified reachable voxel, confirm exact receipt
  and persisted inventory/geometry, then reconnect a paired device and verify
  authoritative convergence. Use only an authorized isolated shared host.
- Record allocation counts and owned bytes after returning to equivalent views;
  investigate monotonic growth and require zero detected lifecycle leaks.
- Native frame, input-to-visible, memory, two-device multiplayer, historical-save
  and independent restore gates remain OPEN until separately verified. The
  recorder does not currently measure true input-to-visible latency.

## Controlled phase diagnostics

The existing browser workflow includes `frontier-phases.spec.cjs`: exact
production GPU renderer, fixed canonical fixture, 24 paired full/rasterizer-
discard submissions, optional disjoint timer queries, and attached/promoted/
detached/static/idle RAF observations. Synchronized completion includes CPU
and driver waits; the discard comparison estimates combined raster/depth/
fragment/color work, not fragment shader time alone. The attached/detached
contrast measures presentation pressure, not direct compositor duration.
No diagnostic modifies the production acceptance thresholds or cadence.
