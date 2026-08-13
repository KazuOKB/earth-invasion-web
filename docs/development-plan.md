# Earth Invasion v1 Development Plan

## 1. Purpose

Earth Invasion v0 is a short horizontal shooter implemented in Pygame. It already provides a useful reference for the core rules: player movement, continuous firing, multiple enemy phases, collisions, HP, score, difficulty profiles, a boss encounter, rankings, and screen transitions.

The v1 project rebuilds that game for the browser with Phaser 4 + TypeScript + Vite.

The objective is **not** a line-by-line Python-to-TypeScript port. The v0 repository is treated as an executable specification. Rules that already work should be reused conceptually; presentation and interaction should be redesigned where Phaser gives us a better result.

Reference implementation:

- <https://github.com/KazuOKB/Earth_Invasion_Game>

## 2. Product direction

The target is a compact, replayable 2D side-scrolling shooter with substantially stronger game feel than v0.

The first priority is not adding more content. The first priority is making a small amount of content feel good.

The initial quality bar is:

> Moving the UFO and destroying ten meteors in v1 should feel better than playing the feature-complete v0 build.

That means v1 should add modern feedback early:

- parallax starfield
- readable projectile visuals
- muzzle flash
- impact flash
- explosion particles
- light screen shake
- short hit stop where appropriate
- score popups
- clear damage feedback
- responsive audio hooks

These effects must remain configurable so they can be tuned or disabled without rewriting combat logic.

## 3. Technical baseline

Initial stack:

- Phaser 4
- TypeScript
- Vite
- npm
- browser-first deployment

React is deliberately excluded from the game runtime at the start. Phaser owns the canvas and game lifecycle. A separate web UI framework may be introduced later if the project grows to include account management, cloud ranking, storefront-like screens, or a larger web application shell.

## 4. What remains from v0

The following v0 concepts are valuable and should guide v1:

- fixed logical game coordinates independent of browser window size
- named game phases instead of numeric flags
- named game status instead of magic values
- configuration outside core update logic
- input translated into game commands rather than scattered key checks
- gameplay events separated from sound/effect selection
- deterministic, testable game rules where practical
- separate Normal / Hard / Test profiles

The exact Python class boundaries do not need to survive.

## 5. Architectural rules

### 5.1 Keep dependencies understandable

Preferred direction:

```text
Phaser Scene / Input
        ↓
Game commands
        ↓
Gameplay state and systems
        ↓
Gameplay events
        ↓
Renderer / effects / audio
```

Gameplay code should not need to know which sound file, particle texture, filter, or camera effect represents an event.

### 5.2 Avoid premature framework design

Do not start with a generic Entity Component System.

For this project, readable classes and small behaviors are preferred. A developer should be able to answer questions such as "where does the spread shot come from?" or "why does this enemy move in a sine wave?" by opening one or two obvious files.

### 5.3 Composition over giant classes

Avoid recreating a single `GameSession` or `GameScene` that owns every rule.

Expected high-level responsibilities:

```text
GameScene
├── StageSystem
├── SpawnSystem
├── CombatSystem
└── presentation/effect helpers
```

Entities can remain simple objects/classes. Reusable movement and attack patterns should become small behavior modules only after the second use case appears.

### 5.4 Data-driven tuning, not data-driven everything

Good candidates for JSON or TypeScript configuration objects:

- enemy HP
- movement speed
- spawn interval
- weapon cooldown
- projectile speed
- score values
- stage wave definitions
- difficulty modifiers
- effect intensity

Complex behavior should remain readable TypeScript rather than being encoded into a hard-to-debug generic data language.

## 6. Proposed source layout

The structure should grow toward the following shape, but directories should only be added when they have real content:

```text
src/
├── main.ts
└── game/
    ├── createGame.ts
    ├── constants.ts
    ├── scenes/
    │   ├── BootScene.ts
    │   ├── TitleScene.ts
    │   ├── GameScene.ts
    │   └── ResultScene.ts
    ├── entities/
    │   ├── Player.ts
    │   ├── Enemy.ts
    │   ├── Boss.ts
    │   └── Projectile.ts
    ├── behaviors/
    │   ├── movement/
    │   └── attacks/
    ├── systems/
    │   ├── StageSystem.ts
    │   ├── SpawnSystem.ts
    │   └── CombatSystem.ts
    ├── effects/
    │   ├── ExplosionEffect.ts
    │   ├── HitEffect.ts
    │   └── ScreenShake.ts
    └── data/
        ├── enemies.ts
        ├── weapons.ts
        └── stages.ts
```

Do not create empty architecture merely to match this diagram.

## 7. Migration roadmap

Implementation note (2026-08-14): the first port established the complete v0 gameplay loop and screen flow before later content redesign. Phase 1, the relevant structural parts of Phase 3, the v0 enemy/boss flow, and most retained Phase 6 features are now present. The dedicated game-feel, automated-test, and browser-release passes remain active work.

