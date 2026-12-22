# Art and interaction guide

The hosted deck currently uses Canvas pixel rooms, an animated engineer and pneumatic door transitions. The active room is illuminated and adjacent rooms are dimmed. Desktop and tablet layouts give the deck and inspector more space. Small screens keep a compact deck view with an optional zoom. Reduced motion skips travel animation while preserving route time.

Use the [Meridian interior reference](MERIDIAN.md) for room continuity, instrument states and sound timing in the opening.

## Illustrated deck and field kit

The hands-on voyage embeds AI-generated WebP sheets in the standalone build. The Classic voyage retains the original pixel renderer. Keep the artwork separate from the simulation and from interaction targets.

- `cabins.webp` contains four furnished rooms. Equipment shares the perspective, wear and lighting of the surrounding room. `relocated.webp` shows the same rooms with the fridge, purifier and fan moved into the Workshop. Both atlases are 1536 × 1024. `machines.webp` supplies notebook illustrations.
- In `chapter/deck-art.js`, `moved` defines the regions to swap when equipment moves. The Galley purifier and its counter are drawn together from the occupied or empty sheet, shifted 37 units left and 14 down along the wall to clear the Engineering door. Keep both versions aligned with the purifier outline and button. Composite only the regions whose donor is in the Workshop. Check individual moves and all three together. Keep the cases of adjacent appliances clear of each region.
- Use 480 × 310 room coordinates throughout. Each `fixtures` entry gives the bottom center, width and height of a button. Trace the casing separately in `outlines` for Highlight. Check both the outline and the button on a narrow phone. Leave enough surrounding space for touch. `framing` allows an off-center room to keep its outer equipment reachable.
- `crew.webp` holds three engineer poses, the door and the shortcut panel. The renderer removes the near-black matte, tints the suit from appearance settings and slides the leaves behind a clipped frame. `pages/ship.js` owns travel timing, lighting and route selection. The original renderer handles loading and decode failures.
- Keep the two openings in the Quarters tile of `cabins.webp` clear for the animated doors. Each `wallDoors` entry in `chapter/deck-art.js` uses the destination room as the outer key and the adjoining room as the inner key, following the deck link direction. The bottom center (`at`) anchors the door, walk and button. Optional `approach` points guide the engineer around furniture. The approach in the source room anchors the walkway. Both directions reuse the outline stored in the wall owner’s room. The clip path keeps the fan and bed in front of the jambs. The horizontal crop offset (`sightline`) selects the view into the adjoining room when the door opens. Check the left door with the fan both in place and moved.
- The Workshop renderer shifts the lamp and vise along the bench to make space for the Engineering door. Check that its doorway clears the bench, test supply and all three relocated appliances. Test both ends of every link in Highlight and with labels hidden.
- The cabin rotor samples the painted fan inside its fixed guard. Keep its hub centered if the tile changes. The rotor, filter bubbles and running engine movement follow the corresponding equipment state. Room lights read the animation tick independently of the simulation clock.
- `orbit.webp` supplies the ship backdrop and menu illustration. `kit.webp` contains the canvas roll, pockets, tools, notebook, tray and paper. Keep the crops in `chapter/interface.css` aligned when changing this sheet. Add future tools to `kitSlots` in `chapter/kit.js` with an appropriate crop and accessible name.
- The roll and inspector can collapse independently. The three painted pockets are scenery. Inventory wraps to additional rows and the model still owns every part. The bench uses its own instruments. Notebook sketches reuse the decoded equipment crops and part art. All observations remain selectable text.

Check the layout with a loaded pouch, the meter equipped and a long log on a phone. Check animated and reduced-motion travel, especially the latched shortcut, after editing door or crew art.

## Engineer’s thoughts

The hands-on guide crops the tinted crew sprite from the deck for its portrait. Keep the animated text separate from the fixed close and book buttons. Desktop service views put the bubble over the observation sheet in the right column. Narrow layouts place it above the controls. Measure the deck camera after the thought wraps to preserve a phone’s zoom and pan. Reduced motion disables both entry and bobbing. Check a dismissed thought, the saved Tutorial switch and manual topic selection independently.

## Service views

Service close-ups combine WebP artwork, SVG leads and HTML controls with shared coordinates for artwork, ports and hit regions. Screws show hold progress and a raised loose state. Plugs can be pulled by either end. Live positive contacts glow amber, the bus shows its state in text, and the shaft adapter has visibly different bores stamped with their sizes. Test pulses and faults give visual feedback alongside text and optional sound.

The hands-on engine uses five AI-generated WebP layers in `chapter/art/`. The build embeds them in the standalone HTML. The orange lid slides off the interior. The pump lid uses a crop of the teal cover from that same interior. The bare cradle remains when the player removes the motor. The burnt motor and clean replacement are separate sprites. Each salvaged motor retains its housing when installed in the pump.

The cabin fan and water purifier use AI-generated square atlases in `chapter/art/quarters.webp` and `chapter/art/filtration.webp`. Each has an open bay above a removable cover and a separate motor sprite. The fan guard uses the brightness of the metal as a mask. Leads and the motor remain visible behind the guard without interactive controls. The purifier lid leaves the filter bowls visible and exposes a left-facing motor and adapter. Both covers accept a tap or a drag after the two screws are loose. The blades, speed dial, gauge and filter bowls are scenery.

