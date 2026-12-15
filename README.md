# EARTHWORM: Farmer's Best Friend

A tiny earthworm helps a farmer bring dead, hard soil back to life. Made for Game Jam Hyderabad 2026 (theme: Small Beginnings) by Team UFO.

**Play online:** https://earthworm.spottedus.com

Or download this repository and double-click `index.html` to play (Chrome or Edge). No internet or install needed.

## Credits and how it was made
- **J Raj Kumar Reddy:** Game Creator (idea, vision, concept and reference images).
- The code, art, sounds and detailed design were made with Claude Code, an AI tool. The game is plain HTML, CSS and JavaScript (Canvas and Web Audio), with no game engine and no picture files: every picture is painted by code.

## Controls
- WASD or arrows, or hold the left mouse button: move
- Shift (hold): fill soil behind the worm
- Space: feed the roots (worm) or pick a ripe crop (farmer)
- Right click or Tab: switch between worm and farmer (from level 2)
- 1 straw, 2 leaves, 3 water, 4 stop the plough (farmer)
- B village market: sell baskets and compost, buy straw, leaves and water (from level 2)
- V view, P pause, R restart the level, M or the Sound button for sound (off at the start)
- Change any key on the Controls screen (title or pause menu). "Usual keys" puts them back.

The farmer standing near the worm keeps birds away.

## Danger
One life in each level: if the worm is caught, the level starts again. Dive deep when the tractor is called, close burrows behind you so the rat cannot follow, go down when the bird calls, and keep away from the mole (water scares it). A red edge and a banner warn you first.
As the farmer, press 4 (₹200) to stop the plough before it starts.

## How to play well (for whoever presents)
1. Dig from a puddle on the ground down to a root circle, then across it to open the hard soil.
2. Rain and puddle water run down your burrow to the roots.
3. When the water bar is full, hold Shift to fill the burrow near the top and beside the roots.
4. Swim up under a fallen leaf to pull it down (or find dung), go to the roots, press Space three times.
5. Repeat for every crop. After each shower the puddles slowly dry. Upgrade one thing after each harvest.
6. As the farmer, pick ripe crops into baskets and sell them when the market price is high.

Show the judges the harvest screen: it compares what the field earns without you and with you.

## Files
- `paint.js` paints every picture by code and draws the jointed farmer.
- `fonts/` Barlow Condensed by The Barlow Project Authors, SIL Open Font License. Keep this folder next to `index.html`.
- `game.js` rules: `SEASONS` (the six levels and their rain), `FACTS`, `AIR_NEED`, `SHOP`, `DAY`.
- `art.js` all drawing and the on-screen guidance. `ui.js` screens, controls, ending text. `sound.js` audio.
- `index.html`, `style.css` screens and look.

## Learning the game
PLAY opens a How to play screen. Watch demo on the title screen plays an explained walkthrough of the real game (Right arrow: next part, Esc: stop).
