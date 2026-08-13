import type { GamePhase } from '../data/profiles';

export interface Body {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MovingBody extends Body {
  vx: number;
  vy: number;
}

export interface Enemy extends Body {
  id: number;
  kind: Exclude<GamePhase, 'boss'>;
  speed: number;
  trackingSpeed: number;
  shotCooldown: number;
}

export interface Boss extends Body {
  health: number;
  direction: 1 | -1;
  shotCooldown: number;
}

export interface GameplayEvents {
  beamFired: boolean;
  destroyed: Array<{ x: number; y: number; reward: number }>;
  bossHits: Array<{ x: number; y: number }>;
  playerHit: 'contact' | 'projectile' | null;
  phaseChanged: boolean;
  finished: 'clear' | 'game-over' | null;
}

export interface PlayerCommand {
  verticalDirection: -1 | 0 | 1;
  fire: boolean;
}
