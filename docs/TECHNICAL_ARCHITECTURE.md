# Technical architecture

The first sections describe the target for a maintainable simulation. [Hands-on chapter on Pages](#hands-on-chapter-on-pages) describes what currently runs.

## Runtime
Browser-first, self-contained, offline-capable, with a Windows fallback as a goal. The current production candidate is Godot 4 with GDScript and the Compatibility renderer. The assembly trial has a headless GDScript comparison for fastener labels and available tools. A full engine decision still needs a browser and Windows export comparison that validates performance, persistence, accessibility and authoring effort. The target supports static deployment without a backend or external AI.

## Model
Separate immutable definitions from unique mutable instances. Definitions: family, parameters with units, ports, behaviors, compatible constraints, visual key/variants. Instances: stable ID, definition ID, parent/location, condition, configuration, physical state, discovery. One part has one location; moving never duplicates. Use typed ports and separate structural (fasteners/mounts), functional (electrical/mechanical/fluid/thermal/signal) and containment (housing/seal) edges. Assemblies are nested graphs down to practical primitive boundary. Each attachment/fastener has stable identity. Disconnecting removes capability; housing access controls visibility and manipulation. Use data-driven constraints, not hardcoded named donor compatibility.

## Commands
Inspect, move, open, detach, attach, assess, connect, disconnect, energize, stop, advance time and rest. Validate reachability, accessibility, tool capability, physical fit, unique ownership, connection types and state. Use power state to determine the consequences of a valid live action. A valid attempt can commit a fault. A rejected command leaves state and time intact. Assisted operations should execute the same transitions. Keep UI selections separate from simulation state, expose actionable evidence and drive presentation from state changes. Use stable property keys, explicit units and versioned save migrations.

## Physics
Start protected low-voltage DC single-load circuits. Wire properties: length, copper resistance by area/gauge, insulation rating, termination and condition; R=rho*L/A, voltage drop=I*R, heat=I²R. Positive/negative distinct from ground/reference. Motor voltage/current, polarity, winding resistance, back EMF, torque/speed and mechanical load. Prototype uses approximate scaling; later couple motor/load curves and thermal effects. Check circuit protection and mechanical fit (shaft diameter, adapter, mounting, direction). Avoid claiming simplified thresholds are real-world ampacity or repair guidance. Later support arbitrary circuits via nodal solver, fluid pressure/flow/head curves, thermal lumped energy balance, signals and controllers, conservation within model assumptions. Fixed-step or deterministic bounded event/time stepping. Never infer compatibility solely from matching ratings. Unit tests for solver and invariants.

## Tools and discovery
Capabilities independent of tool location. Field inspection: visible labels, basic hand tools, accessible panels/parts after safe isolation, portable measurements when tool available. Bench: stable fixture, all-side access, parts tray, precise measuring, controlled protected power, load fixtures, wire prep, joining, test-fitting. Assessor identifies via catalog/features and supported measurements; not magic. Tool purchase unlocks capabilities. Evidence stores instance, property key, value/unit, source, time, conditions, uncertainty. Preserve original provenance separately from location. Player hypotheses distinct from recorded observations.

## Ship simulation
Room graph with doors as controlled edges; actual reachability and travel duration depend on physical door state, with alternate paths. Auto avatar navigation, no direct movement inputs. Resource/needs simulation derives from appliance outputs and elapsed time, not donor ID. Model thermal comfort, water replenishment, food spoilage, rest and storage. Deliberate time progression; no offline decay. Voyage contracts, shops and local saved state. Seeded scenario generation later, validate at least one feasible recovery path before presenting.

## Presentation
Renderer sees state but does not own it. Room, avatar, interactable, appliance close-up, workbench, HUD and notebook layers. Assets reference metadata (see ASSET_GUIDE.md). Render independent from physics and fixed-step simulation. Browser touch/keyboard access and responsive comparison. No unnecessary permanent panels.

## Prototype debt

The built site still draws its catalog and DC solver from the v0.6 inline script. Catalog IDs double as instance IDs. Individual screw states in the hands-on layer feed the solver's legacy count. The pump and donor functions still have host-specific checks, and the evidence records are largely display strings. Save migration handles the current revision but is coupled to the scenario. Doors affect routes. Refrigeration and filtration affect stores. A simple cabin heat model influences morale and compressor cutouts. Use the existing behavior tests when extracting reusable rules.


## Hands-on chapter on Pages

`pages/build.mjs` keeps the previous hosted game at `classic.html`. The root page reuses its inline solver, room graph, pixel deck and tutorial controls. It adjusts the page-local motor catalog before creating or resuming a save. `chapter/build.mjs` assembles the standalone HTML. This build still depends on recognizable boundaries in the reference scripts. Run the generated-page browser tests after changing those boundaries.

- `chapter/model.js` adds atomic actions to the reference model. Each action runs on a copy. A rejected action leaves the previous state and time intact. Locations identify the single owner of each physical part. The two mounting screws are tracked individually and mirrored into the count used by the reference solver.
- `chapter/input.js` owns pointer capture, keyboard holds, drag previews, cancellation and generated Web Audio. Only completed gestures submit actions. `chapter/surface.js` shares one coordinate system for artwork, sockets and paths. `chapter/controller.js` renders the current view and handles persistence. `chapter/thoughts.js` derives dialogue without executing commands.
- `meridian.hands.v1` keeps the new voyage separate from `meridian06`. Tool selection, trays and notes persist. In-progress gestures are transient. Specialist drivers have capability definitions, but the first voyage uses Phillips hardware throughout. New hardware needs a matching visible head design and a reachable source for its tool. Specialist rewards, richer donor simulation and multi-voyage progression remain future work.

### Service rules

The playable engine housing and four drive bays use [chapter/service.js](../chapter/service.js). Each profile declares cover and mount drives, the receiving shaft diameter in mm, and keyed DC supply and motor ports. A shared supply names its root housing. The pump therefore uses the engine breaker. The registry validates these declarations against the catalog and driver capabilities at startup, then freezes them. The handoff between the two models keeps the current save format.

- A captive screw is identified by housing, group and index. Preserve array order across artwork and save changes. One mounting screw can use a specialist bit while its neighbors remain accessible. Check the housing and the cover before reporting any bit.
- The location in `parts` determines what is installed now. The original catalog parent is provenance. `restraints` returns null for inaccessible or inapplicable parts, an empty list for a free part and the visible plug ends, tight screws and adapter otherwise. The same query drives motor movement, selection outlines and tutorial observations. A lead dangling from the motor still holds it.
- `sockets` reports unoccupied contacts for one side of an exposed bay. Reversed polarity remains a physical possibility. Breaker hazards use a complete path regardless of polarity. Donor operation additionally needs correct polarity, secure hardware, a fitted shaft, a working motor, the appliance in its original room and live power. The donor check still approximates performance. Pump load tests use the separate DC solver.
- Submit mutations through `execute` in [chapter/model.js](../chapter/model.js). That layer owns the transaction, tray or pouch destination, breaker consequences, observations and flight clock. An invalid attempt discards the working copy. A valid live mistake can commit a trip. The legacy solver reads a bolt count derived from the individual mount states.

#### Adding equipment

1. Define a unique housing and its initial parts in the playable catalog. Keep the root v0.6 reference intact. Add a profile to `shipAssemblies()`. For an existing motor mechanism, start with `drive()` and override only the differences. Add a migration for existing saves before shipping new instances or changing fastener indices.
2. Keep physical rules independent of placement. Supply the deck anchor, artwork, service layout and matching visible fastener heads separately. See [the art guide](ASSET_GUIDE.md). Offer a reachable tool before making a new mechanism mandatory.
3. Exercise the new profile with the same commands players use. The winch in [the model tests](../tests/hands.test.cjs) demonstrates a mixed Phillips and Torx mount, rejected attempts without time loss, direct packing and reinstallation. It is a test fixture only. Verify service access, recovery, visible clues, save and resume, mouse and touch.
4. A drive bay supports one motor, two DC contacts per side and one optional adapter. Component bays support keyed seats and captive retainers as described below. Belts, solder joints, fluid simulation and multi-load circuits remain future work. The door control and workbench remain separate. The catalog still uses one ID per instance, and room capacity, presentation and voyage effects still require authored changes.

### Component bays and the Galley brewer

[chapter/modules.js](../chapter/modules.js) defines a second service profile. The two kinds of bay share cover hardware, reachability, the restraint query, the atomic action boundary, time, power protection, local trays and the pouch. The brewer uses a reciprocating plunger, so the engine cannot accept its pump as a shaft motor.

- Each named seat accepts a part kind. The first version requires a unique kind per seat in a housing. The installed part is looked up from current locations. The catalog parent tracks provenance. A bridge declares which seats it joins. It holds both until lifted and requires both fittings to be present when reinstalled.
- Each captive clip or plug names its seat. A latch action changes one boolean. The seated fuse has integral spring contacts. Taking the fuse releases them together. Operating a plug live commits the change and trips this machine's breaker. The plug is a captive connector, so it cannot be used as a loose wire in another drive.
- The brew switch requires power and a secured cover. A failed cycle costs one simulated minute and reports the first observable symptom. A working cycle costs three minutes and 60 ml from the tank. The switch rejects a cycle below 60 ml. A failed diagnostic draws no water beyond normal flight consumption. The current abstraction models continuity, retention and a complete water path. It has no pressure, thermal damage, fatigue bonuses or coffee inventory. The voltmeter only works on exposed drive contacts.
- Payload version 5 retains the `meridian.hands.v1` key. Version 1 first receives the earlier rating corrections. Version 2 then gains the housing, cover, four items and captive latch states. Version 3 gains full stores once, without retroactive charges for past flight time. Version 4 gains a temperate cabin, unsold stock and a seed identifier on existing cargo. The migration preserves warm minutes, credits and prior deliveries. Existing locations and notes survive. Current saves resume without rebuilding any removed parts.
- The model tests cover the retrofit, rejected commands, live trips, bridge dependencies and distinct fault symptoms. Chromium tests strip and rebuild the brewer, including a reload while empty, on touch and desktop. Actual device ergonomics still need playtesting.

### Galley stores

- `chapter/stores.js` persists integer `stores.water` in ml and cumulative `stores.warm` in flight minutes. It reads actual service through `donorOffline`. Isolation, a tripped breaker, a loose cover, a missing connection or moving a machine out of its room can interrupt service. The `return` command uses the existing route and adds eight minutes for handling.
- On a successful command, `execute` applies the elapsed minutes using service at the start of the action. Finishing a repair restores service for the next action. The 600 ml tank drains at 4 ml per minute without filtration and gains a net 8 ml per minute with it. Three meals spoil at 90, 180 and 270 cumulative minutes without cooling. Freight has its own timer and payout rules.
- Each exhausted supply adds one minute to each manual repair step in flight, including loosening or seating hardware, handling attachments and cleaning a contact. These minutes also count toward crate warming. Travel and diagnosis keep their normal costs. Docking pauses depletion, refill and repair penalties. Brewing still draws water. Optional free `resupply` resets stores only. The departure leg counts as flight.
- `chapter/stores-view.js` reads `supplies` for the clock, warnings and illustrated dialog. Forecasts run the same rest, voyage or departure command on a copy. No wall-clock timer advances stores. Tests cover both donor routes, repair and return, stock limits, reload, old saves, forecasts and dock recovery in the model and Chromium. Balance and reachability on physical phones need playtesting.

### Morale and the port

- `chapter/stores.js` saves heat as 0–120 minutes above the 22 °C baseline. Each flight minute without ventilation adds one unit. A working fan removes two. Each ten units represents 1 °C. The 28 °C threshold affects work anywhere aboard. Dock air resets heat. This is a gameplay proxy for heat rejection.
- Derive morale from heat, brewer service, water and meals. Each problem costs 25 points. A successful espresso offsets one problem for 60 flight minutes. Subsequent shots refresh the timer. Each missing 25 points costs a minute per manual step in flight. The supply delays above are included in morale and charged once. The simulation uses the pre-action state, so repairing a machine or sipping coffee benefits later actions.
- `chapter/port.js` defines an inventory of physical instances, prices and contract terms. Unsold stock lives at Dock. A purchase changes ownership by moving a part to the pouch or moving the assembled freezer to its reserved Workshop spot. Its leads, cover, drive and mounts use the regular service profile. The two tool purchases grant capabilities as before. No duplicates, automatic fitting of loose parts, resale or replenishment yet.
- Story progression is separate from the active cargo job. Departure verifies working propulsion and required cooling, then advances the outbound leg. For food and medicine a hot cabin trips the assigned compressor at the checkpoint. The player can choose to continue or restore cooling. This cutout is checked once per run. The seed fault only occurs on the Halden contract.
- The manifest derives intact quantity from cumulative uncooled minutes, the first loss threshold and the loss interval. At arrival the last leg accrues before settlement. The receipt records count, unit price and earned credits once. Dock work leaves cargo and receipts unchanged. The original dry delivery retains the reference solver’s 240 cr reward. Forecasts simulate a command on a copy of the save.
- `chapter/port-view.js` renders contracts and stock from model queries. `chapter/art/freezer.svg` is embedded for offline use. Its Workshop hit area and outline live in `chapter/deck-art.js`. The freezer uses a custom shield and the existing compressor cradle texture. Browser tests exercise purchase, access, breaker recovery, payout and reload on emulated touch Chromium.

### Deck camera and discovery

[chapter/deck.css](../chapter/deck.css) fills the viewport with the deck scene. The space between the floating controls and the tutorial defines the safe frame for the active room. The artwork keeps its proportions. Outer rooms can extend past the screen. Whole ship fits the entire route into the frame.

[chapter/camera.js](../chapter/camera.js) stores a center in deck coordinates and a scale in the transient view. The canvas and buttons share the transform. A resize observer recomputes framing when the controls wrap or the tutorial changes height. A pinch or wheel event anchors the zoom at the gesture. Dragging seven CSS pixels or using a second contact cancels activation. Travel interpolates between the two room frames for each crossing. Whole ship keeps the overview fixed. Returning from service keeps the previous view. Camera movement costs no flight time and never edits saves.

The Highlight button and H key toggle the current room’s outlines and names. The overlay uses the same deck transform as the canvas and ignores pointer input. It clears on room changes and service entry. Keyboard focus still identifies a control with Highlight off. All four doors have a button on both sides. The two directions share one threshold, one outline in the furnished wall’s coordinate system and the same route calculation as the room buttons. The Workshop shortcut has a separate control panel on each side. Losing power while closed still forces the six-minute detour.

`pages/ship.js` builds a walking path from the actor’s feet through the two approaches and the threshold. Distance along the path drives the stride, door leaves, hiss and room lighting. Only the travel command changes the voyage clock. Ambient effects read power, assembly state and engine running state. Reduced motion places the engineer at the destination immediately and holds a fixed frame. Chromium checks all eight directions on an emulated phone, keyboard travel in both camera modes, and rotor movement before and after isolating the fan.

[chapter/interactions.js](../chapter/interactions.js) builds the optional menu list from rendered, enabled workspace buttons when the menu opens. New equipment needs accessible names on its controls. Keep hidden components out of the interactive scene until exposed. The browser stores the optional labels separately under `meridian.hands.hints`. Removing visible labels leaves the hardware and its accessible names intact.

The notebook opens above the active view, with a single page at widths up to 900 CSS pixels. The cover animation runs only when motion is permitted. Chromium tests cover viewport changes, pinch, wheel, drag, the notebook, the help list and label persistence. Device ergonomics and Safari remain unverified.

### Chapter Two

`depart` moves a docked Chapter One save into Chapter Two in place. The save gains `chapter`, `cargo.warm` and an `ohms` contact resistance on one lead instance. Older version 2 saves read as Chapter One. The chapter's `evaluate` wraps the reference solver and subtracts the extra I·R drop. The meter computes node voltages from the same approximate current and the reference copper table, which is copied into the chapter model. `execute` accrues cargo warm time from the pre-action fridge state.

### Motion and depth

The controller still re-renders the service view from state. Parts and plugs carry a stable `data-key`. For lifts, installs, transfers, plug changes and covers, `transition()` in `chapter/controller.js` measures each keyed element, renders, then plays it from its old position with the Web Animations API (FLIP). A removed cover is kept as an inert copy that lifts away with its captive screws. Browser View Transitions were tried and rejected because Chromium routes all presses to the root element while one runs, which drops fast screw holds. Reduced motion skips every animation. Depth comes from a separate lid layer, drop shadows, cylindrical part shading, a soft-light lamp and a small mouse parallax on the frame.

### Live servicing

The hands-on model uses one breaker per supply. An edge is complete when its two ends join a supply and motor. Opening the positive leg of a complete live circuit, closing it last, or turning a mount screw with the circuit live trips the breaker. The attempted change still commits. Invalid actions leave state untouched. Moving a shaft adapter with the drive connected and live trips its guard. With propulsion running, backing out a cover screw trips the panel interlock. A six-minute cooldown and reset leaves the drive isolated. No real arc energy, injury, tool damage or thermal model is simulated.

The protected pulse runs the same solver with the cover checks satisfied on a temporary state. It records the last reading on the pump sheet. It consumes one game minute and cannot start propulsion. The motor ratings and fault costs are playtest assumptions.

The storage key stays unchanged. Payload version 2 upgrades version 1 saves in place, preserves notes and part locations, updates discovered motor specifications and drops obsolete fridge speed tests. Existing running or delivered voyages retain their progress. Future starts use the current ratings.
