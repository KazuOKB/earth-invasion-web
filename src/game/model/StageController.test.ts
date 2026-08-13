import { describe, expect, it } from 'vitest';
import { PROFILES } from '../data/profiles';
import { STAGE_1_WAVES } from '../data/waves';
import type { EnemyKind, SpawnRequest, WaveDefinition } from '../data/waves';
import { StageController } from './StageController';

describe('StageController', () => {
  it('exposes the seven Stage 1 wave compositions as editable data', () => {
    expect(STAGE_1_WAVES.map((wave) => wave.enemies.map((group) => group.type))).toEqual([
      ['meteor'],
      ['meteor'],
      ['chaser'],
      ['meteor', 'chaser'],
      ['shooter'],
      ['chaser', 'shooter'],
      ['meteor', 'chaser', 'shooter'],
    ]);
    expect(STAGE_1_WAVES.map((wave) => wave.enemies.map((group) => group.pattern ?? 'random'))).toEqual([
      ['random'],
      ['alternating'],
      ['random'],
      ['lanes', 'random'],
      ['lanes'],
      ['random', 'random'],
      ['random', 'random', 'random'],
    ]);
  });

  it('emits each scheduled enemy and waits for delayAfter before the boss', () => {
    const wave: WaveDefinition = {
      label: 'TEST MIX',
      enemies: [
        { type: 'meteor', count: 2, interval: 1, pattern: 'alternating' },
        { type: 'chaser', count: 1, interval: 1.5, pattern: 'lanes' },
      ],
      delayAfter: 0.5,
    };
    const stage = new StageController(PROFILES.normal, [wave]);

    expect(stage.remainingSeconds).toBe(2.5);
    expect(stage.update(0.99).spawnRequests).toEqual([]);
    expect(stage.update(0.01).spawnRequests).toEqual([
      { type: 'meteor', pattern: 'alternating', patternIndex: 0 },
    ]);
    expect(stage.update(0.5).spawnRequests).toEqual([
      { type: 'chaser', pattern: 'lanes', patternIndex: 0 },
    ]);
    expect(stage.update(0.5).spawnRequests).toEqual([
      { type: 'meteor', pattern: 'alternating', patternIndex: 1 },
    ]);

    const completed = stage.update(0.5);
    expect(completed).toEqual({ spawnRequests: [], waveChanged: true, bossStarted: true });
    expect(stage.waveNumber).toBeNull();
    expect(stage.remainingSeconds).toBeNull();
  });

  it('uses the Test profile to visit every wave quickly and carries extra time', () => {
    const stage = new StageController(PROFILES.test);

    expect(stage.waveCount).toBe(7);
    expect(stage.waveNumber).toBe(1);
    expect(stage.waveLabel).toBe(STAGE_1_WAVES[0].label);
    const firstDuration = stage.remainingSeconds;
    expect(firstDuration).not.toBeNull();
    if (firstDuration === null) return;

    const firstTransition = stage.update(firstDuration + 0.1);
    expect(firstTransition.waveChanged).toBe(true);
    expect(stage.waveNumber).toBe(2);
    expect(stage.waveElapsed).toBeCloseTo(0.1);
    const spawned = [...firstTransition.spawnRequests];

    while (stage.waveNumber !== null) {
      const remaining = stage.remainingSeconds;
      expect(remaining).not.toBeNull();
      if (remaining === null) break;
      const update = stage.update(remaining);
      expect(update.waveChanged).toBe(true);
      spawned.push(...update.spawnRequests);
    }

    expect(stage.waveNumber).toBeNull();
    expect(stage.waveLabel).toBe('BOSS');
    expect(countKinds(spawned)).toEqual({ meteor: 7, chaser: 6, shooter: 3 });
  });

  it('keeps the same waves while Hard and Test shorten their timing', () => {
    const normalDuration = durationBeforeBoss('normal');
    const hardDuration = durationBeforeBoss('hard');
    const testDuration = durationBeforeBoss('test');

    expect(normalDuration).toBeCloseTo(70.9);
    expect(hardDuration).toBeCloseTo(55.825);
    expect(testDuration).toBeCloseTo(11.48);
  });
});

function durationBeforeBoss(difficulty: keyof typeof PROFILES): number {
  const stage = new StageController(PROFILES[difficulty]);
  let duration = 0;
  while (stage.waveNumber !== null) {
    const remaining = stage.remainingSeconds;
    if (remaining === null) break;
    duration += remaining;
    stage.update(remaining);
  }
  return duration;
}

function countKinds(requests: SpawnRequest[]): Record<string, number> {
  return requests.reduce<Record<EnemyKind, number>>((counts, request) => {
    counts[request.type] += 1;
    return counts;
  }, { meteor: 0, chaser: 0, shooter: 0 });
}
