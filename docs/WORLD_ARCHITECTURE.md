# World architecture
Canonical integer x,y,z voxel coordinates; 2D fixed-z slices; stable entity IDs; seeded generation and sparse edits. Commands validate against revision and actor; reducers are deterministic and atomic. Renderers consume read-only projections. Fixed-step simulation and chunk budgets follow the initial playable slice.
