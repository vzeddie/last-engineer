# The Last Engineer — current game design

## Vision
A cozy, hopeful hard-SF point-and-click engineering adventure. Real engineering principles, forgiving interactions, meaningful sacrifice, and an increasingly personalized spacecraft. Think The Martian's problem solving rather than Alien's horror. The ship is both home and spare-parts supply. Core mechanics first, visuals second, expansion third.

## Player experience
- Isometric/dimetric 2.5D pixel-art dollhouse, using flat 2D layered placeholders until art is ready.
- Customizable little avatar, click-directed automatic walking and interactions; no WASD, no manual traversal grind. Animate carrying, pushing, opening, tinkering and reactions. Preserve the approachable speed and scale of the discovery prototype.
- Hover outlines and recognizable names; tap/click context menus: inspect, operate, move, open, disassemble in place. One focused overlay at a time. No permanent inventory grids or dense dashboards.
- Dedicated appliance close-up: exterior first, service covers expose physically installed parts and connections; removed parts go straight into the pouch when explicitly packed. Otherwise they stay on a local tray beside the machine. The pouch can carry several motors. Its eventual capacity is open. Never show exploded internals before access.
- Assisted mode skips repeated manipulation and transport setup but shares physical constraints, costs and effects with manual mode.
- Short sessions, deliberate simulated time, pause/save any time, no real-world countdown or daily obligation.

## Discovery, not recipes
Open machinery, observe its behavior, locate the cause, assess components, compare requirements, salvage and rebuild. No objective arrow identifying the failed part, universal scan-to-fix action, named donor recipe, arbitrary compatibility or omniscient assessor. Knowledge is exposed through labels, observation, documentation and supported measurements. Unknown remains unknown. Distinguish measured and rated values. Tools and knowledge are progression, not arbitrary experience gates.

## Information and notebook
Inspector defaults to Condition until player changes preference; persistent All view or applicable tabs. Structural blue, electrical burnt orange, mechanical purple, fluid teal, containment/seals green; warnings amber/red and explicit text. Color labels/values sparingly. Pin any discovered component or requirement sheet from inspector, pouch or journal. Compare two sheets by normalized field and unit side by side; preserve pin across rooms; unknown is not zero. Different ratings aren't automatically incompatible. Do not reveal undiscovered facts or recommend the winning part.
Journal auto-records facts with provenance, time/test conditions, unique instance, original room/appliance/assembly and current location; searchable and groupable by room, appliance, part type. Deduplicate identical evidence but retain historical changes. Separate player-authored scratchbook: editable named tabs, reorder, optional fact links, persistent local state, no automated grading or editing. Hidden until opened.

## Risk and feedback

Opening a panel is a physical action. The engineer can work with the fictional bus live and accept the risk. Indicate power at the machine and trace the positive supply along the actual wiring. Allow mistakes to change the assembly, show the immediate consequence and make recovery possible. An isolated circuit is forgiving about lead order. This is a game abstraction specific to Meridian.

A shaft adapter changes mechanical fit. A motor that turns freely can still stall under load. Give the player a chance to discover the difference before replacing the covers.

## Living ship
Every functional object has utility and salvage value. Fan affects thermal comfort, purifier replenishes clean water, fridge slows spoilage, lights support visibility, door controls determine accessibility. Closed disabled doors require alternate routes; an open door may remain open if designed that way. Simulate human needs gently over hours: hydration, food, rest, comfort, morale; fatigue/precision/task time can respond. No oppressive recursive failure cascade; predictable effects, redundancy, reversible repairs. Visible improvised repairs tell a story. No arbitrary scripted penalties if a machine's function is restored by other means.

## Voyage and progression
Take cargo contract → prepare ship → travel and maintain → diagnose and improvise → arrive/deliver → earn credits → buy tools, parts, comforts and restore ship → next voyage. First level is a short local flight (not interstellar travel in hours). Acquire physical tools: basic hand tools, voltmeter, multimeter, calipers, bench supply, motor fixture, eventually oscilloscope/thermal camera. Capabilities are grounded in what tools can measure. Tools may themselves be repaired or cannibalized. No mandatory online services, AI, API keys or accounts.

## Priorities
One compelling handcrafted level before procedural ships, complex survival, economy or full final art. Avoid scope creep. See TECHNICAL_ARCHITECTURE.md and VERTICAL_SLICE.md. Historical decisions and rationale: DESIGN_HISTORY.md.


## Progression through tool access

Begin the hands-on voyage with one Phillips #2 screwdriver. Select it and hold on each fastener for a complete animated turn with optional mechanical sound. A flathead can be acquired later. The independent assembly trial still starts with both drivers. Make the first voyage exploratory within a manageable set of accessible mechanisms. Keep at least two viable first repairs within the starting kit. Place optional equipment in view early so revisiting familiar rooms with better tools opens new possibilities.

- Give each fastener a drive type. Match it to a tool capability. Torx drivers, internal hex keys and external hex sockets expand what the player can service independently.
- A specialist cover restricts the whole interior. A specialist fastener inside an ordinary cover restricts only its attachment. Preserve exterior inspection, normal operation and access to unrelated parts. Show a required tool only when the player can see that fastener.
- Apply the same checks when loosening, tightening or using assistance. Let players put accessible parts back and leave. A rejected assisted action changes neither the assembly nor elapsed time.
- Keep starter routes and new tool sources reachable without the tools they provide. Standard sets cover common sizes in one acquisition. Unusual industrial sizes or specialized drive patterns can require a separate tool. Check the selected driver against the visible fastener. Keep the choice in hand between turns. Exact kit contents, rewards, prices and acquisition order remain open.

## Learning to improvise

Design each new challenge around something a player can first observe, then try in a safe context and later recognize in an unfamiliar machine. Preserve optional explanations and journal access throughout. Experienced players can act on their own knowledge immediately.

| Principle | Early encounter | Later application |
| --- | --- | --- |
| Fasteners | Compare a visible recess or external head with the kit. Read a marked size when present. | Recognize that the usual set lacks a size. Unmarked dimensions need evidence such as a fit check. |
| Structures | Follow a rotating shaft from a supported motor to a fan. | Distinguish mounting fit from coupling fit and trace a drive through an unfamiliar mechanism. |
| Electronics | Trace two leads, read a label, observe a protected test. | Distinguish supply readings from component ratings and reason about polarity, current limits and load. |
| Salvage | Observe airflow, then expose a motor and discover the cost of removing it. | Infer possible sources from motion, sound and function. A passive vent or belt-driven fan may have no local motor. Investigate before sacrificing equipment. |

Playtest for transfer. Present an unfamiliar appliance and ask what might be inside, what evidence would confirm it and what taking a part would cost. Success means a reasoned, testable plan. Never require a quiz or award knowledge points. Keep observations distinct from guesses and never auto-select a donor.
