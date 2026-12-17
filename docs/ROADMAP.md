# Development roadmap and Codex handoff

1. Preserve and run v0.6 as regression reference. Read current design/architecture/vertical slice and historical discussion. Test existing behavior; identify mismatches between current prototype and spec.
2. Build robust reusable simulation core: definitions vs instances, typed ports, stable fasteners, graph invariants, command validation, atomic assisted operations, versioned saves, tests. Decide Godot port timing after validating core and web export; no unnecessary rewrite without a working regression baseline.
3. Generalize physical assembly, donor reassembly, electrical isolation, tool capability and evidence. Preserve discovery-first interface, pin comparison and notebook. Keep one handcrafted scenario.
4. Implement real room/door connectivity and modest resource/needs coupling; demonstrate actual consequences of salvage, reversibility and multiple viable repairs.
5. Validate complete single level and browser/Windows feasibility; accessibility, save/resume and tests. Iterate until core loop feels good.
6. Improve visual assets, character creation and animations with replaceable artwork. Then expand equipment, contracts, economy, destinations, procedural solvability, complex solvers. Do not front-load expansion.

## Guardrails
Do not invent a new game concept or implement everything in one change. Core mechanics > visuals > expansions. Real-world principles, game abstractions where appropriate; no arbitrary named recipes. Avoid dashboard density, WASD, survival micromanagement, external AI or required backend. Do not turn every inspection into repeated tab clicks. Maintain player agency and provenance. Keep code/test documentation current. Use small reversible changes and test deterministic failure and success cases.

## Open decisions
Working title, asset resolution/style specifics, exact time compression, depth of manual wiring and fasteners, modular spacecraft refrigeration vs actual sealed compressor, accurate enough motor/load models, eventual browser/Godot implementation choice. Future economy/procedural systems are design intent, not implemented features.

