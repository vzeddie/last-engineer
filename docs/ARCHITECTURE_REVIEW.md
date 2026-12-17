# Meridian architecture review and implementation proposal

This review evaluated the [v0.6 baseline](../index.html) at `3fd43b7`. Its findings, donor results and proposed milestones describe that snapshot. The playable browser build, verification and open questions are tracked in the [project handoff](HANDOFF.md). The headless Godot experiment compares fastener labels and tool availability. Production engine selection remains open.

**Keep the prototype playable. First prove that a player can dismantle, test and restore a donor using the same rules as the pump.** That experiment tests whether the architecture can support improvisation. Improving the room renderer first would leave the hardest question unanswered.

Use [current design](GAME_DESIGN.md), [technical goals](TECHNICAL_ARCHITECTURE.md) and [Chapter One](VERTICAL_SLICE.md) as the target. Follow [roadmap](ROADMAP.md) order and keep [art metadata](ASSET_GUIDE.md) replaceable. [History](DESIGN_HISTORY.md) explains the intent. Earlier donor values and inspector defaults have been superseded.

## What worked in v0.6

The first script exports Meridian without DOM dependencies. Its state is serializable, time advances explicitly, access follows enclosing covers, and evaluate uses physical parameters. The second script already separates temporary focus and wire selection from saved state. Keep the room-first interaction, exterior before internals, automatic approach, evidence pinning, independent notes, recoverable experiments and short journey to a first tool.

I exercised the unmodified scripts in memory. These results are developer fixtures, never player hints.

| Check | Observed result |
| --- | --- |
| Node commands, original engine leads, fan motor | Starts, delivers, buys voltmeter, 160 credits left |
| Same with purifier motor and collar | Same successful outcome |
| Refrigerator motor on the current supply | Insufficient speed |
| Chromium over local HTTP, synthetic DOM click events, assisted removal, fan route, reload | Docked with 160 credits, no uncaught page errors |
| Inspect fan closed, open, then closed again | Closed cover but latest observation still says open |

At the reviewed commit, the history mentioned prior tests but no runnable suite was tracked. These checks were exploratory. Synthetic events bypass physical hit testing. They do not establish touch, keyboard, direct file storage, offline reload, Windows or Godot support. The current fan works with engine leads despite the older proposal for an inadequate fan. Preserve both working paths until balance is explicitly revisited.

## Architecture issues found in v0.6

| Source in index.html | Consequence and proposed change |
| --- | --- |
| def, fresh, children, origin (lines 6–33) | A catalog key is also a particular object. Initial parent, current location, drive and coupling can disagree. Spawn distinct instances from definitions. Keep provenance immutable and derive installed equipment from current attachments. |
| act, evaluate, donorOffline (lines 34–63) | The model accepts some arbitrary open hosts, the UI offers installation only on the pump, and donor status requires original part IDs. Express available mounts and output requirements as data. Test an interchangeable replacement with a new ID. |
| bolt, assistOpen, run (lines 36–58, 92) | Two drawn bolts share a counter. Assistance runs multiple mutations and can charge again for released screws. Use stable fastener IDs and one transaction for the remaining work. Check isolation on the current connected assembly, independent of birthplace. |
| facts, record, availableFacts, factTable (lines 59–62, 83–84) | Global deduplication loses a return to a prior condition. Display strings double as keys and quantities. Fit gauge results appear without checking a tool. Record typed observations and compare known evidence only. |
| fresh, inspect, context, render (lines 28, 67–95) | Initial All conflicts with the current Condition default. Tabs come from recorded facts, so simply changing the default could hide other categories. Derive applicable tabs from visible affordances without revealing values. Rendering also writes saves and silently ignores failures. Separate presentation from persistence. |
| travel, move, rest, voyage, click | Travel is constant, moving equipment is one way, salvage cues are text, and docking targets minute 360 even after long repairs. Define travel, actual appliance services and voyage progress separately. |

## Proposed boundaries

Keep one small simulation package, one Meridian content pack and thin platform adapters. Avoid a general engine framework, a scripting language for content or parallel production implementations.

1. **Content and identity.** Validate plain data at load. Definitions declare family, unit-bearing parameters, typed ports, mount requirements, behavior key and visual key. The scenario supplies unique IDs, initial placement, faults and routes. Two identical motors share a definition and retain independent condition, location and history.
2. **World and connections.** Each instance has one owning location, such as a room, tray, pouch or assembly. Reject cycles. Keep structural attachments, functional connections and containment separate. A wire is one object with two independently detachable ends. Ports reference instance and local port IDs with type, direction and capacity. A cover controls access. Check dangling references, duplicate occupancy and impossible ownership after every commit and load.
3. **Actions.** Ask the model for visible actions and submit a command with explicit targets. Validate reachability, access, available tools, isolation and fit against current state. Apply to a temporary copy, verify invariants and commit once with elapsed time, observations and events. Reject invalid requests without state or clock changes. A valid starter attempt that fails physically can consume time and expose a symptom. Assistance composes the same primitives, costs and checks. Animations never commit work.
4. **Simulation.** Begin with the existing protected single-load DC approximation. Separate circuit continuity, polarity, lead drop and limits from shaft fit, load speed and torque, then derive useful output. Keep rated values distinct from operating estimates. Compare numeric results with declared tolerances. Use deterministic bounded steps only when time advances. Reading, pausing and offline time cost nothing. Defer general networks until a level needs them.
5. **Knowledge.** Produce observations from visible markings, catalog matches and tools available in context. Store instance, property, quantity/unit, role (required, rated or measured), source, conditions, uncertainty and time. Suppress consecutive duplicates for the same evidence stream, retain A → B → A. Derive latest views and history separately. Pins reference IDs. Distinguish unknown from inapplicable. Preserve original assembly breadcrumbs and resolve current location separately. Notes remain player-owned.
6. **Presentation and storage.** Give views a filtered snapshot and events. Bind hit regions and removable layers to stable IDs. Keep transient focus outside saves. Store versioned world, scenario version, clock, evidence, notes, pin, preferences and avatar. Validate before loading, preserve the last good save and report storage failures. Use a separate key from meridian06. Decide whether to offer legacy import after testing representative snapshots. Never overwrite the reference save.

