import { describe, expect, it } from 'vitest';
import { GAME_HEIGHT, GAME_WIDTH, HUD_HEIGHT } from '../constants';
import { PROFILES } from '../data/profiles';
import { STAGE_1_WAVES } from '../data/waves';
import { GameSession } from './GameSession';
import type { Enemy, GameplayEvents, MovingBody, PlayerCommand } from './types';

const idle: PlayerCommand = { verticalDirection: 0, fire: false };
const fire: PlayerCommand = { verticalDirection: 0, fire: true };

describe('GameSession characterization', () => {
  it('moves the player at the configured speed and clamps it to the playfield', () => {
    const session = createSession();
    const startingY = session.player.y;

    session.update({ verticalDirection: -1, fire: false }, 0.25);
    expect(session.player.y).toBe(startingY - PROFILES.test.player.speed * 0.25);

    session.update({ verticalDirection: -1, fire: false }, 10);
    expect(session.player.y).toBe(HUD_HEIGHT);

    const downwardSession = createSession();
    downwardSession.update({ verticalDirection: 1, fire: false }, 10);
    expect(downwardSession.player.y).toBe(GAME_HEIGHT - downwardSession.player.height);
  });

  it('fires immediately, enforces the configured cooldown, and moves beams', () => {
    const session = createSession();

    const fired = session.update(fire, 0.01);
    expect(fired.beamFired).toBe(true);
    expect(session.beams).toHaveLength(1);
    expect(session.beams[0].x).toBe(session.player.x + session.player.width);

    const beamStartX = session.beams[0].x;
    const beforeCooldown = PROFILES.test.weapon.cooldown - 0.01;
    const blocked = session.update(fire, beforeCooldown);
    expect(blocked.beamFired).toBe(false);
    expect(session.beams).toHaveLength(1);
    expect(session.beams[0].x).toBeCloseTo(beamStartX + PROFILES.test.weapon.speed * beforeCooldown);

    const ready = session.update(fire, 0.011);
    expect(ready.beamFired).toBe(true);
    expect(session.beams).toHaveLength(2);
  });

  it('moves player and enemy projectiles and removes them outside the world', () => {
    const session = createSession();
    session.beams.push(body({ x: 200, y: 200, vx: 100, vy: 0 }));
    session.enemyProjectiles.push(body({ x: 500, y: 250, vx: -200, vy: 40 }));

    session.update(idle, 0.5);

    expect(session.beams[0].x).toBe(250);
    expect(session.enemyProjectiles[0].x).toBe(400);
    expect(session.enemyProjectiles[0].y).toBe(270);

    session.beams[0].x = GAME_WIDTH;
    session.enemyProjectiles[0].x = -session.enemyProjectiles[0].width;
    session.update(idle, 0.01);
    expect(session.beams).toHaveLength(0);
    expect(session.enemyProjectiles).toHaveLength(0);
  });

  it('consumes a beam, destroys an overlapping enemy, and awards its score', () => {
    const session = createSession();
    session.beams.push(body({ x: 300, y: 200, vx: 0, vy: 0 }));
    session.enemies.push(enemyAt(300, 200, 'meteor'));

    const events = session.update(idle, 0.01);

    expect(events.destroyed).toEqual([{ x: 305, y: 205, reward: 100 }]);
    expect(session.beams).toHaveLength(0);
    expect(session.enemies).toHaveLength(0);
    expect(session.score).toBe(100);
  });

  it('applies damage once during invincibility and transitions to game over at zero health', () => {
    const session = createSession();

    session.enemies.push(enemyAt(session.player.x, session.player.y, 'meteor'));
    const firstHit = session.update(idle, 0.01);
    expect(firstHit.playerHit).toBe('contact');
    expect(session.player.health).toBe(PROFILES.test.player.maxHealth - 1);
    expect(session.player.invincibility).toBe(PROFILES.test.player.invincibility);

    session.enemyProjectiles.push(body({ x: session.player.x, y: session.player.y, vx: 0, vy: 0 }));
    const ignoredHit = session.update(idle, 0.01);
    expect(ignoredHit.playerHit).toBeNull();
    expect(session.player.health).toBe(PROFILES.test.player.maxHealth - 1);
    expect(session.enemyProjectiles).toHaveLength(0);

    expireInvincibilityAndHit(session);
    expect(session.player.health).toBe(1);
    const finalHit = expireInvincibilityAndHit(session);
    expect(finalHit.playerHit).toBe('projectile');
    expect(finalHit.finished).toBe('game-over');
    expect(session.player.health).toBe(0);
    expect(session.status).toBe('game-over');
  });

  it('uses an injected random sequence for repeatable spawn position and speed', () => {
    const values = [0.25, 0.75];
    const first = createSession(sequence(values));
    const second = createSession(sequence(values));

    const firstSpawnDelay = STAGE_1_WAVES[0].enemies[0].interval * PROFILES.test.wave.intervalScale;
    first.update(idle, firstSpawnDelay);
    second.update(idle, firstSpawnDelay);

    expect(first.enemies).toEqual(second.enemies);
    expect(first.enemies[0].kind).toBe('meteor');
    expect(first.enemies[0].speed).toBe(
      PROFILES.test.meteor.minSpeed + 0.25 * (PROFILES.test.meteor.maxSpeed - PROFILES.test.meteor.minSpeed),
    );
    expect(first.enemies[0].y).toBe(HUD_HEIGHT + 0.75 * (GAME_HEIGHT - 130 - HUD_HEIGHT));
  });

  it('applies the Wave 2 alternating appearance pattern before normal enemy movement', () => {
    const session = createSession(() => 0.5);
    const firstWaveDuration = session.remainingSeconds;
    expect(firstWaveDuration).not.toBeNull();
    if (firstWaveDuration === null) return;

    session.update(idle, firstWaveDuration);
    session.enemies = [];
    const interval = STAGE_1_WAVES[1].enemies[0].interval * PROFILES.test.wave.intervalScale;
    session.update(idle, interval);
    session.update(idle, interval);

    expect(session.enemies.map((enemy) => enemy.y)).toEqual([154, 316]);
  });

  it('reuses the Test profile to advance all short waves and spawn the boss', () => {
    const session = createSession(() => 0);

    expect(session.waveNumber).toBe(1);
    expect(session.waveCount).toBe(STAGE_1_WAVES.length);

    for (let waveNumber = 1; waveNumber <= STAGE_1_WAVES.length; waveNumber += 1) {
      const remaining = session.remainingSeconds;
      expect(remaining).not.toBeNull();
      if (remaining === null) return;
      const events = session.update(idle, remaining);
      expect(events.waveChanged).toBe(true);
      session.enemies = [];
      session.enemyProjectiles = [];
    }

    expect(session.waveNumber).toBeNull();
    expect(session.remainingSeconds).toBeNull();
    expect(session.enemies).toHaveLength(0);
    expect(session.enemyProjectiles).toHaveLength(0);
    expect(session.boss?.health).toBe(PROFILES.test.boss.maxHealth);
  });

  it('damages and defeats the Test profile boss, awards score, and enters game clear', () => {
    const session = createSession(() => 0);
    advanceToBoss(session);
    const boss = session.boss;
    expect(boss).not.toBeNull();
    if (!boss) return;

    session.beams.push(body({ x: boss.x, y: boss.y + 2, vx: 0, vy: 0 }));
    const events = session.update(idle, 0.01);

    expect(events.bossHits).toHaveLength(1);
    expect(boss.health).toBe(0);
    expect(session.score).toBe(2100);
    expect(events.finished).toBe('clear');
    expect(session.status).toBe('clear');
  });
});

function createSession(randomSource: () => number = () => 0.5): GameSession {
  return new GameSession('test', randomSource);
}

function body(values: Pick<MovingBody, 'x' | 'y' | 'vx' | 'vy'>): MovingBody {
  return { ...values, width: 10, height: 10 };
}

function enemyAt(x: number, y: number, kind: Enemy['kind']): Enemy {
  return {
    id: 999,
    kind,
    x,
    y,
    width: 10,
    height: 10,
    speed: 0,
    trackingSpeed: 0,
    shotCooldown: Number.POSITIVE_INFINITY,
  };
}

function expireInvincibilityAndHit(session: GameSession): GameplayEvents {
  session.update(idle, PROFILES.test.player.invincibility);
  session.enemyProjectiles.push(body({ x: session.player.x, y: session.player.y, vx: 0, vy: 0 }));
  return session.update(idle, 0.01);
}

function sequence(values: number[]): () => number {
  let index = 0;
  return () => values[index++ % values.length];
}

function advanceToBoss(session: GameSession): void {
  while (session.waveNumber !== null) {
    const remaining = session.remainingSeconds;
    if (remaining === null) return;
    session.update(idle, remaining);
    session.enemies = [];
    session.enemyProjectiles = [];
  }
}
