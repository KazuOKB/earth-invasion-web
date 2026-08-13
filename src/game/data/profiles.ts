export type Difficulty = 'normal' | 'hard' | 'test';
export type GamePhase = 'meteor' | 'chaser' | 'shooter' | 'boss';

export interface GameProfile {
  label: string;
  player: { maxHealth: number; invincibility: number; speed: number };
  weapon: { cooldown: number; speed: number };
  meteor: { interval: number; minSpeed: number; maxSpeed: number };
  chaser: { interval: number; horizontalSpeed: number; trackingSpeed: number };
  shooter: { interval: number; horizontalSpeed: number; shotInterval: number; projectileSpeed: number };
  boss: { maxHealth: number; verticalSpeed: number; shotInterval: number; projectileSpeed: number };
  phaseDurations: Record<Exclude<GamePhase, 'boss'>, number>;
}

const normal: GameProfile = {
  label: 'NORMAL',
  player: { maxHealth: 3, invincibility: 1.2, speed: 240 },
  weapon: { cooldown: 0.2, speed: 600 },
  meteor: { interval: 1.4, minSpeed: 160, maxSpeed: 260 },
  chaser: { interval: 1.1, horizontalSpeed: 210, trackingSpeed: 150 },
  shooter: { interval: 1.5, horizontalSpeed: 100, shotInterval: 1.2, projectileSpeed: 240 },
  boss: { maxHealth: 12, verticalSpeed: 80, shotInterval: 0.85, projectileSpeed: 280 },
  phaseDurations: { meteor: 20, chaser: 25, shooter: 30 },
};

export const PROFILES: Record<Difficulty, GameProfile> = {
  normal,
  hard: {
    label: 'HARD',
    player: { maxHealth: 2, invincibility: 0.9, speed: 240 },
    weapon: normal.weapon,
    meteor: { interval: 1.1, minSpeed: 190, maxSpeed: 300 },
    chaser: { interval: 0.85, horizontalSpeed: 235, trackingSpeed: 180 },
    shooter: { interval: 1.15, horizontalSpeed: 115, shotInterval: 0.9, projectileSpeed: 290 },
    boss: { maxHealth: 18, verticalSpeed: 100, shotInterval: 0.65, projectileSpeed: 330 },
    phaseDurations: { meteor: 18, chaser: 22, shooter: 26 },
  },
  test: {
    ...normal,
    label: 'TEST',
    boss: { ...normal.boss, maxHealth: 1 },
    phaseDurations: { meteor: 2, chaser: 2, shooter: 2 },
  },
};

export const DIFFICULTIES: Difficulty[] = ['normal', 'hard', 'test'];

export function nextDifficulty(current: Difficulty): Difficulty {
  return DIFFICULTIES[(DIFFICULTIES.indexOf(current) + 1) % DIFFICULTIES.length];
}
