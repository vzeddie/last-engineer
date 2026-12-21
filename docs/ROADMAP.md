# Development roadmap

## Delivered in the prototype

- Preserved the v0.6 reference, built the separate Classic and hands-on routes, and published through GitHub Pages.
- Built one playable cargo voyage with direct manipulation, contextual internal dialogue, recoverable live electrical faults, a protected load test, and two working repairs through delivery.
- Connected four animated rooms. Salvaging a door lead changes which routes are open. Galley outages spoil food and drain clean water. Restoring service, returning relocated appliances and restocking in port provide recovery paths.
- Prototyped starter and specialist fasteners in a separate trial. The headless Godot comparison covers fastener labels and tool access. A browser/Godot production comparison remains open.
- Added model and Chromium regression tests, including a touch playthrough, mid-repair reload and a save migration for the hands-on voyage.
- Added cabin heat, morale and an espresso boost. The Outfitter sells spare parts and a serviceable cargo freezer. Repeatable produce, medicine and dry freight jobs pay per intact crate.
- Added Chapter Two on the same ship: a second fault (corroded return lead) that mimics a weak motor, a usable voltmeter with idle and loaded readings, a flathead that grants a donor-free repair, a refrigerated crate with a payout that depends on fridge uptime.
- Shared the hands-on service rules across the engine and four drive bays. Tapping an installed motor reveals its remaining physical attachments. The deck supports pinch, wheel zoom, pan and a whole-ship overview. The mixed-tool winch is a model test only.
- Added the Galley coffee machine with keyed seats, two captive plugs, two spring clips, a removable hose, an inline fuse, a solenoid pump and a heater. A working brew depends on the assembled parts.
- The ship fills the window with the notebook tucked away until opened. Players can check current interactions or enable labels in the menu.

## Next milestones

1. **Playtest decisions and pacing.** Observe a fresh player discovering a symptom, making a hypothesis and trying a repair. Measure where attention goes to part choice and consequences, and where repeat gestures dominate. Then try a second playthrough to see what still requires thought.
2. **Generalize proven mechanics.** Promote the minimum shared rules needed for a second fault or unfamiliar appliance. Separate reusable definitions from instances, formalize port types and attachments, and derive donor function from the same underlying rules. Preserve recovery and deterministic replay across save upgrades.
3. **Prove tool progression in a voyage.** Let a purchased tool reveal evidence or grant access the player can use. Try a specialist fastener that opens a new salvage opportunity without blocking the initial repair. Keep the catalog, pin comparison and notebook useful in both scenarios.
4. **Validate browser and Windows delivery.** Measure Godot web export and native Windows alongside the browser build before selecting a production engine. Compare first input, save/resume, touch, keyboard, performance and authoring effort on the same small fixture.
5. **Extend the ship after the core loop is ready.** Tune food and water losses against actual repair times. Playtest the cost of restoring ventilation against the risk of losing refrigerated cargo, then invest in replaceable art, avatar customization and animation. Additional contracts, economy, destinations, procedural content and general solvers follow.

## Guardrails
Do not invent a new game concept or implement everything in one change. Core mechanics > visuals > expansions. Real-world principles, game abstractions where appropriate; no arbitrary named recipes. Avoid dashboard density, WASD, survival micromanagement, external AI or required backend. Do not turn every inspection into repeated tab clicks. Maintain player agency and provenance. Keep code/test documentation current. Use small reversible changes and test deterministic failure and success cases.

## Open decisions

- How much repetition can be compressed while keeping individual fasteners and wires meaningful? Would targeted assistance give players more room to think?
- What should donor outages and live-service mistakes cost after the first voyage? The current time and ratings are playtest tuning.
- Which later tools should appear first? Does the voltmeter's two-probe flow read clearly on touch, and should probes clip to the motor terminals of an empty mount?
- Does Chapter Two's red herring feel fair? Watch whether players bench-test the motor, try a donor motor or reach for the meter first.
- How much fidelity should motor/load behavior and the ship clock gain before they help the player reason about repairs?
- Do measured Godot authoring and Windows benefits justify a port? What art scale and asset pipeline will the chosen runtime need?