Keep the crop positions in `chapter/donors.css` aligned with `serviceCovers` and `driveLayouts` in `chapter/surface.js`. Check all four plugs, loose lead positions, adapter clearance and motor label orientation after editing a layout. The control positions are shared by mouse, touch, keyboard and meter probes.

The galley fridge uses a separate AI-generated atlas in `chapter/art/galley.webp`. The three regions show the bay, removable grille and finned motor. The motor follows the part into the pouch, bench and pump. In the fridge its shaft faces the coils, its mounting screws sit on the lower rails, and its leads run to the terminal block on the right. The coils and compressor are scenery for now. Use `serviceCovers` and `driveLayouts` in `chapter/surface.js` for appliance-specific footprints. Check polarity marks and screw clearance at phone width.

Each screw advances in three strokes over the existing hold duration. CSS rotates the recess and exposes the threads while the outer highlight stays fixed. Tightening reverses the sequence. Reduced motion keeps the ring and final position. Only a complete hold changes the simulation.

`chapter/driver.js` generates a single Web Audio buffer for the strokes. Its pressure curve follows the pauses in the CSS animation. Early release fades the friction immediately. Only a successful turn plays the loose washer or seated screw sound, with electrical trips taking precedence. Keep the animation and final position usable with sound off.

To change the artwork, align the masks in `chapter/engine.css` with the button and terminal centers in `chapter/surface.js`. The 720 × 380 interaction coordinates scale independently along each axis to the 1672 × 941 plate. On the pump, negative is above positive. Wires, grips, probes, fasteners and the adapter still follow simulation state. Check the open pump from the parent view as well as the close-up. Browser tests check texture decoding, the repair sequence and the alignment of both Circulation Assembly cover screws. If the interior art changes, remeasure the painted screw centers in source pixels for `checkPumpLid` and check the seated and raised heads. Visually verify registration after replacing any layer.

Provisional direction: warm, playful retro-futuristic pixel art, isometric/dimetric 2.5D cutaway rooms; orthographic service/workbench close-ups permitted. Think tactile Unpacking-like interactions, accessible FTL-like ship layout, cozy readable sprites. No full 3D required. For now simple 2D placeholders, eventually replace with layered pixel sprites. Avoid over-realistic tone or dense dashboard UI.

Each asset metadata: sprite key, dimensions, pivot, depth anchor, hit polygon, physical port anchors, removable layer IDs, animation states. Art never determines physical behavior. Same component definition may have multiple visual variants; visual clues should hint at type. A motor can be recognizable by housing, shaft and terminals without an omniscient label. Covers, fasteners and parts have their own interaction regions. Components stay installed until removed. Distinguish intact, open, missing parts, damaged, improvised and operating states. Preserve visible mismatched repairs.

The avatar currently walks automatically. The broader animation target includes carrying, pushing, inspecting, tinkering and reacting. Avatar creation, final sprite resolution, palette, orientation conventions, anchor schema and animation frame counts remain open for art collaboration.

Color language: structural blue, electrical burnt orange, mechanical purple, fluid teal, containment muted green, condition neutral, amber/red warning. Never rely on color alone. Focused compact context menu, inspect tabs/All, comparison next to scene on desktop, notebook hidden until opened. Asset work comes after core mechanics are validated.


## Galley coffee machine

The 1254 × 1254 AI-generated atlas in `chapter/art/coffee.webp` contains the front, open chassis, isometric deck sprite, solenoid, element and fuse. The deck loader removes the black matte. `brewerSprites` crops the loose objects once for the service view, notebook, tray, pouch and vise. The hose and fixed pipes use SVG. Keep `brewerSeats`, `brewerPlumbing` and the artwork registered on the 720 × 380 logical plate. The square clip and plug controls operate independently from the component above them.

Check the two large front screws, central lid and orange switch at phone width. The switch sits outside the lid's drag area. On the open plate each part and retainer has a minimum 44 × 44 CSS pixel target. Check labels on the deck with all three appliances present and after moving a donor. The coffee label sits below the machine to keep the other two names clear.

## Workshop

The AI-generated workbench and inspection backgrounds live in `chapter/art/station.webp` and `chapter/art/gauge.webp`. Each leaves space for the actual part. The yellow meter from the concept is replaced by calipers to keep the portable voltmeter a dock purchase. The brass drawers open the catalog and the leather notebook opens the journal.

The vise shows one part from the bench tray. The two captive supply clips can be tapped or dragged to the motor. The dial cycles through 5, 12 and 24 V. The red switch runs the existing protected no-load test. The simulation estimates speed and does not model no-load current, so the current window stays blank. Clip position and voltage selection are local controls. Changing parts, leaving or reloading disconnects the leads. Part locations and observations still use the existing save.

In `chapter/caliper.js` the outside jaws close across the cylindrical shaft, perpendicular to its axis. The flat measuring faces are parallel. At contact the gap and the shaft diameter use the same 12 drawing units per millimetre. The fixed jaw sits above the shaft and the slider carries the lower jaw and LCD. The shaft end must clear the beam. The assembly is a magnified illustration and the motor body is not drawn to scale. The calipers close automatically. This visualizes the existing bench fit gauge and adds no new unlock or time cost. Browser tests check contact geometry for each motor and protected test outcomes at emulated phone width.
