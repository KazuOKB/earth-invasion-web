import { describe, expect, it } from 'vitest';
import { PROFILES } from '../data/profiles';
import { StageController } from './StageController';

describe('StageController', () => {
  it('advances through the Test profile phases and carries extra time', () => {
    const stage = new StageController(PROFILES.test);

    expect(stage.phase).toBe('meteor');
    expect(stage.remainingSeconds).toBe(PROFILES.test.phaseDurations.meteor);

    expect(stage.advance(PROFILES.test.phaseDurations.meteor + 0.5)).toBe(true);
    expect(stage.phase).toBe('chaser');
    expect(stage.remainingSeconds).toBe(PROFILES.test.phaseDurations.chaser - 0.5);

    expect(stage.advance(PROFILES.test.phaseDurations.chaser - 0.5)).toBe(true);
    expect(stage.phase).toBe('shooter');

    expect(stage.advance(PROFILES.test.phaseDurations.shooter)).toBe(true);
    expect(stage.phase).toBe('boss');
    expect(stage.remainingSeconds).toBeNull();
    expect(stage.advance(100)).toBe(false);
  });

  it('returns spawn decisions only for enemies active in the current phase', () => {
    const meteorStage = new StageController(PROFILES.test);
    expect(meteorStage.updateSpawning(PROFILES.test.meteor.interval)).toEqual(['meteor']);

    const chaserStage = new StageController(PROFILES.test);
    chaserStage.advance(PROFILES.test.phaseDurations.meteor);
    expect(chaserStage.updateSpawning(PROFILES.test.chaser.interval)).toEqual(['chaser']);

    const shooterStage = new StageController(PROFILES.test);
    shooterStage.advance(PROFILES.test.phaseDurations.meteor);
    shooterStage.advance(PROFILES.test.phaseDurations.chaser);
    expect(shooterStage.updateSpawning(PROFILES.test.shooter.interval)).toEqual(['shooter']);

    shooterStage.advance(PROFILES.test.phaseDurations.shooter);
    expect(shooterStage.updateSpawning(100)).toEqual([]);
  });
});
