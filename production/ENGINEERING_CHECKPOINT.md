# JW332 — exact Canvas raster rebuild and GPU fragment counterfactual

Production HOLD. Isolated successor to JW330
ab8054f114eebc09f7ff8d444170f32bd473b70b, which is NOT certified.
PR6 remains 4cf211b2159561de95ac6ab8f061c1650eb17b5a at inspection.
JW331 presentation probe 809fc0505c7e6aabfe45265d4a787257cf20e663
independent browser 52157835471 pending; do not integrate concurrent lanes
without exact-head reconciliation and verified improvements.

- JW330 strict/kernel succeeded, browser 52156909959/job 161280602094
  209 pass, 3 fail, 2 skip. SHA-256-verified artifact 17995570871:
  GPU WebKit p95/p99 39/43 ms (148 samples), Canvas 35/81 (140);
  unchanged 33.4/66.7 ms limits. Both simulation and allocation pass.
  GPU exact 10/10 cases and unchanged indices/bytes; paired attached
  p95 31 -> 28 ms, p99 34 -> 28, 48 samples per arm, not sufficient
  integrated certification. Canvas reduced landscape differs by 3 channel
  bytes despite matching picks and zero retained owner bytes.
- Correction: remove altered source-rectangle copy and retain original
  1:1 composition; clip only the background operation, not antialiased
  scenery. Full-only safe alternative and scenery-clip counterfactual
  explicitly tested, exact difference locations retained. No change to
  base artwork, weather, final rays or picking. Default background-clip
  candidate must pass the original zero-difference assertion on WebKit;
  if it fails, select only independently verified exact alternative.
- Batched first-person raster: same DDA, materials, hit order, exact
  cutoff, fog, Float32 depths and original logical/raster sample centers.
  Precompute row factors, borrow one current generation synchronously,
  defer Math.hypot ONLY within a conservative 6/max-component inner bound
  and use original exact cutoff outside it. Guard moderate finite domain.
  No new backing, no lower resolution, no dropped simulation samples.
  Local scalar equivalence across seeds, edits, edge, fractional pose and
  angles, stale-generation and size admission. Parent comparison in Node
  p95 14.99->11.11,18.57->18.01,6.90->7.41 ms (22 pairs per scene);
  mixed and not native WebKit. Paired browser cold-rebuild evidence added.
- GPU independent flat-material shader is diagnostic ONLY: verify actual
  triangle-constant normals/colors before shader use; move only lighting
  base expression to vertex stage, keep grain, day, fog and precision
  original. Compare to same extended depth mode; record pixel differences
  and timings, do not promote unless exact and materially faster. Existing
  integrated extended-depth-sky remains the gameplay candidate.
- Local strict/unit 151/151 pass, new browser scripts syntax checked.
  Native browser binaries absent; hosted three candidate checks required.
  Keep original six PR exact-head gates and all physical device/endurance,
  historical restore and two-iPhone multiplayer requirements. No merge to
  main, deploy, spending, or waiver. Evidence: jw330-result.json.
