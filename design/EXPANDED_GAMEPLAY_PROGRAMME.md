# Expanded gameplay programme — owner-approved design scope

This is a design annex, not a competing execution queue. docs/DEVELOPMENT_ROADMAP.md remains authoritative. Implement through independent reviewed PRs; no merge or deployment authorization implied.

## Primary tracks
- JW355 / PR9: Founding Valley only. Integrated exploration, gathering, inventory, crafting, construction, introductory objectives. Preserve existing authority.
- Game engine: professional movement, collision, animation, interaction, audio; extend existing contracts after stabilization, coordinate with PR10.
- JW360: optional consent-based player likeness (local/private by default, no required face upload), persistent skills and attributes, activity-driven progression, customization. Sports progression contracts only; sports implementation separate.
- JW370: versioned geography, regional streaming, bounded resources, exploration.

## Dependent independent scopes
| Initiative | Scope | Prerequisites |
|---|---|---|
| JW380 | Autonomous citizens and settlements | spatial runtime, character interactions |
| JW390 | Civilization and historical eras | citizens, construction, economy |
| JW400 | Sports and careers | character progression, economy, environment |
| JW410 | Engineering and invention | construction, production, technology |
| JW420 | Dynamic ecosystems | geography, citizens, agriculture |
| JW430 | Family history and achievements | durable event provenance and restore |
| JW440 | Transportation and vehicles | physics, geography, production |
| JW450 | Education and knowledge | character skills, citizens, technology |
| JW460 | Businesses and ownership | economy, citizens, production |
| JW470 | Architecture and interiors | construction, interaction, spatial runtime |
| JW480 | Society and relationships | citizens, durable identity |
| JW490 | Dynamic adventure director | objectives, exploration, progression |
| JW500 | Creative engineering sandbox | engineering, physics, production |

Cross-cutting requirements: optional generational continuity, world/asset/animation/mission authoring tools, simulation debugger, automated gameplay agents, save compatibility, adaptive performance, procedural content. No duplicate world authority or synthetic rewards. All activities use canonical durable commands and replay. Preserve historical saves, private multiplayer, zero recurring cost, production HOLD, JW354 preview and production gates. No physical-device certification inferred from browser automation.

Each implementation PR requires explicit dependency checks, actual source, focused and integrated regressions, exact-head evidence, independent review and separate merge authorization. Do not open speculative implementation PRs before dependencies are understood. This annex records scope only; no gameplay implementation or tests are claimed.
