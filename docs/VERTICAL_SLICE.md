# Chapter One: Special Delivery

## Opening
Meridian is transporting cargo to a nearby orbital settlement. Start in engineering; normal hum gives way to a sputter and silence. No upfront diagnosis. Inspect engine exterior, decide whether to isolate power, open service panel, examine regulator, filter and circulation assembly. Visible evidence suggests failed motor (warm housing, odor, stationary shaft). Open drive cover, disconnect leads, release bolts, remove damaged motor.

## Rooms and equipment
The playable deck has four rooms, Engineering, Galley, Quarters and Workshop. Doors connect Engineering to Workshop, Engineering to Galley, Galley to Quarters and Workshop to Quarters. Each edge costs two flight minutes. Disabling the last door while shut forces a six-minute route through Engineering and Galley. A latched-open door remains traversable when its lead is removed.

The engine drive has a protected 12 V DC source limited to 5 A, an adjustable mount, a 5 mm driven shaft and approximate minimums of 1800 RPM and 0.16 N·m. Inspect the purifier, refrigerator, cabin fan and door controls for potential parts. Workshop has a protected supply, catalog and parts tray. An incomplete donor loses its service. In the hands-on voyage, loss of refrigeration or filtration depletes supplies over flight time. Taking the fan cuts ventilation. Without the brewer the engineer loses a familiar comfort. Both affect work time through morale.

## Play
Discover facts gradually and pin the pump requirements or an old motor for comparison. Inspect donors in place or move equipment to the workshop. Assess or test candidate parts, then consider mounting fit, shaft fit, wiring and load. Use an optional test pulse under load before securing the service covers. Failed attempts can reveal an open circuit, reversed polarity, a shaft mismatch, insufficient performance or a protection trip. The player chooses what to salvage and how to recover. After restoring propulsion, continue to dock and receive 240 credits. A portable voltmeter costs 80 credits. The clock advances from deliberate actions and reading is free.

## Acceptance
- First screen predominantly room and avatar, brief narrative cue, compact room nav.
- Hover/click physical objects; focused close-up reveals interior only after cover access.
- Individual fasteners, bolts, wire endpoints, mount and coupling matter; assisted mode preserves constraints.
- Inspector All and categorized views, persistent comparison, log and editable note tabs.
- At least two valid repairs, rejected incompatible configurations and recoverable mistakes.
- Service outages affect food, water and available routes. The flight clock explains cabin heat, morale and the current repair penalty.
- Finish cargo voyage and see tool progression.
- Local save/reset; no dependency on external service.
- Five-minute sessions make progress; investigate and repair should be fun even without rewards.

## Verification

