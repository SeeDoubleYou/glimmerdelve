# AGENTS.md

Guidance for coding agents working on Glimmerdelve, a 2.5D browser arcade game
and homage to Digger (1983). Player-facing information is in `README.md`.

## Ground rules

- Write code, identifiers and comments in English.
- Keep the game original. Do not copy Digger's name, characters, levels, art,
  sprites or music, or code from other Digger projects.
- Keep it free of a build step: plain HTML, CSS and one ES module.
- Synthesize all audio. There are no audio or image assets.
- Keyboard on a computer is the primary target. Touch is secondary and untested
  on real devices.

## Layout

- `index.html`: the whole game (markup, styles, level data, logic, shaders)
- `.github/workflows/pages.yml`: deploys to GitHub Pages
- Runtime dependencies: three.js 0.180.0 from jsDelivr, pinned in the import map
  (keep both entries on the same version), and Google Fonts

## Run and deploy

- Local: `python3 -m http.server 8000`, then open <http://localhost:8000>
- Live: <https://seedoubleyou.github.io/glimmerdelve/>
- Every push to `main` deploys. The workflow copies only `index.html` into
  `_site`, so extend its "Assemble site" step when the game needs another file.
- The site is served from `/glimmerdelve/`, so use relative URLs for local files.

## Code map

Sections in `index.html` are marked with `/* ───── Name ───── */` comments:

| Section | Contents |
| --- | --- |
| Level data | `LEVELS`, `BIOMES`, grid helpers, `store` (localStorage) |
| Audio | `audio`: Web Audio synth, effects in `sfx`, music in `beat` |
| Renderer | three.js setup, bloom, final color grade |
| Terrain | Carve mask, noise texture and the displaced soil shader |
| Object materials and models | Procedural hero, foes, geodes, crystals, particles |
| Game state | `G`, `hero`, movement, input, foes, geodes, pickups |
| Flow | State changes, runs, level clear, death, pause, menus |
| Drawing the state | `draw(dt)` and the HUD |
| Loop | Resize, automatic quality, main loop, debug hook |

## Core concepts

- The board is 17 by 11 cells (`W`, `H`). Rows grow downward; `wx` and `wy`
  convert cells to world coordinates, where y grows upward.
- Directions are indexes into `DIRS`: 0 right, 1 down, 2 left, 3 up.
- Logic and visuals are separate. `dug` and `links` say which cells are open and
  connected; `stamp` and `carveLine` paint the mask the shader carves from.
  Digging code must update both, then set `G.dirty` to refresh enemy paths.
- `update` runs at a fixed 120 Hz. `draw` runs once per frame. Keep game rules
  out of `draw`.
- `G.state` is one of `title`, `intro`, `play`, `dying`, `clear`, `paused`,
  `over` or `win`. Change it through `setState`, which also toggles the UI.
- Foe types are `murk` (tunnels only, digs when stuck), `borer` (digs, from
  level 3) and `wisp` (passes through soil, from level 5).
- A geode falling two or more cells cracks, stuns nearby foes and leaves a star.
  Shorter falls leave it intact.
- Terrain lights are capped at `LMAX` (8).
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
Software WebGL (common in headless browsers) is very slow; wait on `GD.G.state`
rather than on fixed delays.

Known gaps: audio balance, touch controls and frame rate on a range of real
graphics cards have not been checked.
