# Reusable appliance service layouts — implementation spec

**Status:** Proposed refactor for Codex; not implemented.
**Baseline:** [main @ de7cebe](https://github.com/vzeddie/last-engineer/tree/de7cebef9ca2d065dd2107649a65cccd552e4e7d), including [PR #3](https://github.com/vzeddie/last-engineer/pull/3) (fridge and threaded screws) and [PR #4](https://github.com/vzeddie/last-engineer/pull/4) (fan and purifier).

## Objective

Make adding another appliance that uses existing drive mechanics primarily a matter of authoring layout data and artwork. Consolidate covers, mounts, fasteners, socket positions, polarity markings, cable paths, parking, orientation and previews without changing gameplay, art registration, controls or saves.

This is a **presentation refactor**, not a simulation rewrite. Read AGENTS.md and its required project docs first. Recheck main before starting. Capture the existing behavior before implementing.

## What already exists / what remains

In `chapter/surface.js`, PR #3 introduced `serviceCovers` and `driveLayouts`; PR #4 already migrated all four drive bays' supply/contact tuples, bend and parking into those tables. Do not redo that work. Remaining issues:

- `socket()`, `cablePath()` and `screw()` implicitly read `u.focus`; `cable()` mixes focus with `e.host`.
- Pump/fridge polarity offsets and pump wire color overrides remain conditional.
- Fastener, plug, socket and probe sizes/offsets have split ownership in JS/CSS.
- Fan guard preview is a special case in `hatch()`; lid motion is separately keyed in controller/input.
- Orientation CSS is coupled to host selectors. Motors retain their own sprite identity when salvaged.
- `input.js` calls the same cable path function during dragging and motor tethering; update **all** call sites, not just static SVG rendering.

## Architecture and implementation

1. Introduce `chapter/layouts.js` containing a static, read-only `applianceLayouts` registry and pure helpers. Include it before surface/input in the concatenated script in `chapter/build.mjs` (no runtime dependencies or ES module imports in the standalone HTML). Use a guarded export or VM harness for Node tests.
2. Each host definition has `kind: 'drive' | 'assembly'`, art/style token and cover. Drive entries define motor/mount/shaft/adapter bounds, mount fastener positions, orientation and wiring; engine entry defines module bounds instead. Share explicit defaults; no implicit generic fallback for a missing host. Bench and doors stay on their existing paths.
3. Keep atlas crops, masks, clip paths and asset-specific shading in current CSS. Use reusable presentation classes/attributes for shared component styling, orientation and cover behavior. Do not introduce a general graphics framework.
4. Resolve geometry explicitly by host/layout in renderer and input. In `begin()`/keyboard turn capture the relevant host for the gesture; route both free-plug and tethered-motor cable previews through the same helper as settled cables. Preserve gesture cancellation/rollback, pointer capture, keyboard focus, target marking, animation timings and existing action payloads. Avoid unrelated pointer behavior fixes in this PR.
5. Make closed guard previews artwork only, never interactive controls. Use layout motion profile for existing fan/purifier direct-drag and lid motion; preserve default lift path for others (including distinction between direct lid dragging and default ghost dragging).
6. Leave `chapter/model.js` and reference solver unchanged. Add validation/tests and document the authoring path in `docs/ASSET_GUIDE.md`.

### Geometry contract

Keep the existing logical plate `720 × 380` with HTML anchors positioned by `at(x,y,w,h)` (center-based bounds) and SVG with `viewBox="0 0 720 380"`, `preserveAspectRatio="none"`. Do not normalize physical CSS aspect ratios. Points are [x,y], bounds [cx,cy,w,h], offsets [dx,dy]. Preserve the exact order of fastener arrays and of contact rendering (from then to, plus then minus).

**Effective dimensions matter:** current illustrated drive sockets/plugs use CSS width 9%, height 14%, min-width/min-height 0, overriding nominal JS 76×76/74×74. Keep effective sizes and centers when moving size ownership; retain screw 76×76 with CSS 36px minimum, polarity 44×38, probes 44×44 with [36,-36] offset. Keep layer/DOM order, z-index, pointer-events, labels, and focusability. Use literal baseline fixtures to verify rather than relying on the new registry itself.

### Example definitions (main geometry)

Illustrative JS schema; exact API names may vary. Values here are the current baseline, not proposed art repositioning.

```js
const coverDefaults = { label: 'Lift cover', motion: 'default', preview: 'none' };
const standardGeometry = {
  screwSize: [76,76], socketSizePercent: [9,14], plugSizePercent: [9,14],
  polaritySize: [44,38], probeSize: [44,44], probeOffset: [36,-36]
};
const contact = (position, labelOffset) => ({position, labelOffset});
const fridge = {
  kind: 'drive', art: 'fridge',
  cover: {
    ...coverDefaults, bounds: [360,196,548,182],
    fasteners: [[44,105],[676,288],[676,105],[44,288]]
  },
  drive: {
    body: [341,207,226,154], empty: [355,207,175,156],
    feet: [[299,269],[414,269]],
    shaft: [247,196,63,70], adapter: [247,196,78,66],
    orientation: 'left'
  },
  wiring: {
    contacts: {
      'from:plus':  contact([502,156],[0,-39]),
      'from:minus': contact([502,215],[0,39]),
      'to:plus':    contact([433,156],[0,-39]),
      'to:minus':   contact([433,215],[20,39])
    },
    controlFrom: [-10,38], controlTo: [10,38],
    parking: [[496,83],[585,83],[496,300],[585,300]],
    colors: {}
  }
};
const pump = {
  kind: 'drive', art: 'pump',
  cover: {
    ...coverDefaults, bounds: [310,176,270,178],
    fasteners: [[123,243],[438,63]]
  },
  drive: {
    body: [353,178,320,227], empty: [355,178,223,165],
    feet: [[356,83],[356,271]],
    shaft: [511,177,62,68], adapter: [511,177,74,67],
    orientation: 'right'
  },
  wiring: {
    contacts: {
      'from:plus':  contact([135,201],[0,43]),
      'from:minus': contact([135,144],[0,-43]),
      'to:plus':    contact([216,225],[0,43]),
      'to:minus':   contact([216,118],[0,-43])
    },
    controlFrom: [42,38], controlTo: [-42,38],
    parking: [[155,48],[260,48],[155,326],[260,326]],
    colors: {en:'#302d32', ep:'#c8291d'}
  }
};
```

Other entries (copy current values from surface.js into the same schema):

| Field | fan | purifier |
|---|---|---|
| Cover bounds | [358,187,293,223] | [509,188,210,228] |
| Cover fasteners | [[166,187],[550,187]] | [[356,90],[661,288]] |
| Cover label | Lift guard | Lift pump lid |
| Motion / preview | fan / drive | purifier / none |
| Body | [379,187,212,150] | [496,207,232,152] |
| Empty | [369,187,152,116] | [498,207,167,143] |
| Feet | [[341,121],[400,252]] | [[453,137],[547,279]] |
| Shaft | [475,187,66,74] | [374,209,64,77] |
| Adapter | [475,187,84,68] | [374,209,85,68] |
| Orientation | right | left |
| from:plus / minus | [208,151] / [208,225] | [674,157] / [674,222] |
| to:plus / minus | [284,151] / [284,225] | [597,157] / [597,222] |
| Curve offsets | [22,38],[-22,38] | [-22,38],[22,38] |
| Parking | [[136,58],[219,58],[136,320],[219,320]] | [[532,68],[631,68],[532,335],[631,335]] |

Fan/purifier label offsets are [0,-39] positive, [0,39] negative; no color overrides.

Engine: assembly kind, art engine, default cover motion/label, cover bounds [360,190,490,163], fasteners [[62,105],[661,275],[660,105],[62,275]], modules reg:[165,186,205,150], filter:[319,181,66,144], pump:[526,195,275,126]. Preserve nested pump preview when its cover is open, including empty cradle, selection behavior, fault lamp and module accessibility.

### Helpers and renderer constraints

```js
function socket(host, end, port) {
  return layoutFor(host).wiring.contacts[end + ':' + port].position;
}
function cablePath(host, [x,y], [a,b]) {
  const {controlFrom:[dx,dy],controlTo:[ex,ey]} = layoutFor(host).wiring;
  return `M${x},${y} C${x+dx},${y+dy} ${a+ex},${b+ey} ${a},${b}`;
}
function parkingFor(host, slot) {
  return layoutFor(host).wiring.parking[(slot < 2 ? 0 : 2) + slot % 2];
}
```

- Use e.from for supply port, e.terminal for motor port (e.to is the motor instance, not polarity). Resolve wiring by e.host. Preserve Object.entries(s.edges) filtered ordering and the existing parking behavior, including overflow. Both ends free means no edge is retained by the model.
- Use color override by wire ID or D[id].color. Hot state depends on actual supply connection and M.powerState(), not color. Do not change wiring rules.
- Render motor-side contacts/probes, mount screws and shaft/adapter only when a motor exists. Retain supply-side contacts and dangling leads with an empty mount.
- Render the fastener using matching M.hardware[host][group][i] and state boolean. Layout positions must match model count and index exactly. Keep existing 560ms hold, three strokes, reverse tightening, audio, early release and reduced motion.
- Preserve motor art based on instance ID (cold native left; old/air/water native right). Installation orientation comes from destination bay. Preserve existing nameplate overlays and counter-flip text. Inventory and bench retain native orientation; fan guard and nested pump previews use their host orientation. Do not automatically mirror adapter bore markings.
- Keep motion keyframes/easing/durations in reusable named profiles. Ghost lid with captive screws must be inert, stripped of interaction hooks and removed after animation.
- Validate finite coordinates, positive dimensions, known art/profile/kind, required drive contacts and parking, matching hardware counts, known module IDs, valid orientation/preview. Missing known layout must fail clearly in tests. No silent correction or fallback. Intentional overlap/edge clipping is checked visually and via browser hit-testing, not blanket rectangle rejection.

## Compatibility (non-negotiable)

- Save key remains `meridian.hands.v1`, the historical layout baseline was version 2. On current main preserve version **3** and both existing migrations in M.resume, including the Galley brewer. No new migration or serialized layout fields.
- Preserve all IDs, part locations, covers/screw and mount indices, edges, installed drives and adapters, tools, isolation/trips, probes, facts, notes, focus, sound, clock, chapter, cargo, credits and other save fields. No new observations or hidden specs merely because of rendering. Match existing render-time observations/save behavior.
- Preserve DOM contracts: data-turn="cover:0"/"mount:0", data-piece, data-end, data-drop="from:plus"/"to:minus", data-key="part-cold"/"plug-en-to", data-point, data-module, data-bus, data-running and current classes/accessible names. Keep model action types/payloads unchanged.
- Geometry never decides fit, electrical functionality, tool validity, penalties, time or discovery. Preserve all mechanical/electrical restrictions, live-circuit hazards, pump/engine nesting, donor tradeoffs, meter/pulse results, cargo outcomes, and local tray/pouch/bench behavior.
- Classic voyage (meridian06), assembly trial, index.html reference and their saves remain untouched. Standalone offline build must still work.

## Test-first plan and acceptance

**Before modifying production code:** run existing suites, capture literal baseline geometry (including computed CSS dimensions/centers at desktop and mobile), visual snapshots and legacy saves from the reviewed revision. Record any existing deviations; do not change expectations just to pass.

1. **Node: `tests/layouts.test.cjs`.** Test every host's bounds and fastener order/count against independent fixtures and M.hardware; all four named contacts, label offsets, parking slots (including slot 4), curve offsets, sizes, validation negatives and repeated lookups of different hosts with no UI focus. Example expected paths:
   - fridge [502,156] → [433,156]: `M502,156 C492,194 443,194 433,156`
   - pump [135,201] → [216,225]: `M135,201 C177,239 174,263 216,225`.
   - A test-only synthetic drive using mock state must render through shared helpers without a new host-specific branch.
2. **Save fixtures:** use pre-refactor M.execute to generate fresh v2, partially loosened cover, one disconnected plug, completely salvaged wire, empty purifier with adapter on tray, donor motor in pump, reversed wiring, breaker trip, active probes, chapter 2 cargo/credits/notes. Retain legacy v1 migration fixture. Compare complete state after resume and browser reload against baseline (account for existing observation-on-render). Confirm classic storage remains untouched.
3. **Browser: extend `tests/hands-browser.test.cjs`.** Desktop 1280×900 and touch 360×760; test each cover closed/open, guard preview inert, correct screw order, empty mount, loose wires at both ends, cable alignment across resize and during drag, cancellation, keyboard/tab/Space, no clipped/unusable target or horizontal overflow. Compare plug bounding-box center with actual SVG path endpoint transformed via getScreenCTM (target ~2 CSS px, or measured baseline tolerance). Exercise tethered motor drag on nonuniform-aspect plates; document preexisting deviations separately rather than silently changing behavior.
4. **Visual/interaction:** motor sprites old/cold/air/water in all drive bays (fixture-only if necessary), previews, pouch and bench; right-facing pump/fan vs left-facing fridge/purifier; nameplates readable. Check atlas decoding, cover masks, ghost cleanup, fastener animation forward/reverse, reduced motion. Check one completed hold commits once; early release, Escape, blur, pointercancel and wrong tool do not commit.
5. **Keep existing voyage tests:** mouse fan route and mobile fridge motor + collar route, purifier salvage, trips and reset, both wire ends and polarity reversal, benchmark solver outcomes, chapter 2 voltmeter/loaded voltage, contact cleaning, cargo warm/frozen payouts and notebook persistence. No weakening existing assertions.

Run documented commands from repo root (Node 22+, preferably 24):
```sh
node pages/build.mjs
node --test tests/model.test.cjs tests/assembly.test.mjs tests/deck.test.cjs tests/hands.test.cjs tests/layouts.test.cjs
# With Playwright/Chromium available as documented in README:
node --test tests/*.test.cjs tests/*.test.mjs
```

Build remains self-contained; verify no new network requests and asset embedding unchanged. Update CI to include new Node suite if its explicit test list would otherwise omit it. Report executed commands, failures/baseline deviations and unverified real-device behavior. Do not claim browser parity from Node tests alone.

## Suggested commit sequence

- Characterization tests/fixtures first.
- Registry + validation + build integration, no visual changes.
- Generic contacts/cables/probes/fasteners; update input and remove old maps.
- Generic cover previews, motion and orientation; retain atlas-specific CSS.
- Regression verification and asset guide update.

Done when all five service surfaces consume registry data; no appliance-specific geometry conditionals or focus-dependent geometry helpers remain; all regression gates pass or preexisting issues are explicitly documented; adding another existing-mechanics drive requires layout/art rather than renderer edits.

**Deferred:** new appliances, arbitrary multi-motor/multi-panel assemblies, arbitrary circuit topology, hardware progression, procedural artwork/layout editor, simulation redesign, Godot migration. This spec is based on source review; no baseline tests or texture inspections were performed during planning. Codex must verify rather than assume parity.
