# Kyber Run

## What this is

A modern, space-fantasy take on **Snake**: you pilot a lone starfighter through a
drifting asteroid field, collecting **kyber crystals**. Every crystal you grab
extends the glowing **ion trail** streaming behind your ship — and, exactly like
Snake, that trail is deadly. Clip your own trail, a wall, or an asteroid and the
run is over.

Before you launch you pick a **pilot** — eight original archetypes, each with a
different trail colour, a different mix of speed, agility, and charge, a
different starting length, and one signature **ability** you charge by collecting
crystals: an afterburner burst, a phase shift through your own trail, a
time-slowing foresight, a crystal-pulling tractor beam, or a one-crash deflector.

It plays the way a modern arcade game should: fixed-timestep grid movement that
is **interpolated to glide smoothly**, a speed ramp that tightens as you grow,
combo multipliers for fast consecutive grabs, rare power cells, an optional
roaming seeker on the harder skills, particle bursts, screen shake, a
colour-shifting trail, a pre-run countdown, and a crisp game-over card — all with
no images, no fonts, and no network calls. Every pixel is drawn at runtime with
canvas primitives, and every sound is generated live from oscillators.

## What this is not

- **Not a Star Wars product.** No affiliation with, endorsement by, or assets
  from Lucasfilm or Disney. Every pilot is an original archetype — no trademarked
  name, character, or likeness is used. See the trademark note in `LICENSE`.
- **Not online, and nothing to install.** One folder, one browser, no accounts,
  and no data leaves the machine. Only your best score is kept, in the browser's
  own local storage.
- **Not multiplayer.** It's a solo run — the depth comes from the pilots, their
  abilities, and chasing your own high score.
- **Not a physics simulator.** Movement is classic grid-step Snake, smoothed for
  feel, not a flight model.

## At a glance

| | |
|---|---|
| **Type** | Arcade survival (Snake, reimagined as a starfighter run) |
| **Players** | 1 |
| **Pilots** | 8 original archetypes, each with a unique trail + ability |
| **Abilities** | 5 — Overdrive, Phase Shift, Foresight, Tractor Beam, Deflector |
| **Skill levels** | Padawan / Knight / Master |
| **Walls** | Solid or wrap-around (toggle) |
| **Hazards** | Growing asteroid field, plus a roaming seeker on Knight & Master |
| **Extras** | Combo multipliers, rare power cells, screen shake, particles |
| **Feel** | Fixed-step grid ticks, interpolated for smooth 60fps motion |
| **Audio** | Fully synthesized (WebAudio) — engine hum, crystal chime, crash |
| **Persistence** | High score saved in `localStorage` |
| **Tech** | Vanilla HTML/CSS/JS + canvas. No build, no dependencies, no assets |
| **Port** | 8129 |

## Features

- **Eight pilots, eight ways to fly.** The Vanguard is a steady all-rounder; the
  Ace has a blazing throttle but no forgiveness; the Navigator turns on a credit;
  the Smuggler pulls crystals close and banks power fast; the droid Orbo-9 slips
  through its own wake; the Renegade flies long and reckless; the Veteran is slow,
  armoured, and quick to charge; and the Seeker is a whisper-thin, razor-reflex
  glass cannon. Speed, agility, charge rate, and starting length all differ.
- **A signature ability per pilot, charged by crystals.** Fill the meter and fire
  **Overdrive** (an afterburner speed burst), **Phase Shift** (your ion trail
  passes through you), **Foresight** (time crawls so tight corners read clean),
  **Tractor Beam** (nearby crystals drift into your path), or **Deflector** (a
  shield that shrugs off a single crash).
- **A field that fights back.** Asteroids accumulate as the run goes on, the speed
  ramps up every few crystals, and on Knight and Master a slow **seeker** mine
  starts hunting you down — always slower than you, always escapable.
- **Modern arcade juice.** The grid ticks on a fixed step but the ship and trail
  are interpolated so motion is smooth, not choppy. Fast consecutive grabs build a
  **combo multiplier**; rare **power cells** are worth a burst of points and
  length. Pickups throw sparks, crashes shake the screen and detonate the ship,
  and the ion trail glows and shifts colour as it streams.
- **Drawn and synthesized from nothing.** Starfield, nebulae, asteroids, crystals,
  power cells, the ship, the trail, the seeker, portraits, and HUD are all canvas
  primitives; the engine hum, crystal chime, ability whoosh, and crash are all
  generated live. No image, audio, or font file ships with the game.

## How to use it

1. Open the game and choose a **skill** — Padawan, Knight, or Master.
2. Pick your **walls** — Solid (the border is deadly) or Wrap-around (fly off one
   edge and reappear on the other).
3. Choose a **pilot**. Watch the speed / agility / charge / start bars and read
   each one's ability — they fly very differently.
4. Press **Launch Run**. Steer through the field, grab crystals to grow and score,
   fire your ability when the meter fills, and last as long as you can.

**Controls**

- **Steer** — `W` `A` `S` `D` or the arrow keys.
- **Ability** — `Space` or `Shift` (once the meter reads READY).
- **Pause** — `P` or `Esc`.
- **Touch** — swipe to steer, tap to fire your ability.

## Run it locally

From the repository folder:

```
python -m http.server 8129
```

Then open **http://localhost:8129**. Any static file server works — or just open
`index.html` directly in a browser. There is no build step and nothing to
install.

## Project structure

```
kyber-run/
├── index.html          Title / pilot select, the run stage, the result card
├── css/
│   └── style.css        Dark space-console theme — glows, panels, ion accents
├── js/
│   ├── data.js          Config + the 8 pilots and their abilities
│   ├── portraits.js     Original stylized pilot portraits, drawn with canvas paths
│   ├── audio.js         Synthesized sound — engine hum, crystal, crash (WebAudio)
│   ├── engine.js        The run: grid, interpolation, hazards, particles, rendering
│   └── ui.js            Menu, pilot picker, and the flow between screens
├── README.md
└── LICENSE
```

Adding a pilot means appending one object to `PILOTS` in `js/data.js` (and, if it
needs a new face, one drawer in `js/portraits.js`). Neither requires touching the
engine.

## License

Dual-licensed — MIT for the code, CC BY-NC-SA 4.0 for the written game content.
See [LICENSE](LICENSE), including the trademark note on "Star Wars".
