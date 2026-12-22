# The Last Engineer project handoff

The Last Engineer is an original, browser-first engineering adventure set aboard the cargo ship Meridian. The player diagnoses equipment, salvages parts from their own ship, tests hypotheses and improvises repairs. The order of priorities is **core mechanics, then visuals, then expansions**. The current playtest completes one cargo voyage. The latest feedback is that taking machinery apart feels more physical, but the sequence still risks feeling rote.

The hands-on build uses an illustrated deck, a canvas tool roll and paper observation sheets. Select the Phillips from the roll below the machine. The equipped tool moves above the service view. Select it there to put it away. Roll up and Hide sheet give the work more space. These controls only change the view. Start with the current build and the review questions below. Use the linked design and architecture docs for details.

A new hands-on voyage opens with a skippable 12-second scene in Engineering. **Menu → Replay opening** plays it from any save. See [Meridian from inside](MERIDIAN.md) for the illustrated deck and timing cues.

## Which build to play

| Build | Entry point | Purpose |
| --- | --- | --- |
| Hands-on voyage | [GitHub Pages](https://vzeddie.github.io/last-engineer/) or generated `site/index.html` | Primary playtest. Direct manipulation, live servicing, in-character tutorial, diagnosis and delivery. |
| Classic voyage | [Classic on Pages](https://vzeddie.github.io/last-engineer/classic.html) or generated `site/classic.html` | Previous hosted playtest. Open it from the main Menu to resume an existing Classic save. |
| Assembly trial | [Trial on Pages](https://vzeddie.github.io/last-engineer/assembly/) or `site/assembly/` | Separate experiment in tool access, assisted work and observations. Tool rewards are simulated through Test controls. |
| v0.6 reference | [Repository root index.html](../index.html) | Original standalone behavioral baseline. Open the file itself to see that version. |

To build from a Git checkout, use Node.js 24 and run these from the repository root. Then open <http://127.0.0.1:8080/>.

```sh
node pages/build.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

The Pages workflow builds and deploys on pushes to `main`. The owner authorized direct pushes during prototype iteration. Versioned releases are planned once the shape of the game settles. The Menu includes build metadata, AI disclosure, settings and save export. The game runs client-side. Saves are local to the browser and origin, and each playable build uses its own save. JSON save import and cloud sync are future possibilities.

## What the current playtest demonstrates

- **A ship you can cannibalize.** Engineering, Workshop, Galley and Quarters share an animated 2.5D cutaway. The current room lights up. Clicking a room sends the engineer through pneumatic doors. Taking the Workshop–Quarters door's control lead while it is closed changes the trip from two to six minutes. Latch it open before salvage to preserve the shortcut. The lead can be used elsewhere or returned.
- **Tools and grounded inspection.** Clicking equipment automatically records visible clues and shows its exterior. The opening kit has one Phillips #2. Hold to turn individual captive screws with animation and optional sound. A wrong driver leaves the fastener alone. Tap and keyboard alternatives accompany drag interactions. The separate trial explores Flathead, Torx, hex keys and sockets with fasteners that gate an entire cover or one component.
- **Physical parts and recoverable mistakes.** Trace and pull individual wire ends, release mount screws and move the freed part straight into the pouch or leave it on the local tray. Leads, mounts and couplings can hold a part in place. The pouch has room for several motors and currently has no capacity limit. Power isolation is optional. Meridian's live circuit rewards removing negative first and reconnecting it last. Unsafe actions can trip a breaker while committing the attempted change. Resetting costs six flight minutes. These rules describe the fictional ship.
- **Evidence and experimentation.** Visible markings, the catalog and workshop tests provide different facts. Pin the pump requirements or a component sheet. Compare against observations, record personal notes and test a motor at several voltages. A shaft adapter joins different shaft sizes. The pump's protected pulse tests real load in the game model with the service covers open and the motor held by a spring cradle. A player can revise the repair before fastening anything. This early slice uses an approximate single-load DC solver.
- **An engineer learning aboard their ship.** The optional tutorial is the protagonist's internal dialogue. It responds to context and symptoms, draws on familiar engineering principles and leaves unfamiliar equipment and candidate parts for the player to work out. Hidden specifications stay hidden until there is evidence. The bubble uses the engineer’s portrait. Its × dismisses one thought, the book opens the topics and Tutorial toggles a saved preference.
- **An end to the first voyage.** A working pump allows the player to secure the covers, start propulsion, continue to dock, deliver the cargo and buy tools.
- **Freight and life aboard.** The flight clock shows morale, heat, water, meals and cargo condition. Contracts pay per accepted crate. The Outfitter sells real parts and a dismantlable freezer. See [the reversible outages and freight rules](TECHNICAL_ARCHITECTURE.md#morale-and-the-port).
- **A second fault that needs a diagnosis.** [Chapter Two](VERTICAL_SLICE.md#chapter-two-cold-chain) starts from the ship the player left. The engine bogs down with the same symptom as a weak motor, but the cause is a corroded return lead. The purchased voltmeter measures between any two contacts. Readings only show the lossy lead under a protected pulse. A flathead can scrape the contact clean. Salvaged leads cost a ship service. A cold-chain crate makes the fridge worth protecting.

## Where to look in the repo

| Area | Source |
| --- | --- |
| Reference model and legacy UI | [index.html](../index.html) |
| Static build, Classic integration and Pages workflow | [pages/build.mjs](../pages/build.mjs), [chapter/build.mjs](../chapter/build.mjs), [pages.yml](../.github/workflows/pages.yml) |
| Galley brewer, component seats, clips and plugs | [chapter/modules.js](../chapter/modules.js), [chapter/brewer.js](../chapter/brewer.js), [chapter/brewer.css](../chapter/brewer.css) |
| Appliance profiles, visible restraints and reassembly | [chapter/service.js](../chapter/service.js), [authoring notes](TECHNICAL_ARCHITECTURE.md#service-rules) |
| Hands-on actions, triggers, storage locations and save migration | [chapter/model.js](../chapter/model.js) |
| Rendering, input and tutorial | [chapter/controller.js](../chapter/controller.js), [chapter/surface.js](../chapter/surface.js), [chapter/input.js](../chapter/input.js), [chapter/thoughts.js](../chapter/thoughts.js), [chapter/guide.js](../chapter/guide.js) |
| Deck gestures, shared ship view and route graph | [chapter/camera.js](../chapter/camera.js), [pages/ship.js](../pages/ship.js), [pages/rooms.js](../pages/rooms.js), [pages/deck.js](../pages/deck.js) |
| Tool progression experiment and headless Godot comparison | [experiments/assembly](../experiments/assembly/) |

Edit source files and regenerate `site/`. The build currently composes the hosted pages by extracting parts of the reference HTML and injecting shared scripts. It reuses the reference DC solver in the hands-on voyage with a separate controller, additional transactional actions and revised part ratings. Hands-on payload version 2 migrates version 1 under the same storage key, preserving notes and placement, updating discovered ratings and dropping stale fridge tests. Payload version 3 adds the Galley brewer and its captive connections to older voyages. The winch remains test-only. See [technical architecture](TECHNICAL_ARCHITECTURE.md) for current debt and the target model.

## Verification

```sh
# Model tests used by GitHub Actions
node --test tests/model.test.cjs tests/assembly.test.mjs tests/deck.test.cjs tests/hands.test.cjs

# Full local suite with Playwright and Chromium available
node --test tests/*.test.cjs tests/*.test.mjs

# Optional narrow parity check with Godot 4 on PATH
node experiments/assembly/compare.mjs
```

The gameplay baseline passed 40 tests with one expected TODO for a v0.6 observation that incorrectly remains open after reclosing an appliance. Browser tests cover delivery with both current donor routes, desktop dragging, emulated touch, keyboard screw holds, sound settings, save/resume and review of observations. Pages CI runs the model tests. The headless comparison passed with Godot 4.7.2. Physical touch ergonomics, Safari, Firefox, Windows and Godot web export still need verification. See [README](../README.md#regression-checks) for local Playwright setup.

## Review questions

1. Play fresh through the opening and a pump test. Where does the player form a hypothesis, and where do they simply follow an obvious sequence? Name the specific gestures or decisions that create either experience.
2. Try a failed configuration and recover. Evaluate whether its evidence helps the player explain the failure and choose a next action. Keep recommended changes grounded in visible clues and preserve more than one viable route.
3. Assess how well the same rules can support a second fault and upgrades like Torx, hex and sockets. Identify the smallest architectural change that would unblock that work. Distinguish the browser prototype from any future Godot production decision.

A useful review includes reproduction steps, file references and two or three changes ranked by expected impact on the first voyage. Review first. Ask the owner before broad scope or architecture changes.

## Further reading

- [Current game design](GAME_DESIGN.md) for player experience and progression.
- [Chapter One](VERTICAL_SLICE.md) for scenario details and solution spoilers.
- [Roadmap](ROADMAP.md) for implemented milestones and open decisions.
- [Original architecture review](ARCHITECTURE_REVIEW.md) for the v0.6 evaluation and runtime comparison proposal.
- [Art and interaction guide](ASSET_GUIDE.md) and [design history](DESIGN_HISTORY.md) for presentation and why the mechanics changed.
