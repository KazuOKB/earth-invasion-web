import { describe, expect, it } from 'vitest';
import { PROFILES } from '../data/profiles';
import { STAGE_1_WAVES } from '../data/waves';
import type { WaveDefinition } from '../data/waves';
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
  });

  it('emits each scheduled enemy and waits for delayAfter before the boss', () => {
    const wave: WaveDefinition = {
      label: 'TEST MIX',
      enemies: [
        { type: 'meteor', count: 2, interval: 1 },
        { type: 'chaser', count: 1, interval: 1.5 },
      ],
      delayAfter: 0.5,
    };
    const stage = new StageController(PROFILES.normal, [wave]);

    expect(stage.remainingSeconds).toBe(2.5);
    expect(stage.update(0.99).spawnKinds).toEqual([]);
    expect(stage.update(0.01).spawnKinds).toEqual(['meteor']);
    expect(stage.update(0.5).spawnKinds).toEqual(['chaser']);
    expect(stage.update(0.5).spawnKinds).toEqual(['meteor']);

    const completed = stage.update(0.5);
    expect(completed).toEqual({ spawnKinds: [], waveChanged: true, bossStarted: true });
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
    const spawned = [...firstTransition.spawnKinds];

    while (stage.waveNumber !== null) {
      const remaining = stage.remainingSeconds;
      expect(remaining).not.toBeNull();
      if (remaining === null) break;
      const update = stage.update(remaining);
      expect(update.waveChanged).toBe(true);
      spawned.push(...update.spawnKinds);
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

function countKinds(kinds: Array<'meteor' | 'chaser' | 'shooter'>): Record<string, number> {
  return kinds.reduce<Record<string, number>>((counts, kind) => {
    counts[kind] = (counts[kind] ?? 0) + 1;
    return counts;
  }, {});
}
