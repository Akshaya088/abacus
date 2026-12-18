# G1573 Cobalt Mine — Ancient Relic Abacus

A tactile 2D underground cobalt mine strategy game built with **HTML5, CSS3, and Vanilla JavaScript**. Slide glowing cobalt-alloy beads across an ancient 10×10 relic abacus to unlock subterranean seals, survive magnetic ore tremors, and master all five levels.

![G1573 Cobalt Mine Preview](assets/screenshots/gameplay-preview.svg)

## Features
- **2D Underground Cobalt Mine Environment**: Animated DPR-scaled particle canvas, glowing blue crystal formations, stalactite ceiling, timber mine-shaft beams, and swaying cavern lanterns.
- **Cobalt-Alloy Sliding Mechanics**: Smooth spring-physics bead sliding via **mouse drag**, **mobile touch**, **click/tap**, or **keyboard arrows**, with strict bounds clamping to prevent invalid bead positions.
- **5 Progressive Levels + Sandbox Mode**:
  1. **Level 1 — Surface Vein**: 2-column beginner abacus (`3–16`), `12` moves, magnetic tremors disabled.
  2. **Level 2 — Crystal Cavern**: 5-column abacus (`18–48`), tight `10`-move budget, magnetic ore tremors with 3s warnings.
  3. **Level 3 — Smelting Forge**: 6-column multi-target equations requiring exact column-sum balancing within `16` moves.
  4. **Level 4 — Rune Vault**: 8-column place-value (`×1` to `×10M`) calculations with shifting magnetic conditions (`NORMAL`, `SURGE ⚡`, `DAMPENED`).
  5. **Level 5 — Abyssal Core**: 10-column master challenge (`10,000–999,999`) with fast advanced tremors, `20` moves, and a grand victory celebration.
  - **Sandbox — Free Survey**: Open 10×10 exploration with unlimited moves.
- **Move Budget & Exact-Match Refunds**: Every valid bead move deducts 1 move; achieving exact-match / Resonance bonuses refunds `+2` moves. Reaching `0` moves triggers Game Over.
- **Saved Progression (`localStorage`)**: Automatically saves unlocked levels, completed levels, best scores, and audio settings.
- **Procedural Web Audio Engine**: Original synthesized ambient cavern music, bead clacks, UI clicks, tremor warnings/rumbles, victory fanfares, and game-over cues with Master Volume, Music, and Mute controls.
- **Mobile & Desktop Optimized**: `viewport-fit=cover`, safe-area padding, `touch-action: none` on rods to prevent unwanted scrolling, and `prefers-reduced-motion` support.

## Controls
- **Mouse**: Click any bead to slide it and its neighbors, or drag horizontally across the rod.
- **Touch (Android / iOS)**: Tap or drag beads horizontally without triggering page scroll.
- **Keyboard**:
  - `ArrowLeft` / `ArrowRight` on a focused bead: Slide active count `+1` / `-1`
  - `P`: Pause / Resume gameplay
  - `Esc`: Close open modals or resume from Pause

## Project Structure
```text
├── assets/
│   ├── screenshots/
│   │   └── gameplay-preview.svg
│   ├── cavern-stalactites.svg
│   ├── cobalt-emblem.svg
│   ├── crystals-left.svg
│   ├── crystals-right.svg
│   └── favicon.svg
├── index.html
├── style.css
├── script.js
├── vercel.json
├── .gitignore
└── README.md
```

## Running Locally & Deploying
- **Local**: Open `index.html` directly in any modern browser, or serve the folder with any static HTTP server.
- **Vercel**: Import the GitHub repository into [Vercel](https://vercel.com) (framework preset: **Other** / static) or run `vercel --prod`. `vercel.json` configures static routing and asset caching automatically.
