export type EnemyKind = 'meteor' | 'chaser' | 'shooter';
export type SpawnPattern = 'random' | 'alternating' | 'lanes';

export interface SpawnRequest {
  type: EnemyKind;
  pattern: SpawnPattern;
  patternIndex: number;
}

export interface WaveEnemyGroup {
  type: EnemyKind;
  count: number;
  interval: number;
  pattern?: SpawnPattern;
}

export interface WaveDefinition {
  label: string;
  enemies: WaveEnemyGroup[];
  delayAfter: number;
}

export const STAGE_1_WAVES: WaveDefinition[] = [
  {
    label: 'METEOR SCOUTS',
    enemies: [{ type: 'meteor', count: 4, interval: 1.4 }],
    delayAfter: 2,
  },
  {
    label: 'METEOR STORM',
    enemies: [{ type: 'meteor', count: 8, interval: 1.2, pattern: 'alternating' }],
    delayAfter: 2,
  },
  {
    label: 'CHASER PATROL',
    enemies: [{ type: 'chaser', count: 5, interval: 1.1 }],
    delayAfter: 2.5,
  },
  {
    label: 'CROSSING PATHS',
    enemies: [
      { type: 'meteor', count: 8, interval: 1.2, pattern: 'lanes' },
      { type: 'chaser', count: 4, interval: 1.8 },
    ],
    delayAfter: 2.4,
  },
  {
    label: 'SHOOTER LINE',
    enemies: [{ type: 'shooter', count: 5, interval: 1.5, pattern: 'lanes' }],
    delayAfter: 3,
  },
  {
    label: 'HUNTER ESCORT',
    enemies: [
      { type: 'chaser', count: 6, interval: 1.2 },
      { type: 'shooter', count: 4, interval: 1.7 },
    ],
    delayAfter: 3,
  },
  {
    label: 'FULL INVASION',
    enemies: [
      { type: 'meteor', count: 8, interval: 1 },
      { type: 'chaser', count: 6, interval: 1.25 },
      { type: 'shooter', count: 5, interval: 1.5 },
    ],
    delayAfter: 3,
  },
];
