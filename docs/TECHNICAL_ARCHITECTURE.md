# Technical architecture — target, not current implementation

## Runtime
Browser-first, self-contained, offline-capable. Godot 4 + GDScript + Compatibility renderer is the preferred production candidate, with Windows fallback. Validate web export, persistence and performance before committing; no Godot project exists yet. The HTML prototype is a behavioral reference. Do not require a backend or external AI. Keep static deployment possible. No requirement that Godot export be a single HTML file.

## Model
Separate immutable definitions from unique mutable instances. Definitions: family, parameters with units, ports, behaviors, compatible constraints, visual key/variants. Instances: stable ID, definition ID, parent/location, condition, configuration, physical state, discovery. One part has one location; moving never duplicates. Use typed ports and separate structural (fasteners/mounts), functional (electrical/mechanical/fluid/thermal/signal) and containment (housing/seal) edges. Assemblies are nested graphs down to practical primitive boundary. Each attachment/fastener has stable identity. Disconnecting removes capability; housing access controls visibility and manipulation. Use data-driven constraints, not hardcoded named donor compatibility.

## Commands
Inspect, move, open, detach, attach, assess, connect, disconnect, energize, stop, advance time, rest. Validate reachability, accessibility, tool capability, power isolation, physical fit, unique ownership, connection types and state. Atomic commit or unchanged state; assisted operations execute same validated transitions. Separate UI selections from simulation state. Explicit failures return actionable physical evidence, not just invalid recipe. Use deterministic testable model independent of scene nodes; events/state changes drive renderer. Stable units and property keys, versioned save migrations.

## Physics
Start protected low-voltage DC single-load circuits. Wire properties: length, copper resistance by area/gauge, insulation rating, termination and condition; R=rho*L/A, voltage drop=I*R, heat=I²R. Positive/negative distinct from ground/reference. Motor voltage/current, polarity, winding resistance, back EMF, torque/speed and mechanical load. Prototype uses approximate scaling; later couple motor/load curves and thermal effects. Check circuit protection and mechanical fit (shaft diameter, adapter, mounting, direction). Avoid claiming simplified thresholds are real-world ampacity or repair guidance. Later support arbitrary circuits via nodal solver, fluid pressure/flow/head curves, thermal lumped energy balance, signals and controllers, conservation within model assumptions. Fixed-step or deterministic bounded event/time stepping. Never infer compatibility solely from matching ratings. Unit tests for solver and invariants.

## Tools and discovery
Capabilities independent of tool location. Field inspection: visible labels, basic hand tools, accessible panels/parts after safe isolation, portable measurements when tool available. Bench: stable fixture, all-side access, parts tray, precise measuring, controlled protected power, load fixtures, wire prep, joining, test-fitting. Assessor identifies via catalog/features and supported measurements; not magic. Tool purchase unlocks capabilities. Evidence stores instance, property key, value/unit, source, time, conditions, uncertainty. Preserve original provenance separately from location. Player hypotheses distinct from recorded observations.

## Ship simulation
Room graph with doors as controlled edges; actual reachability and travel duration depend on physical door state, with alternate paths. Auto avatar navigation, no direct movement inputs. Resource/needs simulation derives from appliance outputs and elapsed time, not donor ID. Model thermal comfort, water replenishment, food spoilage, rest and storage. Deliberate time progression; no offline decay. Voyage contracts, shops and local saved state. Seeded scenario generation later, validate at least one feasible recovery path before presenting.

## Presentation
Renderer sees state but does not own it. Room, avatar, interactable, appliance close-up, workbench, HUD and notebook layers. Assets reference metadata (see ASSET_GUIDE.md). Render independent from physics and fixed-step simulation. Browser touch/keyboard access and responsive comparison. No unnecessary permanent panels.

## Existing debt
v0.6 handcrafted catalog conflates definitions/instances; scalar mount counts rather than stable bolts; host-specific requirements; engine-only installation, no full donor reassembly; simple direct room navigation, descriptive needs; approximate motor sizing, no full circuit/fluid networks; tool purchase demonstration only; placeholder art. Treat tests as behavioral contracts, not code structure to preserve blindly.

