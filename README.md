# Glimmerdelve

A 2.5D tunnel-digging arcade game for the browser, and a homage to the classic
**Digger** (Windmill Software, 1983).

**[Play it now](https://seedoubleyou.github.io/glimmerdelve/)**

You are Wick, a brass beetle who carries his own lantern. Carve tunnels through
glowing crystal caves, gather every crystal, and drop geodes on the gloom
creatures that follow you.

## Features

- Eight handmade levels across four cave settings
- Carved 2.5D terrain with lantern light that casts shadows down the tunnels
- Three enemies: the murk hunts through tunnels, the borer chews through soil,
  and the wisp drifts straight through it
- Four power-ups: Flare, Frost, Swift and Pull
- Crystal chains, a rechargeable light bolt, and geodes that crack open when
  they fall two or more cells
- Easy mode with more lives, slower and fewer enemies, and a Wick who only moves
  while you hold a key
- Music and sound effects generated live in the browser

## Controls

| Input | Action |
| --- | --- |
| Arrow keys or WASD | Dig and move. Wick keeps going until he is blocked or you turn |
| Space | Fire the light bolt, then wait for it to recharge |
| P or Escape | Pause |
| M | Mute everything |
| N | Music on or off |

Dig beneath a geode to drop it, or push it sideways. Swipe to move and tap to
fire on a touch screen. Touch controls have not been tested on a real device yet.

## Run it locally

There is no build step. Serve the folder with any static server:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. You need WebGL 2 and an internet connection,
because three.js loads from jsDelivr and the fonts load from Google Fonts.

## The original Digger

Glimmerdelve is a tribute, not a port. It has its own name, characters, levels,
art, music and code, and is not affiliated with Windmill Software or the
projects below. To play or read about the classic:

- [digger.org](https://digger.org): home of Digger Remastered, the 1998
  recreation that stays close to the original
- [DIGGER Remastered](https://dibbeke.itch.io/digger-remastered): a modern
  browser remake by dibbeke
- [Digger on Wikipedia](https://en.wikipedia.org/wiki/Digger_(video_game)):
  history of the 1983 game

## License

[MIT](LICENSE). [three.js](https://threejs.org) (MIT) and the fonts Berkshire
Swash and Outfit (SIL Open Font License) are loaded at runtime under their own
licenses.
