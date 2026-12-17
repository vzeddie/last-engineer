# Design history and living specification

The numbered revisions come from the original design Page. Later development decisions follow them in [Browser playtests after v0.6](#browser-playtests-after-v06). For current behavior and review instructions, see the [handoff](HANDOFF.md).

# Design specification · v0.1

Status: working design, approved for exploratory prototyping. Implementation details remain provisional.

## 1. Vision

A hopeful hard-science-fiction engineering adventure presented as a charming pixel-art spacecraft dollhouse. You are a stranded engineer who understands, dismantles, repurposes and rebuilds physical machinery. Realistic consequences, forgiving interactions. No external AI, accounts, backend or mandatory online services. Browser-first, Windows fallback.

## Player experience

Short sessions, pause at any point, no daily obligations. A customizable avatar with skin tone, hair, clothing and name represents the player. Select rooms and objects rather than holding movement keys. The avatar automatically walks to targets, carries appliances, tinkers and reacts to conditions. Assisted actions accelerate repetitive tasks; manual actions expose actual attachment points, fasteners and terminals. Both perform the same simulation commands and consume equivalent simulated work time.

## Core loop

Explore the ship → operate or inspect equipment → diagnose using observations and measurements → decide what to sacrifice → dismantle → assess parts → connect and test → deploy → experience downstream consequences. No universal scan-and-repair button. The assessor identifies component families and measurable specifications but does not recommend the solution. Failed experiments should teach something. Early missions have recoverable mistakes and alternatives; no surprise fatal spirals.

## Physical realism and abstraction

Structural: screws, clips, bolts, shafts and mounts; no thread simulation. Electrical: initially protected low-voltage DC, voltage/current/polarity, resistance, wire gauge, power capacity, motor load and fuses. Ground is reference/protective connection, not always negative. Mechanical: shaft diameter, torque, speed, coupling. Thermal: heat generation, capacity and heat transfer. Fluid: pressure, flow, reservoirs and pumps. Containment: intact housings and compatible connections; omit worn seals and gasket maintenance. Never model arbitrary recipe compatibility. No claim that simplified equations constitute real repair instructions.

## Living ship and human needs

Fan provides local thermal comfort; purifier replenishes clean water; fridge slows spoilage; lights support visibility; doors affect routing. Needs change over simulated hours rather than real-world time; rest, hydration, nutrition, comfort affect task time or precision, not arbitrary stat punishment. Food illness is a later, clearly telegraphed possibility. Salvaging door controls preserves the door's last physical position when power/control is lost in the initial fictional door design. Closed doors block traversal and increase travel time via alternate paths. Provide reversible repairs and emergency redundancy. No avatar walking controls, inventory grind or constant micromanagement.

## Presentation

Eventually isometric 2.5D pixel art, warm retro-futuristic palette, visible mismatched repairs, character reactions and gentle humor. Initially flat 2D placeholder sprites, room cutaway and orthographic workbench. Visuals separate from physics. Asset metadata: sprite key, size, pivot, depth anchor, hit polygon, port anchors, removable layers, animation state names; an art collaborator or another artist can replace sprites without altering behavior. Character animations: idle, walk, carry, push, inspect, tinker, celebrate.

## 2. Technical architecture

Definitions are immutable data; instances have unique IDs, location, condition, installed parent, configuration and discovery state. A physical object is an assembly graph with structural, functional and containment edges. Disconnecting an edge removes the relevant capability, not the object. Every part has one location and ownership; moving or dismantling never duplicates parts. Exposed ports have type, direction where applicable, ratings and anchor IDs. Wire instances connect two electrical terminals with resistance determined by length and gauge. Assemblies declare required attachment/containment constraints but no appliance-to-appliance repair recipes.

## Simulation contract

Fixed-step deterministic simulation, seeded scenario generation, command queue and separate renderer. Initial electrical model: protected DC source + two-wire single-load circuits; later series/parallel nodal solver. For a brushed motor use winding resistance, back-EMF and torque constants with mechanical load, speed and thermal state; prototype may use approximate performance curves explicitly labeled. Wire R = rho L/A, Vdrop = IR, heat = I²R. Fuse trips before dangerous sustained load in beginner missions; later damage accumulates thermally. Mechanical coupling requires matching interface or adapter. Fluid solver uses simplified pump head/flow curves and resistance, thermal solver uses lumped energy balance. Coupled solvers iterate with bounded steps; conserve resources and track energy within declared abstractions. Never hardcode a named donor as a solution.

## Data and commands

ComponentDefinition: id, family, visual_variants, ports, parameters, behavior_key. ComponentInstance: id, definition_id, location, parent_id, condition, identified, state. Edge: id, kind, endpoints, attached_hardware. Room: id, bounds, neighbors. Door: room endpoints, physical_state, actuator/control references. Actor: appearance, room, task, needs. Commands: inspect, move, open, detach, attach, assess, connect, disconnect, energize, stop, advance, rest. Commands validate reachability, availability, power isolation and compatibility; commit atomically. Serialize versioned state with stable IDs, seed, discovery, graph, clock and avatar. No executable scripts inside content definitions.

## Platform and implementation plan

Godot 4 stable, GDScript, Compatibility renderer, 2D scenes; web export static files on GitHub Pages, Windows export fallback. Keep simulation as plain data and pure calculation services independent of scene nodes. Scene layers: ShipMap, RoomView, Actor, Interactable, Workbench, HUD. Resource files or JSON catalog for definitions; signals for state updates. Test browser persistence, touch, WebGL support and performance before committing to web distribution. No Godot project or export has been verified yet. Prototype in standalone HTML to validate interactions first.

## 3. Vertical slice — Meridian

Opening: fuel circulation motor burns out during a routine survey. Rescue is possible eventually, but restoring propulsion is preferable. Five rooms: workshop, galley, quarters, junction, engineering. Route loop: workshop–galley–quarters–junction–workshop; engineering branches from junction. A door control panel on workshop–quarters shortcut is a donor. Doors can be open or closed before salvage. No manual movement controls.

## Equipment and puzzle

Cabin fan (5 V low torque, thin wire), fridge (24 V higher torque, heavier wire), purifier (12 V medium torque, shaft adapter), shortcut door controller (wire and switch/control board), workbench, assessor, test supply, failed pump and ship DC bus. Visible differentiated motor silhouettes, two terminals and shaft clues. Objective: adequate fuel flow with correctly matched drive, direction and voltage. Intended first solution: purifier motor + coupling + appropriate wires. Alternative: fridge motor with 24 V supply if available and suitably rated wire. Fan motor alone should be inadequate. All success conditions evaluated by generic properties. Donor costs persist: water reserve, food preservation, heat comfort and path length. Allow reassembly and reversible experiments; protected tests in introductory mode.

## Vertical slice acceptance

Player can choose avatar appearance, click room, see avatar transition, inspect objects, move them to bench or dismantle in place, extract individual parts, assess them, test electrical behavior, install compatible motor and wires, observe calculated pump output, and see consequences. At least two viable solutions; one route inconvenience; one reversible failure; no obligatory tutorial. Reset and local save. A five-minute session should make meaningful progress. Art placeholders are explicitly not final.

## 4. Implementation sequence

A: data catalog, unique instances, graph invariants and unit tests. B: room map, automatic avatar movement and context actions. C: assembly/bench and assessor. D: electrical/mechanical model and pump acceptance. E: needs, routing and reversible consequences. F: persistence, tutorial hints, web export verification. G: replace art and add animations. Defer full fluid networks, arbitrary circuit boards, procedural ships, complex survival, detailed screws and rich animation until the vertical slice is fun.

## Open decisions

Working title; exact art resolution; degree of manual wiring; motor model fidelity; time compression; whether the fridge uses a realistic sealed compressor assembly or a serviceable fictional spacecraft refrigeration unit. Prototype uses serviceable modular appliances for playability; acknowledge this departure from typical consumer hardware. Verify all engineering examples and avoid implying that game procedures are safe real-life repairs.

## Revision v0.2 — Discovery-first interface (supersedes earlier dashboard-style UI)

The v0.3 prototype exposed too much technical information at once. The player should experience the ship as a 2.5D point-and-click adventure, not a status dashboard. Use 2D sprites projected into an isometric/dimetric room as placeholders. The room is the main interface; avatar, machinery and physical objects dominate the screen. Hover outlines interactable objects; on touch, first tap selects. Click opens a compact contextual action menu (Inspect, Operate, Move, Open panel, Disassemble in place, as applicable). Animate avatar approaching and performing the action; assistance skips repetitive manipulation, never the engineering decision. Close contextual UI by clicking the world or changing room. No permanent inventory grids, giant explanatory panels, omniscient equipment labels or global needs dashboard.

### Opening and discovery sequence

Start in the engine room during normal operation. The engine winds down, animation and sound diminish, and the avatar notices the change. No explicit fuel-pump diagnosis or repair checklist. The player examines the engine, opens an access panel, then individually inspects visible regulator, fuel filter, pump and other modules. Observation reveals evidence such as a hot housing, odor, a nonrotating shaft or abnormal readings. Measurements or manufacturer markings reveal relevant properties. The diagnosis is inferred rather than given by a universal scan. On opening the pump, the motor and coupling become accessible. Other rooms contain normal appliances in their physical context; their internals and specs are not displayed until examined or opened. The assessor may identify a loose part and reveal measured or documented parameters; it does not name a recommended replacement.

### Progressive disclosure and component information

Maintain discovery state per instance/property. Exterior inspection shows appearance, visible markings and behavior; opening reveals children and connections; targeted assessment reveals relevant fields with provenance (observed, label, measured, unknown). A small object inspector has applicable categories only: Condition, Structural (mounts/fasteners), Mechanical (shaft, speed, torque), Electrical (voltage, current, polarity, wire gauge), Fluid/Containment (ports, pressure, seal presence). Default to Condition; never show all categories simultaneously. Unavailable information is unknown, not fake precision; a multimeter does not measure rated torque or safe voltage by itself. Explain unfamiliar concepts on demand next to the field, without tutorial walls. All constraints still exist in the simulation even when hidden. Discovery is not an arbitrary unlock or progression gate.

### Vertical-slice UX acceptance

The first screen contains the room, avatar, unobtrusive room navigation, and one short narrative cue. Hover/tap highlights a physical object. Context actions and one focused detail panel replace global controls. A panel can be opened to expose several independently selectable modules. At least one fault can be inferred from observable evidence before an assessor is used. Salvaging is a deliberate physical action; donor equipment visibly loses functionality. Technical fields appear only after access/inspection, grouped by domain. Player can dismiss all overlays. No upfront solution disclosure. Preserve v0.3 simulation tests separately; test this interaction and information architecture before expanding simulation depth.

## Revision v0.3 — Appliance close-ups, engineering notebook and workbench

Keep the v0.4 room projection, avatar scale and automatic approach speed as the interaction baseline; user liked these. Room view shows intact physical equipment, not scattered or exploded internals. Clicking Inspect/Open enters a dedicated appliance view with a back action. Show the exterior first; opening a cover reveals only what is physically visible behind it. Click individual parts, remove obscuring layers, disconnect connections and optionally rotate to alternate views. Removed parts occupy a tray or inventory; installed parts stay in position. Assisted disassembly may execute repetitive known steps, but must not identify hidden parts automatically or bypass access constraints. Use layered 2D placeholder illustrations with independent hit regions and attachment anchors.

### Information language

Apply consistent semantic accents to meaningful labels and values, not entire paragraphs: structural blue (mount dimensions, screw types); electrical burnt orange (voltage, current, polarity, wire gauge); mechanical purple (speed, torque, shafts); fluid teal (flow, pressure); containment/seals muted green (seal type, housing integrity); condition neutral with amber/red warnings and explicit status text. Use high contrast variants for dark and light backgrounds and textual category names/icons so color is never the sole cue. Measurements keep units. Do not color ordinary descriptive prose or imply importance purely from category. Applicable tabs only; condition defaults. Distinguish observations, nameplate ratings, catalog data, measurements and player hypotheses.

### Engineering journal

A collapsible notebook, accessible from any room, is a persistent automatic record of discovered facts. Primary hierarchy Room > Appliance > Assembly > Part, with searchable reverse indexes by part family/type and individual instance, plus breadcrumbs Part > Type > Original appliance > Original room. Preserve origin and current location independently when a component moves. Show only encountered/identified information; unidentified parts may have descriptive names. Deduplicate facts by instance, field and source; record changes and test conditions as timestamped observations rather than overwriting history. Expand entries on demand; allow pinning and side-by-side comparison of selected measurements. No recommended solution, omniscient facts or arbitrary skill unlocks. Keep journal hidden until requested.

### Player scratchbook

Separate from automatically generated journal. Free-form editable notes with player-created, renameable and reorderable tabs; simple plain text/Markdown, optional links to discovered objects, local persistence per save. Player may copy or pin evidence from the journal but the game never silently edits their notes. Never make note-taking mandatory or evaluate prose. Opening/closing notebook does not advance simulated time.

### Inspection vs workbench

In-place inspection: observe exterior, operate safe controls, read markings, access normal service panels after isolation, inspect reachable internals, detach accessible parts if the player has basic tools. No forced transport for simple operations. Portable basic measurements (continuity and voltage at designated test points) may be available with an appropriate tool; no invented specifications. Workbench: stable fixture, complete access/alternate views for portable equipment, parts tray, precision measuring tools, deeper teardown, controlled protected power supply, controlled mechanical load tests when equipment supports them, continuity/resistance measurements, wire cutting/stripping/termination, assembly/joining, and test-fitting. Assessor is a separate tool at the bench: identifies family via visual features and catalog matches, reports known label/catalog specs or actual supported measurements with provenance. It cannot magically measure a maximum voltage or rated torque from appearance alone. Large fixed machinery remains in place; portable tools and recovered subassemblies travel to it. Use the same component graph and command validation for both contexts; tool capabilities, access and support determine available actions rather than bespoke appliance rules. Easy/assisted mode can fast-forward carrying or testing setup but preserves simulated time, tool requirements, results and consequences.

### Next prototype acceptance

A room contains intact selectable objects; selection opens a focused appliance scene, exterior before service cover. Internal parts stay physically installed until detached. At least one component can be investigated in place, then tested at the bench with additional evidence recorded automatically. Show semantic colors only in context; notebook and player scratchbook can be opened independently and dismissed. Maintain current avatar movement feel. Prioritize UX over adding new physics, and preserve the previous prototypes as separate experiments.

## Revision v0.4 — Voyage progression and first level

Long-term loop: accept a cargo contract, depart, manage ship and personal needs during a finite voyage, diagnose emergent failures, improvise repairs, reach a local destination, deliver goods, earn credits, buy equipment/spares and restore sacrificed amenities before the next voyage. Time is simulated, not a real-world obligation; no offline deterioration. Use local spaceflight and plausible travel distances rather than suggesting interstellar travel in a few literal hours. Progression comes from acquiring physical tools and equipment, alongside player knowledge. Start with basic visual inspection and hand tools; acquire a voltmeter, then a multimeter and specialized test fixtures through purchases or salvage. Each tool unlocks its actual measurement capabilities, not arbitrary knowledge gates. Existing ratings on labels remain readable. Never gate basic first-level solvability behind a purchase.

First level: a short local cargo flight aboard Meridian. Engine winds down unexpectedly. Player starts in engineering, investigates closed housing in a dedicated view, opens service panel, identifies abnormal behavior and removes defective motor. Donor appliances in galley/quarters offer different physical properties and comfort tradeoffs. Workshop supports catalog identification and appropriate testing. Journal records only discoveries; scratchbook is user-authored. After a viable repair, advance remaining voyage time, dock and deliver cargo; show a modest credit reward and a preview of future equipment progression. Time advancement is deliberate rather than a constant countdown. For the next prototype use one handcrafted solvable level, placeholder 2.5D sprites, simplified DC motor/shaft calculations and limited needs effects. Full economy, additional contracts, arbitrary networks, actual fasteners and Godot migration remain deferred. Avoid global status dashboards.

## Revision v0.5 — Quick inspection and part comparison

Every object inspector offers an All specifications tab alongside Condition, Structural, Mechanical, Electrical and applicable other categories. All specifications presents a compact vertically scrollable sheet grouped by semantic domain, showing only discovered fields with units and optional provenance. Preserve the player's preferred inspector mode across objects. Allow pinning a held component, installed component, or assembly requirement sheet as a reference from either inspector or discovery log; pin persists across room changes and appliance close-ups. Compare with current inspected object in a side-by-side table aligned by normalized property keys and units, with mismatches emphasized separately from semantic colors. A compact selector allows choosing a reference from the pouch or journal without leaving the current appliance. Compare mode supports All or individual categories, swap reference, unpin, and dismiss. Distinguish unknown measurements from absent properties; never reveal undiscovered specs. Differences in ratings do not by themselves establish compatibility: a donor motor may have a different rating yet satisfy the actual pump requirements. Allow comparison against the host assembly requirements as an alternative. No auto-recommendation or solution spoilers. For narrow screens use compact columns with horizontal scrolling if needed; ordinary room view remains uncluttered.

## Revision v0.6 — Physical repair vertical slice and extensibility

Prototype implementation separates a pure JavaScript model from SVG presentation and contextual commands. Individual part locations, cover fasteners, motor mounting bolts, wire endpoints and shaft collars are persistent state. Remove motor only after disconnecting both leads and releasing mount; fit replacement, secure bolts, connect supply/motor terminals and close covers before starting. Circuit evaluation uses simplified DC voltage drop, current limits, polarity, approximate speed and torque, and mechanical fit; these are game abstractions, not real-world repair guidance. Workbench tray supports catalog identification and protected voltage tests. Comparison offers All and category views with pinned discoveries; on wide screens scene and inspector sit side-by-side. The single-level voyage ends with cargo delivery and a portable voltmeter purchase.

Verification: Node model tests cover two repair paths, reversed polarity, missing connections, incompatible shafts, insufficient speed, inaccessible facts, catalog assessment and purchase. Chromium headless interaction test completes one full voyage through the UI with part comparison, bench testing and terminal connection; no uncaught JavaScript errors observed. Browser test uses injected HTML because direct navigation is blocked in the test environment, so local-file origin storage remains unverified.

Architecture debt before production: separate reusable definitions from unique instances (current handcrafted catalog uses one ID for both); formalize typed ports and structural/functional/containment edges; replace mount counts with stable individual fastener IDs; make generic assembly constraints and tool capabilities data-driven; add atomic assisted operations, explicit power isolation and donor reassembly; normalize property keys and units and migrate versioned saves; introduce room/door graph and needs/resource simulation; expand from a protected single-load DC model to coupled domain solvers when justified. Current donor effects are descriptive, purchases are illustrative, motor sizing is approximate, and the only fully installable assembly is the engine drive. Do not mistake UI experiments for production architecture. Preserve scenario tests as behavioral contracts for eventual Godot port. Prioritize core mechanics, then visuals, then expanded systems and voyages.

## Browser playtests after v0.6

| Milestone | Decision and reason |
| --- | --- |
| Pages and assembly trial, `385de92` | Keep a runnable v0.6 reference and deploy a browser build with a menu, AI disclosure and a separate trial. Prototype specialist tool access with fasteners that can gate a cover or a single attachment. |
| Animated rooms, `66d8cc8` and `bd3839a` | Selecting a visible appliance counts as inspecting it. Make the ship a connected place, with automatic walking through pneumatic doors and a lit current room. Salvaging a door's control lead should change the route if the door was closed. |
| Tutorial, `348afe8` and `f4e5065` | Enlarge the scene for tablets and desktops while preserving a compact phone layout. Tell the tutorial as the engineer's internal dialogue. The protagonist can reason about familiar machinery and still learn what unfamiliar parts can do. |
| Hands-on voyage, `e401782` | Repeated action buttons made removing the pump wiring frustrating. Start with a single selected screwdriver, hold to turn with animation and sound, pull individual plugs, and use the tray and pouch as real destinations. Keep the earlier hosted voyage and save accessible through Classic. |
| Risk and load, `0b0de0c` | The gestures felt more physical but still rote. Let the player choose to work live and face consequences for lead order and unsafe work. Make the purifier motor fail under fuel-pump load, stamp the 4 ↔ 5 mm adapter visibly, give the player a protected load test and allow direct packing into the pouch. Both the fan route and a route using the refrigerator drive with an adapter remain viable. |

The owner wants early exploration with a constrained kit and later breadth through tools and transferable knowledge. A player should be able to infer what an unfamiliar appliance might contain and test whether its components meet their needs. Future voyages should build on that learning.