### Phase 0 — Repository bootstrap

Goal: establish a clean v1 codebase without touching v0.

Deliverables:

- Vite + TypeScript project
- Phaser 4 dependency
- one boot scene
- responsive fixed-aspect canvas
- README linking to v0
- this development plan
- `npm run build` and `npm run typecheck`

Exit condition:

- a fresh clone can install dependencies and display the v1 bootstrap screen

### Phase 1 — Smallest playable vertical slice

Goal: reproduce only the minimum interaction loop.

Implement:

- player UFO
- vertical movement
- held-button laser firing
- meteor spawning
- projectile movement
- player/meteor and laser/meteor collisions
- score
- reset/restart

Do **not** port chasers, shooters, rankings, boss logic, difficulty selection, or all v0 screens yet.

Exit condition:

- the player can move, shoot, destroy meteors, take damage, and restart

### Phase 2 — Game feel pass

Goal: make the Phase 1 slice feel substantially more modern than v0 before adding content.

Implement and tune:

- 3-layer or similar parallax background
- projectile glow/trail
- muzzle flash
- enemy impact flash
- meteor destruction particles
- small camera shake
- short hit stop
- damage flash
- floating score feedback
- audio event hooks

Keep intensities in configuration.

Exit condition:

- destroying repeated meteors is visually and audibly satisfying without relying on additional enemy types

### Phase 3 — Clean gameplay structure

Goal: refactor only the abstractions proven necessary by Phases 1-2.

Expected work:

- separate combat/collision responsibility from `GameScene`
- separate spawn responsibility
- formalize gameplay events
- add targeted unit tests for framework-independent calculations
- establish reusable movement/attack behavior interfaces if multiple enemies now need them

Exit condition:

- adding a second enemy type does not require editing unrelated rendering, input, or UI code

### Phase 4 — Enemy patterns and waves

Goal: move from time-only phases to deliberately composed encounters.

Add reusable patterns such as:

- straight movement
- chase movement
- sine movement
- aimed shot
- spread shot
- charge/rush

Stage progression should become explicit wave data rather than a growing set of conditionals.

Example conceptual wave:

```text
3 meteors
→ 5 meteors with tighter spacing
→ left/right chaser entry
→ short recovery gap
→ shooters with aimed fire
```

Exit condition:

- a stage can be rearranged mainly by editing wave definitions and small behavior parameters

### Phase 5 — Boss redesign

Goal: make the boss a distinct encounter rather than a high-HP normal shooter.

Target at least three readable phases, for example:

1. aimed/spread projectile pattern
2. telegraphed laser attack
3. charge attack plus denser projectile pressure

Prioritize clear telegraphs over raw projectile density.

Exit condition:

- the player can identify boss phases from behavior and visuals, not only from remaining HP

### Phase 6 — Full v0 feature parity where still useful

Consider porting:

- title screen
- rules/help screen
- Normal / Hard / Test profiles
- score result screen
- retry flow
- local ranking
- BGM/SFX controls

Do not port a v0 feature merely because it exists. Re-evaluate it against the v1 experience.

Exit condition:

- every retained v0 feature has an intentional v1 implementation

### Phase 7 — Browser release

Goal: make the web build easy to play and maintain.

Implement:

- production build verification
- GitHub Actions CI
- GitHub Pages deployment
- keyboard help visible in the web UI
- loading/error handling for assets
- basic mobile/responsive investigation without changing the core desktop controls yet

Exit condition:

- `main` deploys a playable build to a stable public URL

## 8. Testing strategy

Do not attempt to unit-test Phaser itself.

Prefer tests for rules and transformations that can be expressed independently of rendering, such as:

- cooldown calculations
- damage and invulnerability rules
- score calculation
- stage/wave progression
- difficulty modifiers
- movement vector calculations
- spawn selection

Use browser/game-level smoke tests later for scene transitions and asset loading.

## 9. Readability standard

The project should remain editable by someone who understands TypeScript but is not a Phaser expert.

Rules:

- prefer descriptive names over abbreviations
- avoid magic numbers in gameplay code
- one file should have one obvious reason to change
- keep functions short when they represent independent game actions
- use comments for intent and non-obvious tradeoffs, not for narrating syntax
- prefer explicit code over clever metaprogramming
- introduce interfaces/abstractions after repeated need appears, not before
- keep external-library usage near the presentation/framework boundary when practical

## 10. Definition of the first meaningful v1 milestone

The first meaningful milestone is **not v0 feature parity**.

It is complete when:

- the UFO can move vertically
- the UFO can continuously fire
- meteors spawn and cross the playfield
- collisions and damage work
- meteors can be destroyed for score
- restart works
- the background has depth through parallax
- shooting and impacts have modern feedback
- the code is still easy to trace from input to gameplay event to visual/audio feedback

Once this is achieved, enemy variety and boss work can begin without sacrificing maintainability.
