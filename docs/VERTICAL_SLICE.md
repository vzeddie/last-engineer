# Chapter One: Special Delivery

## Opening
Meridian is transporting cargo to a nearby orbital settlement. Start in engineering; normal hum gives way to a sputter and silence. No upfront diagnosis. Inspect engine exterior, decide whether to isolate power, open service panel, examine regulator, filter and circulation assembly. Visible evidence suggests failed motor (warm housing, odor, stationary shaft). Open drive cover, disconnect leads, release bolts, remove damaged motor.

## Rooms and equipment
Engine, Galley, Quarters, Workshop in current HTML. Target layout also includes junction and shortcut door so closed disabled shortcut can cause longer travel. Engine drive has 12 V DC protected 5 A source, adjustable mount, 5 mm driven shaft, approximate minimum 1800 RPM and 0.16 N·m. Donors: purifier 12 V motor, 4 mm shaft plus adapter; fridge 24 V finned motor; cabin fan; wiring. Exact current prototype values in source; historical revisions differ. Workshop has protected supply/assessor, surface and parts tray. Each donor loses its function when physically incomplete.

## Play
Discover facts gradually; pin old motor or pump requirements. Inspect donor in place, open cover, remove parts or move appliance to bench. Assess, compare, test with protected supply. Mount replacement, secure fasteners, couple shaft, connect positive/negative supply terminals via suitable leads, close service covers. Try starter. Failure feedback grounded in actual missing connections, polarity, shaft, speed/torque or circuit limits. Two viable repair paths in v0.6; avoid giving player answers. Complete voyage, dock, deliver cargo and buy first portable diagnostic tool. Early failed experiments recoverable. Time advance deliberate, no ongoing countdown while reading.

## Acceptance
- First screen predominantly room and avatar, brief narrative cue, compact room nav.
- Hover/click physical objects; focused close-up reveals interior only after cover access.
- Individual fasteners, bolts, wire endpoints, mount and coupling matter; assisted mode preserves constraints.
- Inspector All and categorized views, persistent comparison, log and editable note tabs.
- At least two valid repairs, rejected incompatible configurations and recoverable mistakes.
- Donor loss visible; eventual actual comfort and route effects.
- Finish cargo voyage and see tool progression.
- Local save/reset; no dependency on external service.
- Five-minute sessions make progress; investigate and repair should be fun even without rewards.

## Verification baseline
v0.6 reported Node model tests and a headless Chromium full-playthrough test (injected HTML, not file-origin persistence). Re-run after changes. Current HTML is not final art, not a Godot project, not a full survival or economy sim. Preserve working prototype before expanding.


## Hands-on playtest

The root Pages route starts a separate voyage. The engineer knows basic circuit tracing and uses the workshop to learn the limits of unfamiliar parts. Thoughts follow the current observations and the last starter result. Players can skip the bench, try a hypothesis and recover from a failed repair. Keep both working routes discoverable without naming a winning donor in the tutorial.

The first kit has one Phillips driver. Both cover and mount screws are captive. The pump shares the engine isolator and breaker. Both can be reached from inside the pump. A protected test pulse runs the pump under load without starting propulsion. The pulse works on a separate supply while isolated and is inhibited by a breaker trip. Tray contents follow a moved appliance, and the inner service tray is reached through the engine. The pouch currently has no weight or slot limit. Automatic disassembly remains in Classic. The new voyage supports tap destinations and keyboard operation alongside dragging.

### Hands-on tuning and spoilers

The purifier motor spins at 3000 RPM but provides only 0.08 N·m against a requirement of 0.16 N·m. Its brass 4 ↔ 5 mm adapter can be taken independently. The cabin fan drive fits directly. The refrigerator cooling drive has a 4 mm shaft and a 24 V nameplate. At 12 V the simplified solver leaves enough speed and torque for the pump with the adapter. Taking both components costs two galley services. The original purifier solution remains playable in Classic.

The browser suite plays through delivery on desktop and emulated touch Chromium, covering both donor routes, a partially disassembled reload, early release, sound generation and muting. It also checks separate saves, notebook persistence and observation filtering. Physical phone ergonomics, audio quality, Safari and Firefox need human playtesting.