## Runtime choice

**Use browser-native tooling for baseline tests and the first small model experiment. Keep Godot 4 as the preferred production candidate pending a measured comparison.** Decide before expanding the model across the ship. Port the small experiment once if Godot wins. Share scenario data, command traces and expected outcomes across runtimes, without assuming JavaScript runs unchanged in GDScript.

| Criterion | Browser-native | Godot 4, typed GDScript, Compatibility renderer |
| --- | --- | --- |
| Mechanics and iteration | ES modules with checked JSDoc, Node tests and existing JS behavior. TypeScript is optional if schema complexity warrants a build. | Plain data and calculation classes can run headless. Requires translating and maintaining the behavior contracts. Keep Nodes outside the model. |
| Discovery UI | DOM, SVG and CSS suit tables, editable notes, keyboard focus and responsive layouts. | Control scenes can compose overlays. Verify text input, scrolling, accessibility and focus on exported builds. |
| Visual production | Existing SVG is enough for the slice. Layering, animation authoring and hit-region tooling become team responsibilities. | Scene editor, 2D animation and reusable scenes could reduce later art integration work. Test a replacement asset with unchanged mechanics. |
| Distribution | Static files, browser storage and explicit offline caching. Windows browser is straightforward. A native executable needs a packaging decision. | Native Windows export is attractive. Web adds engine download, WebAssembly, WebGL 2 and browser-backed storage constraints. Test single-threaded export first on ordinary static hosting. |

**Decision experiment.** After approval, run the same small room, removable cover, donor, comparison, editable note and save round trip in both candidates. Use the same placeholders and target devices. Record exact versions, compressed download, cold time to first input, frame time during interaction, memory, and effort to add a second instance. Agree on target hardware and performance budgets before measuring. Verify a static HTTPS deployment, reload after closing the tab, offline restart after first load, denied storage, narrow touch layout and keyboard-only operation. Check Windows launch and persistence on Windows. Keep browser-first delivery mandatory. A native fallback cannot compensate for a broken browser build.

Choose Godot if it meets those requirements and the authoring or Windows benefits justify the port. Otherwise continue browser-native and revisit only with evidence of a production bottleneck. Delete neither reference nor fixtures. No backend, accounts or external AI.

## Implementation sequence after discussion

Each row is a reviewable milestone. Keep new experiments separate from index.html. Stop at the runtime decision before building a second full game.

| Order | Deliverable | Evidence required to move on |
| --- | --- | --- |
| 1 | Characterization harness for the unchanged model and browser | Replay both successes and one full UI voyage. Cover inaccessible facts, reversed polarity, open leads, missing collar, insufficient speed, protection, bench versus catalog, pin, notes, reload and reset. Mark known defects separately from behavior to preserve. |
| 2 | Small headless assembly experiment | Remove and restore one donor. Swap an equivalent instance. Reject occupied ports, inaccessible targets and unsafe servicing. Prove one location, stable bolt identity, rollback on late failure, manual/assisted time parity from partial states and save round trips. |
| 3 | Bounded runtime comparison above | Review measurements and choose one production runtime. Compare normalized state and reason codes after each trace, independent of rendering and wording. |
| 4 | Playable repair loop in that runtime | Share field and bench actions across donor and drive. Test both working repairs, recoverable failed attempts, reassembly, evidence history, tool limits and no hidden facts. Save mid-repair and resume to the same outcome. |
| 5 | Consequences and complete Chapter One | Add junction and alternate route. A disabled closed shortcut costs travel time, an open one stays traversable. Prove interrupted water production or comfort changes over simulated time and recovery on restoration. Deliver cargo once, purchase and use a portable tool. |
| 6 | Playtest and stabilize | Observe a fresh player making progress in five minutes without hints. Check automatic movement, touch, keyboard, comparison, pause, persistence and repeatable completion. Resolve mechanics and usability issues before art production. |

**Then visuals, then expansion.** Replace placeholders using pivots, depth anchors, hit polygons, port anchors and removable layers. Add avatar and repair animations without changing simulation traces. Defer new contracts, procedural generation, broad economy, complex survival and coupled circuit, fluid and thermal solvers.

## Decisions for discussion

- Should the fan remain viable with the original leads? Recommend yes for regression continuity. Any rebalance needs two verified alternatives.
- How much manipulation should be mandatory? Recommend individually addressable fasteners and wire ends, with assistance for repetitive work and player control over routing and part choice.
- Does a native Windows executable matter for the first release? This changes the weight of Godot's strongest distribution advantage.
- Should repairs consume flight progress while propulsion is stopped? Recommend a separate ship clock for resource use and travel progress driven by actual propulsion, with no real-time deadline.
