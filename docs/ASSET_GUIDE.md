# Art and interaction guide

The hosted deck currently uses Canvas pixel rooms, an animated engineer and pneumatic door transitions. The active room is illuminated and adjacent rooms are dimmed. Desktop and tablet layouts give the deck and inspector more space. Small screens keep a compact deck view with an optional zoom. Reduced motion skips travel animation while preserving route time.

Service close-ups use SVG layers with shared coordinates for artwork, ports and hit regions. Screws show hold progress and a raised loose state. Plugs can be pulled by either end. Live positive contacts glow amber, the bus shows its state in text, and the shaft adapter has visibly different bores stamped with their sizes. Test pulses and faults give visual feedback alongside text and optional sound.

Provisional direction: warm, playful retro-futuristic pixel art, isometric/dimetric 2.5D cutaway rooms; orthographic service/workbench close-ups permitted. Think tactile Unpacking-like interactions, accessible FTL-like ship layout, cozy readable sprites. No full 3D required. For now simple 2D placeholders, eventually replace with layered pixel sprites. Avoid over-realistic tone or dense dashboard UI.

Each asset metadata: sprite key, dimensions, pivot, depth anchor, hit polygon, physical port anchors, removable layer IDs, animation states. Art never determines physical behavior. Same component definition may have multiple visual variants; visual clues should hint at type. A motor can be recognizable by housing, shaft and terminals without an omniscient label. Covers, fasteners and parts have their own interaction regions. Components stay installed until removed. Distinguish intact, open, missing parts, damaged, improvised and operating states. Preserve visible mismatched repairs.

The avatar currently walks automatically. The broader animation target includes carrying, pushing, inspecting, tinkering and reacting. Avatar creation, final sprite resolution, palette, orientation conventions, anchor schema and animation frame counts remain open for art collaboration.

Color language: structural blue, electrical burnt orange, mechanical purple, fluid teal, containment muted green, condition neutral, amber/red warning. Never rely on color alone. Focused compact context menu, inspect tabs/All, comparison next to scene on desktop, notebook hidden until opened. Asset work comes after core mechanics are validated.

