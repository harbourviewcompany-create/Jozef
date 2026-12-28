# JW346 — directed movement submission diagnostics, independent candidate

Exact PR8 parent: 2677cfd45b309944288691fd67bf2655e90186fb.
Base main: d3d38365752a518a5b42ae613a4d576cac0958c0 (merged PR6).
User-reported screen-relative joystick defect: issue #7. PR8 remains draft/HOLD.
JW345 stage clipping remains an independent candidate, not a dependency.

## Design and tests

The original profile input metric stopped at command admission. It cannot
certify joystick-to-picture latency. Retain it and all other existing budget
values unchanged. Record solo 3D admitted movement, exact durable receipt,
and the first successfully submitted *changed* transform in the commanded
direction. Compare successive submitted positions (reversal cannot count
an unchanged pose). Canvas returns the actual safe camera transform used
for rasterization; unsuccessful worker submissions never mark progress.
GPU samples after successful renderer return; this is a submitted actor
transform, not physical scanout or a guarantee of visible pixels if occluded.
Separate durable latency from submission latency. Explicitly account for
coalesced revisions, interruptions, invalid admissions, overflow, and
pending work; none may produce a passing report. Bound storage to 64
pending identities and 512 samples. No simulation, persistence, cadence,
quality, or security policy changes. Shared/forwarded movement is reported
separately and not certified by this metric.

Browser gate covers 120 trusted browser-delivered joystick presses per
first-person backend/engine. Independently timestamp pointer delivery and
the renderer-submission marker observer, retain all raw samples and
accounting on failure. Enforce p95 <= 100 ms in both timing views and no
unaccounted admissions. The trusted mouse test is not native multi-touch or
physical display certification. No performance-gate relaxation.

Local evidence: npm test passed 195/195 (including 5 additional deterministic
movement latency tests). Strict boundary/type/build passed. Browser spec
syntax and Playwright discovery passed (4 cases, both engines/backends).
No functioning local browser binary in this execution environment; hosted
browser workflow required. No claim of browser success, native device
certification, or measured performance improvement yet.

## Integration decision

Only consider integration after exact hosted evidence, independent diff
review, and existing WebKit frame/simulation/resource budgets pass.
PR8 and private preview have not been changed.