The [regression suite](../README.md#regression-checks) covers the unchanged v0.6 reference, the assembly trial, the hosted room graph and both current repair routes. The browser tests use local Chromium, including emulated touch. The playtest still needs feedback on the pacing of the physical interactions and the quality of clues during failed experiments.


## Hands-on playtest

The root Pages route starts a separate voyage. The engineer knows basic circuit tracing and uses the workshop to learn the limits of unfamiliar parts. Thoughts follow the current observations and the last starter result. Players can skip the bench, try a hypothesis and recover from a failed repair. Keep both working routes discoverable without naming a winning donor in the tutorial.

The first kit has one Phillips driver. Both cover and mount screws are captive. The pump shares the engine isolator and breaker. Both can be reached from inside the pump. A protected **Test pump** pulse runs the pump under load without starting propulsion. The spring cradle grips for the pulse with zero, one or both mounting screws tight. Full operation still requires both bolts and the inner and outer covers secured. The pulse works on a separate supply while isolated and is inhibited by a breaker trip. Tray contents follow a moved appliance, and the inner service tray is reached through the engine. The pouch currently has no weight or slot limit. Automatic disassembly remains in Classic. The new voyage supports tap destinations and keyboard operation alongside dragging.

### Hands-on tuning and spoilers

The purifier motor spins at 3000 RPM but provides only 0.08 N·m against a requirement of 0.16 N·m. Its brass 4 ↔ 5 mm adapter can be taken independently. The fan uses a ship-standard R series drive cartridge. Its two-point frame matches the original drive. A magnetic coupling keeps fuel inside the pump head, away from the interchangeable dry motor. The 5 mm output fits directly. At 12 V and 4 A on the original leads the fan motor gives about 2,276 RPM at the simulated pump load, below its 2,400 RPM bench speed and above the required 1,800 RPM. Matching the stamp alone guarantees neither torque nor electrical compatibility. The frame is visible evidence and the solver still evaluates the installed parts independently of donor identity. The refrigerator cooling drive has a 4 mm shaft and a 24 V nameplate. At 12 V the simplified solver leaves enough speed and torque for the pump with the adapter. Taking both components costs two galley services. The original purifier solution remains playable in Classic.

The tested fridge and adapter route reaches port with spoiled meals and an empty tank. The tested fan route preserves both but loses ventilation. Watch whether players notice the clock lights, anticipate losses before committing to a long flight and decide to put a machine back. The current tuning adds one minute per manual repair step per exhausted supply. Free dock restocking replaces the supplies while leaving the machines in their actual state. Check whether the choice feels costly enough without making a first repair frustrating.

The browser suite plays through delivery on desktop and emulated touch Chromium, covering both donor routes, a partially disassembled reload, early release, sound generation and muting. It also checks separate saves, notebook persistence and observation filtering. Physical phone ergonomics, audio quality, Safari and Firefox need human playtesting.

# Chapter Two: Cold Chain

Chapter Two tests whether the rules from Chapter One support a second fault that needs a hypothesis, a useful test and a tradeoff instead of a procedure. It reuses the same four rooms and the ship exactly as the player left it.

## Opening

After delivery the dock offers a portable voltmeter (80 cr), a flathead screwdriver (30 cr) and a contract to carry frozen seed stock to Halden. The crate rides in the galley refrigerator and tolerates 90 minutes of flight with the fridge offline. The dock line and the engineer both say whether the fridge is running. Players who took the fridge drive in Chapter One can restore the fridge before departing. Time spent docked doesn't warm the crate.

Forty minutes out, the engine bogs down with the same message the weak purifier motor produced in Chapter One. The pump now reports a warm motor with no scorching or burnt smell. The obvious hypothesis, a worn motor, is wrong. The motor passes every bench test.

## Evidence

- **Voltmeter.** In an open drive the player clips a red and a black probe onto any two bus sockets or seated plugs. An idle reading shows the bus voltage, or zero when isolated, and no drop along any lead, because no current flows. With the probes left on, **Test pump** records a loaded reading. Each reading is kept on the drive's sheet by probe pair and condition.
- **Heat and smell.** A pulse through the bad joint adds "a faint smell of warm plastic" and records a warm plug on the affected lead.
- **Sight.** The corroded contact face is visible only once its motor-end plug is unplugged.

## Fixes and costs

| Route | Cost |
| --- | --- |
| Scrape the contact with the flathead at the bench | 12 min plus the walk. Needs the 30 cr tool. |
| Purifier return lead (18 AWG) | Clean water offline. |
| Door control lead (18 AWG) | Shortcut, if the door is closed. |
| Fridge lead (16 AWG) | Fridge offline. The crate warms for every remaining minute of flight. |
| Cabin fan lead (22 AWG) | Fails. The drive current exceeds the thin lead's limit. |

The shipment contains ten seed crates at 30 cr each. The first is lost at 91 cumulative warm minutes. Another is lost every 30 warm minutes thereafter. Warm time accrues for each simulated minute that starts with the fridge offline during the flight, including the remaining 200-minute leg after a restart.

### Chapter Two spoilers and tuning

The corroded lead is whichever lead joins the pump's negative bus socket at departure, normally the black engine lead. It gains 0.8 Ω of contact resistance as part of that lead instance, which follows the lead if it is moved. A scraped contact keeps 0.05 Ω. Under the pulse the meter shows about 3.2 V lost from bus − to motor − with the fan motor, and about 0.04 V on the positive lead. Both Chapter One drives fail under the fault and run after any of the working fixes. The values are playtest tuning for the fictional ship.

## Repeatable jobs and recovery

The dock offers three other jobs before or after Halden. The board quotes the maximum payment and warns about equipment, heat and supply risks before departure. Each job pauses after 60 flight minutes. Jobs do not automatically repair or reset appliances.

| Shipment | Working service at launch | First loss and interval in warm minutes | Remaining flight | Accepted payment |
| --- | --- | --- | --- | --- |
| Produce | Galley fridge | 25, then every 25 | 200 min | 8 × 25 cr |
| Frozen medicines | Workshop freezer | 12, then every 12 | 150 min | 6 × 60 cr |
| Machine parts | None beyond propulsion | No spoilage | 120 min | 6 × 15 cr |

For the fan salvage route, try buying the freezer (180 cr) and leaving the fan broken. At the checkpoint the cabin reaches 28 °C and the freezer trips. The six-minute breaker cooldown, reconnect and travel all count toward losing the first crate. The driver still works with low morale. A missing brewer, hot cabin, empty tank and lack of fresh meals each add a minute per manual step. A hot espresso offsets one for an hour. Test whether players repair the fan with the round spare (60 cr) before departure or take the risk.

For the refrigerator salvage route, the finned spare (85 cr) and adapter (20 cr) can restore the two donors while leaving the engine alone. A patch lead costs 15 cr. Stock is finite. Two dry deliveries pay for a freezer even after spending every credit. Flight durations, prices and thermal thresholds are initial tuning. Dry cargo damage, a travel map and a simulated market are outside this pass.
