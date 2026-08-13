# Earth Invasion Web

Modern web version of **Earth Invasion**, rebuilt with Phaser 4 and TypeScript.

The existing Pygame implementation remains the **v0 reference implementation**:

- <https://github.com/KazuOKB/Earth_Invasion_Game>

This repository is the new **v1** codebase. The goal is not to translate every Pygame file mechanically. We preserve the proven rules and data model where useful, while rebuilding rendering, effects, input, stage composition, and game feel for the browser.

## Tech stack

- Phaser 4
- TypeScript
- Vite
- npm

React is intentionally not part of the initial game runtime. It can be introduced later outside Phaser if the project needs account screens, rankings, or other application UI.

## Current milestone

The v0 gameplay loop is now playable in Phaser:

- title, rules, gameplay, and result screens
- Normal / Hard / Test profiles
- UFO movement and held-button beam fire
- meteor, chaser, shooter, and boss phases
- aimed enemy projectiles, collisions, health, invincibility, and score
- local top-five ranking stored in the browser
- parallax, projectile glow, impact particles, score popups, damage flash, and camera shake
- title, invasion, and boss BGM plus gameplay sound effects

The browser version intentionally uses `localStorage` for rankings. Broader browser-release work remains a later milestone.

See [docs/development-plan.md](docs/development-plan.md) for the migration plan and architectural rules.

## Local development

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
```

Type check only:

```bash
npm run typecheck
```

Automated characterization tests:

```bash
npm run test
```

## Controls

- `Enter`: start / confirm
- `D`: change difficulty on the title screen
- `R`: show rules, retry after saving a result
- `↑` / `↓`: move the UFO
- `Z`: hold to fire
- `Esc`: return to the title screen

On the result screen, enter up to 12 alphanumeric characters (plus spaces, `_`, or `-`) and press `Enter` to save the score.

## Repository policy

- `main` should stay runnable.
- Prefer small pull requests with one gameplay or presentation concern at a time.
- Keep game rules separate from Phaser-specific presentation when practical.
- Do not introduce a generic ECS unless the project actually outgrows the simpler entity/behavior/system structure.
