# JW336 — verified host recovery and startup backing integration

Production HOLD. Base PR6 6862ad3dfaf0ed9b0c7b41ef0aee9d52536d55f7;
main 61d59c95257b862edd2603578142b05ed9a9bb63. Integrate the isolated JW335
parent 7228e1b53d0069fb9e6cd2784073197b4b0037c5 and minimal initial Canvas
backing only, after exact-head lease comparison. Hosted JW335 strict/kernel
passed; browser 52188745641 227/1/2, sole failure Canvas p99 74ms vs 66.7ms.
Actual live outage/quick restart regression passed. Local final strict/build/
kernel 159/159 and startup 2/2. Prior source and all evidence retained.

Baseline local Canvas 0/3. Five candidate groups (A–E) did not consistently
pass unchanged acceptance: 2/3, 0/3, 0/3, 1/5, 0/4. Exact pixel/depth checks
alone cannot authorize a performance claim. Revert all speculative
renderer algorithm changes; preserve raw measurements, failed A/A wide
cross-context pixel comparison, rejected patches, hosted artifact digest
and decisions under production/evidence/jw336-canvas/. No threshold,
resolution, cadence, sample or historical save changes.

Next: require all six exact-head workflows on integrated SHA; investigate
cold Canvas/compositor separability and benchmark a generation-owned
worker raster pipeline with exact picking, cancellation, atomic publication
and input-to-visible latency rather than weakening the acceptance contract.
Native iPhone, actual input-visible, 30-minute heap, two phones and
historical restore remain open. PR6 draft, no main merge/deploy/spend.
