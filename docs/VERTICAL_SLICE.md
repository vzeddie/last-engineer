# Chapter One: Special Delivery

## Opening
Meridian is transporting cargo to a nearby orbital settlement. Start in engineering; normal hum gives way to a sputter and silence. No upfront diagnosis. Inspect engine exterior, open service panel, examine regulator, filter and circulation assembly. Visible evidence suggests failed motor (warm housing, odor, stationary shaft). Open drive cover, isolate, disconnect leads, release bolts, remove damaged motor.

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

