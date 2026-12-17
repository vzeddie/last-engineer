# The Last Engineer — current game design

## Vision
A cozy, hopeful hard-SF point-and-click engineering adventure. Real engineering principles, forgiving interactions, meaningful sacrifice, and an increasingly personalized spacecraft. Think The Martian's problem solving rather than Alien's horror. The ship is both home and spare-parts supply. Core mechanics first, visuals second, expansion third.

## Player experience
- Isometric/dimetric 2.5D pixel-art dollhouse, using flat 2D layered placeholders until art is ready.
- Customizable little avatar, click-directed automatic walking and interactions; no WASD, no manual traversal grind. Animate carrying, pushing, opening, tinkering and reactions. Preserve the approachable speed and scale of the discovery prototype.
- Hover outlines and recognizable names; tap/click context menus: inspect, operate, move, open, disassemble in place. One focused overlay at a time. No permanent inventory grids or dense dashboards.
- Dedicated appliance close-up: exterior first, service covers expose physically installed parts and connections; removed parts go to tray/pouch. Never show exploded internals before access.
- Assisted mode skips repeated manipulation and transport setup but shares physical constraints, costs and effects with manual mode.
- Short sessions, deliberate simulated time, pause/save any time, no real-world countdown or daily obligation.

## Discovery, not recipes
Open machinery, observe its behavior, locate the cause, assess components, compare requirements, salvage and rebuild. No objective arrow identifying the failed part, universal scan-to-fix action, named donor recipe, arbitrary compatibility or omniscient assessor. Knowledge is exposed through labels, observation, documentation and supported measurements. Unknown remains unknown. Distinguish measured and rated values. Tools and knowledge are progression, not arbitrary experience gates.

## Information and notebook
Inspector defaults to Condition until player changes preference; persistent All view or applicable tabs. Structural blue, electrical burnt orange, mechanical purple, fluid teal, containment/seals green; warnings amber/red and explicit text. Color labels/values sparingly. Pin any discovered component or requirement sheet from inspector, pouch or journal. Compare two sheets by normalized field and unit side by side; preserve pin across rooms; unknown is not zero. Different ratings aren't automatically incompatible. Do not reveal undiscovered facts or recommend the winning part.
Journal auto-records facts with provenance, time/test conditions, unique instance, original room/appliance/assembly and current location; searchable and groupable by room, appliance, part type. Deduplicate identical evidence but retain historical changes. Separate player-authored scratchbook: editable named tabs, reorder, optional fact links, persistent local state, no automated grading or editing. Hidden until opened.

## Living ship
Every functional object has utility and salvage value. Fan affects thermal comfort, purifier replenishes clean water, fridge slows spoilage, lights support visibility, door controls determine accessibility. Closed disabled doors require alternate routes; an open door may remain open if designed that way. Simulate human needs gently over hours: hydration, food, rest, comfort, morale; fatigue/precision/task time can respond. No oppressive recursive failure cascade; predictable effects, redundancy, reversible repairs. Visible improvised repairs tell a story. No arbitrary scripted penalties if a machine's function is restored by other means.

## Voyage and progression
Take cargo contract → prepare ship → travel and maintain → diagnose and improvise → arrive/deliver → earn credits → buy tools, parts, comforts and restore ship → next voyage. First level is a short local flight (not interstellar travel in hours). Acquire physical tools: basic hand tools, voltmeter, multimeter, calipers, bench supply, motor fixture, eventually oscilloscope/thermal camera. Capabilities are grounded in what tools can measure. Tools may themselves be repaired or cannibalized. No mandatory online services, AI, API keys or accounts.

## Priorities
One compelling handcrafted level before procedural ships, complex survival, economy or full final art. Avoid scope creep. See TECHNICAL_ARCHITECTURE.md and VERTICAL_SLICE.md. Historical decisions and rationale: DESIGN_HISTORY.md.

