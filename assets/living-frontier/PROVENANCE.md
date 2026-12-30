# The Living Frontier — original geometry provenance, version 1

All geometry in `game/frontier-assets.ts` was authored as original procedural
source for JW310. No third-party model, texture, animation or audio was copied,
fetched or embedded. The palette develops the project's existing slate, moss,
amber, timber and stone direction. Vertex colors require no texture residency.

The regional asset combines deliberately composed three-tier mountain silhouettes
and deterministic stands of seven-sided conifers and birches. Ground samples come
from the caller's authoritative world. Mountains are a distant scenic backdrop,
not mineable terrain. Keep skyline outside interaction and streaming/collision
boundaries; never use it to claim authored canonical mountain geography. Water is
an explicit separate asset and must only be placed at an established watercourse.
Vegetation/boulders remain noninteractive presentation; they are not resource
nodes and must not be promoted as such until integrated into world authority.

Buildings are visual kits for actual canonical settlement entities. The original
family models use distinct proportions and palettes. Procedural limb motion is
joint-centered; this initial source is not a claim of a production skeletal
animation pipeline. The renderer owns all returned arrays and GPU resources.

Enforced source budgets: 24,000 regional decoration triangles, fewer than 3 MiB
combined position/normal/color buffers for the supplied deterministic generator,
4,000 triangles per building, 1,500 per family character, no textures or external
asset requests. Runtime owners must also enforce aggregate scene budgets.

Tests validate deterministic output, finite coordinates, normalized normals,
color range, detached ownership and malformed-input rejection. Actual screenshots,
visual comparison and physical iPhone acceptance remain separate gates.

### JW401 adventure family variant
`adventureCharacterMesh` in `game/frontier-assets.ts` is original procedural
geometry authored for Reborn. It uses fixed low-poly ellipsoids, boots, coat,
pack, hair and facial facets. The owner-provided Valley reference informed
readability and interaction proportions; none of its model, texture or other
third-party payloads are incorporated into this public repository. The existing
v1 assets remain unchanged; this opt-in variant uses the same 1500-triangle cap.
