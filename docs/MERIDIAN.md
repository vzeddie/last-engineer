# Meridian from inside

Use the playable deck as the set for new scenes. The four rooms establish where the engineer lives, what they can hear and how they get to work. The hull profile, external scale, engine count outside the playable deck and placement of any future decks remain open.

![Deck reference with Engineering at the top, Workshop left, Galley right and Quarters below](meridian-deck.webp)

*Reference view made with the game renderer, all four rooms lit and foreground walkway overlays hidden. During play the occupied room is brightest. Top and left describe the drawing, not directions in space.*

## Follow the doors

| Room | Landmarks to keep in shot | Direct connections |
| --- | --- | --- |
| Engineering | Orange casing between the round grille and brass dial. Red toolbox under the dial. | Workshop to the lower left, Galley to the lower right |
| Workshop | Parts drawers, task light over the vise, test supply on the right. Keep floor space for moved equipment. | Engineering through the back door, Quarters via the shortcut |
| Galley | Purifier to the left of the door, fridge magnets on the right, brewer further along the counter. | Engineering behind the counter area, Quarters to the lower left |
| Quarters | Bed on the right, fan in front of the left jamb, books between doors. | Workshop on the left, Galley on the right |

Both walls behind the bunk and fan face other rooms. When a door opens, show the adjoining room through the gap. If the closed shortcut loses power, the walk from the vise to bed passes through Engineering and the Galley.

For new shots, check [the deck renderer](../pages/ship.js) for positions and [the art definitions](../chapter/deck-art.js) for the wall owner, approach points and sightlines. Use the same fixtures and suit palette. Respect moved appliances, latched doors and service state in present-time scenes. Refresh this illustration from the deck canvas if a wall or landmark moves.

## First watch

The opening is a memory of the first failure. Begin at the Workshop approach inside Engineering and end at the playable starting plate. The camera stays inside the room. The large gauge over the toolbox shows relative flow. The smaller dial by the grille stays still. The brass needle is a visual cue with no calibrated units.

| Seconds from Begin watch | Sound | What moves |
| --- | --- | --- |
| 0–2.5 | Steady low hum with a watch ticking beneath it | The engineer crosses the plates. The housing vibrates. The green lamp is lit. |
| 2.5–6.6 | Rising whine and uneven knocks, then falling pitch | The needle hunts and falls. The housing settles as the drive coasts to a stop. |
| 6.6–8.3 | A clunk, a last spin and a short vent release | The lamp turns amber. The work lights stay on. |
| 8.3–12 | Cooling metal and the now audible watch | Hold on the engineer, then return control. Leave the cause for the player to discover. |

A quiet drive can still be live. In play, use the model's running and power states for the housing, lamp and gauge. A red lamp indicates lost power. The opening supplies temporary drive cues only to the renderer. Replay uses the current engineer's appearance and returns to the current save, even in a service view. No time, observations or repairs advance.

[First watch](../chapter/watch.js) uses an original synthesized stereo recording in [watch.mp3](../chapter/audio/watch.mp3), embedded by the build. The first press starts playback. Keep dialogue and the visual failure readable with audio off. Reduced motion holds the camera and engineer still and changes the instrument state at the stop. If the atlas fails to decode, the title, text and audio remain available.

Check a fresh start, skip, a normal reload and **Menu → Replay opening**. Test narrow portrait and short landscape screens. The browser tests cover playback, reduced motion, mute and save continuity in Chromium. Verify speaker balance and touch on physical phones during playtesting.
