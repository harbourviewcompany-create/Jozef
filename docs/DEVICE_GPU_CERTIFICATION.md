# JW326 native iPhone GPU and compositor certification (open)

The browser probe is a read-only synthetic workload. It never loads, writes or
exports family saves, and does not connect to multiplayer or any paid service.
The game acceptance gates remain unchanged. A software WebKit run is not iPhone
hardware evidence.

## Reproduce on a physical device

1. Use the exact checked-out PR head or explicitly identified approved private
   preview. Record the full commit, device model, iOS version, browser version,
   orientation, available storage and thermal/power state. Build with
   `npm test`; CI embeds its declared GITHUB_SHA in the diagnostic build.
   For a local checked-out build, set JOZEF_SOURCE_COMMIT to the independently
   verified full git revision. The report marks missing provenance unverified;
   an operator-declared SHA still requires an independent checkout comparison.
2. Serve only .typed-build on an authorized trusted local network or authorized
   private preview. Open /gpu-certification.html on the physical iPhone. No
   public deployment is authorized by this document. Run the diagnostic in
   portrait, keep it foregrounded, export the full JSON. Run again on the
   same device (the page reverses arm order) and in landscape. Keep all samples,
   including the failed ones. The fixed drawing buffer is 390×664, and the CSS
   geometry is reported; document any viewport clipping or rescaling.
3. This page captures the actual WebGL extension's GPU elapsed durations for
   full, discarded-raster and sky draw queries, only if available and valid.
   Unsupported, disjoint, invalid and unavailable values are explicitly
   counted, never replaced by wall-clock estimates. A sky draw query includes
   setup/raster/depth/fragment execution, not a pure fragment counter.
   Attached/detached RAF and idle measurements are proxies for presentation
   pressure, not direct compositor duration. gl.finish includes driver and
   CPU synchronization. Do not subtract independent p95s as a measured cost.
4. For actual native fragment, tile-memory/bandwidth and compositor evidence,
   connect the iPhone to an authorized profiling Mac. Use the available
   Safari remote inspection and native graphics/system trace instruments.
   Retain raw traces with GPU process/submission, fragment or raster counters
   if exposed, display/compositor timing and frame presentation correlation.
   If the tools or OS do not expose per-pass fragment or compositor counters,
   mark those measurements unavailable; do not infer them from RAF or clocks.
   Compare identical orientation, scene, viewport, foreground state and
   reference/candidate arms. Document hardware counters that were unavailable.
5. Separately test the actual approved private game with profile=1 and
   endurance=1, including at least 30 minutes of foreground movement, camera
   and target interaction, both perspectives, edits, orientation and
   suspend/resume; repeat on two physical iPhones with durable private
   multiplayer. Preserve historical family-save backup/restore evidence and
   use a disposable synthetic world for destructive tests. Retain raw
   uninterrupted sample windows, recovery events, resource measurements and
   trace provenance; do not use probe results as gameplay acceptance.

## Acceptance

No gate is weakened: frame p95 <=33.4 ms, p99 <=66.7 ms, simulation p95 <=4 ms,
input-to-visible p95 <=100 ms, retained heap growth <=16 MiB over 30 minutes
where reliably measured, bounded allocations and zero detected leaks.
Hardware instrumentation and actual physical-device access remain external
blockers until the evidence is collected. No merge, deploy or paid service.
