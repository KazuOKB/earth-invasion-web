export type Difficulty = 'normal' | 'hard' | 'test';

export interface GameProfile {
  label: string;
  player: { maxHealth: number; invincibility: number; speed: number };
  weapon: { cooldown: number; speed: number };
  meteor: { minSpeed: number; maxSpeed: number };
  chaser: { horizontalSpeed: number; trackingSpeed: number };
  shooter: { horizontalSpeed: number; shotInterval: number; projectileSpeed: number };
  boss: { maxHealth: number; verticalSpeed: number; shotInterval: number; projectileSpeed: number };
  wave: { countScale: number; intervalScale: number; delayScale: number };
}

const normal: GameProfile = {
  label: 'NORMAL',
  player: { maxHealth: 3, invincibility: 1.2, speed: 240 },
  weapon: { cooldown: 0.2, speed: 600 },
  meteor: { minSpeed: 160, maxSpeed: 260 },
  chaser: { horizontalSpeed: 210, trackingSpeed: 150 },
  shooter: { horizontalSpeed: 100, shotInterval: 1.2, projectileSpeed: 240 },
  boss: { maxHealth: 12, verticalSpeed: 80, shotInterval: 0.85, projectileSpeed: 280 },
  wave: { countScale: 1, intervalScale: 1, delayScale: 1 },
};

export const PROFILES: Record<Difficulty, GameProfile> = {
  normal,
  hard: {
    label: 'HARD',
    player: { maxHealth: 2, invincibility: 0.9, speed: 240 },
    weapon: normal.weapon,
    meteor: { minSpeed: 190, maxSpeed: 300 },
    chaser: { horizontalSpeed: 235, trackingSpeed: 180 },
    shooter: { horizontalSpeed: 115, shotInterval: 0.9, projectileSpeed: 290 },
    boss: { maxHealth: 18, verticalSpeed: 100, shotInterval: 0.65, projectileSpeed: 330 },
    wave: { countScale: 1, intervalScale: 0.8, delayScale: 0.75 },
  },
  test: {
    ...normal,
    label: 'TEST',
    boss: { ...normal.boss, maxHealth: 1 },
    wave: { countScale: 0.2, intervalScale: 0.25, delayScale: 0.45 },
  },
};

export const DIFFICULTIES: Difficulty[] = ['normal', 'hard', 'test'];

export function nextDifficulty(current: Difficulty): Difficulty {
  return DIFFICULTIES[(DIFFICULTIES.indexOf(current) + 1) % DIFFICULTIES.length];
}
