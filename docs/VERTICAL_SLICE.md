# Chapter One: Special Delivery

## Opening
Meridian is transporting cargo to a nearby orbital settlement. Start in engineering; normal hum gives way to a sputter and silence. No upfront diagnosis. Inspect engine exterior, decide whether to isolate power, open service panel, examine regulator, filter and circulation assembly. Visible evidence suggests failed motor (warm housing, odor, stationary shaft). Open drive cover, disconnect leads, release bolts, remove damaged motor.

## Rooms and equipment
The playable deck has four rooms, Engineering, Galley, Quarters and Workshop. Doors connect Engineering to Workshop, Engineering to Galley, Galley to Quarters and Workshop to Quarters. Each edge costs two flight minutes. Disabling the last door while shut forces a six-minute route through Engineering and Galley. A latched-open door remains traversable when its lead is removed.

The engine drive has a protected 12 V DC source limited to 5 A, an adjustable mount, a 5 mm driven shaft and approximate minimums of 1800 RPM and 0.16 N·m. Inspect the purifier, refrigerator, cabin fan and door controls for potential parts. Workshop has a protected supply, catalog and parts tray. An incomplete donor loses its service and gives descriptive feedback. Time-dependent comfort and resource effects are planned.

## Play
Discover facts gradually and pin the pump requirements or an old motor for comparison. Inspect donors in place or move equipment to the workshop. Assess or test candidate parts, then consider mounting fit, shaft fit, wiring and load. Use an optional test pulse under load before securing the service covers. Failed attempts can reveal an open circuit, reversed polarity, a shaft mismatch, insufficient performance or a protection trip. The player chooses what to salvage and how to recover. After restoring propulsion, continue to dock and receive 240 credits. A portable voltmeter costs 80 credits. The clock advances from deliberate actions and reading is free.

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

## Verification

The [regression suite](../README.md#regression-checks) covers the unchanged v0.6 reference, the assembly trial, the hosted room graph and both current repair routes. The browser tests use local Chromium, including emulated touch. The playtest still needs feedback on the pacing of the physical interactions and the quality of clues during failed experiments.


## Hands-on playtest

The root Pages route starts a separate voyage. The engineer knows basic circuit tracing and uses the workshop to learn the limits of unfamiliar parts. Thoughts follow the current observations and the last starter result. Players can skip the bench, try a hypothesis and recover from a failed repair. Keep both working routes discoverable without naming a winning donor in the tutorial.

The first kit has one Phillips driver. Both cover and mount screws are captive. The pump shares the engine isolator and breaker. Both can be reached from inside the pump. A protected test pulse runs the pump under load without starting propulsion. The pulse works on a separate supply while isolated and is inhibited by a breaker trip. Tray contents follow a moved appliance, and the inner service tray is reached through the engine. The pouch currently has no weight or slot limit. Automatic disassembly remains in Classic. The new voyage supports tap destinations and keyboard operation alongside dragging.

### Hands-on tuning and spoilers

The purifier motor spins at 3000 RPM but provides only 0.08 N·m against a requirement of 0.16 N·m. Its brass 4 ↔ 5 mm adapter can be taken independently. The cabin fan drive fits directly. The refrigerator cooling drive has a 4 mm shaft and a 24 V nameplate. At 12 V the simplified solver leaves enough speed and torque for the pump with the adapter. Taking both components costs two galley services. The original purifier solution remains playable in Classic.

The browser suite plays through delivery on desktop and emulated touch Chromium, covering both donor routes, a partially disassembled reload, early release, sound generation and muting. It also checks separate saves, notebook persistence and observation filtering. Physical phone ergonomics, audio quality, Safari and Firefox need human playtesting.
