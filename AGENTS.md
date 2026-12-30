# AGENTS.md

Guidance for coding agents working on Glimmerdelve, a 2.5D browser arcade game
and homage to Digger (1983). Player-facing information is in `README.md`.

## Ground rules

- Write code, identifiers and comments in English.
- Keep the game original. Do not copy Digger's name, characters, levels, art,
  sprites or music, or code from other Digger projects.
- Keep it free of a build step: plain HTML, CSS and ES modules.
- Synthesize all audio. There are no audio or image assets.
- Keyboard on a computer is the primary target. Touch is secondary and untested
  on real devices.

## Layout

- `index.html`: markup and the import map
- `css/style.css`: all styles
- `js/`: the game, see the code map
- `.prettierrc.json`: formatting; run `npx prettier --write .` before committing
- `.github/workflows/pages.yml`: deploys to GitHub Pages
- Runtime dependencies: three.js 0.180.0 from jsDelivr, pinned in the import map
  (keep both entries on the same version), and Google Fonts

## Run and deploy

- Local: `python3 -m http.server 8000`, then open <http://localhost:8000>
- Live: <https://seedoubleyou.github.io/glimmerdelve/>
- Every push to `main` deploys. The workflow copies `index.html`, `css` and
  `js` into `_site`, so extend its "Assemble site" step for any new top-level path.
- The site is served from `/glimmerdelve/`, so use relative URLs for local files.

## Code map

`js/main.js` starts everything and owns the loop.

| File | Contents |
| --- | --- |
| `levels.js` | Board size, `LEVELS`, `BIOMES` |
| `utils.js` | Math and grid helpers, `DIRS`, `store` (localStorage) |
| `audio.js` | Web Audio synth: effects in `sfx`, music in `beat` |
| `ui.js` | HUD, banner, pop-up texts, `setState` |
| `debug.js` | The `window.GD` test hook |
| `game/state.js` | `game` (run state), `hero`, `world` (current level) |
| `game/update.js` | One fixed step of the game rules |
| `game/flow.js` | Runs, level clear, death, pause, menus |
| `game/level.js` | Builds a level from its map |
| `game/grid.js` | Cell links and the shared grid mover `advance` |
| `game/input.js`, `game/controls.js` | Input state, and the listeners that fill it |
| `game/hero.js`, `bolt.js`, `foes.js`, `geodes.js`, `pickups.js` | Rules per actor |
| `game/powers.js`, `game/score.js` | Power-up table, points and extra lives |
| `render/stage.js` | Renderer, camera, lights, bloom, color grade |
| `render/terrain.js` | Carve mask, noise texture, displaced soil shader |
| `render/materials.js`, `models.js` | Shared materials, procedural models |
| `render/decor.js` | Frame crystals and the crystal glow map |
| `render/particles.js` | Particles and rubble |
| `render/draw.js` | Draws the current state, one function per concern |
| `render/resize.js` | Canvas size and automatic quality |
| `render/scratch.js` | Reusable vectors; never keep values in them |

Use imports from other game modules inside functions only, never
at module level, so load order cannot matter.

## Core concepts

- The board is 17 by 11 cells (`COLS`, `ROWS`). Rows grow downward; `worldX` and
  `worldY` convert cells to world coordinates, where y grows upward.
- Directions are indexes into `DIRS`: 0 right, 1 down, 2 left, 3 up.
- Logic and visuals are separate. `world.dug` and `world.links` say which cells are open and
  connected; `stamp` and `carveLine` paint the mask the shader carves from.
  Digging code must update both, then set `game.dirty` to refresh enemy paths.
- `update` runs at a fixed 120 Hz. `draw` runs once per frame. Keep game rules
  out of `draw`.
- `game.state` is one of `title`, `intro`, `play`, `dying`, `clear`, `paused`,
  `over` or `win`. Change it through `setState`, which also toggles the UI.
- In normal mode Wick follows `input.heading` after the key is released, until he is
  blocked. In easy mode the keyboard never sets it, so he stops on release.
- Foe types are `murk` (tunnels only, digs when stuck), `borer` (digs, from
  level 3) and `wisp` (passes through soil, from level 5).
- A geode falling two or more cells cracks, stuns nearby foes and leaves a star.
  Shorter falls leave it intact.
- Terrain lights are capped at `MAX_LIGHTS` (8).
- localStorage keys start with `glimmerdelve.`: `best`, `bestEasy`, `run`,
  `muted`, `music`. Do not rename them without migrating saved data.

## Adding or changing levels

Each map has 11 strings of 17 characters: `.` soil, `_` tunnel, `c` crystal,
`O` geode, `#` basalt, `S` start, `R` rift. Use exactly one `S` and one `R`.
Every crystal must be reachable, and no more than 120 crystals fit in a level.

## Testing

There is no automated test suite. Before pushing, load the page in a browser,
check for console and shader errors, start a run, and exercise what you changed.

Opening `/#debug` exposes `window.GD` and stops the automatic loop, so tests can
step the game with `GD.update(1 / 120)` and render with `GD.draw(1 / 60)`.
Software WebGL (common in headless browsers) is very slow; wait on `GD.game.state`
rather than on fixed delays.

Known gaps: audio balance, touch controls and frame rate on a range of real
graphics cards have not been checked.
