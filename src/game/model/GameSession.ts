import { HUD_HEIGHT, GAME_HEIGHT, GAME_WIDTH } from '../constants';
import type { Difficulty, GamePhase, GameProfile } from '../data/profiles';
import { PROFILES } from '../data/profiles';
import { clamp, overlaps } from './geometry';
import type { Body, Boss, Enemy, GameplayEvents, MovingBody, PlayerCommand } from './types';

const PLAYER_SIZE = { width: 57, height: 38 };
const ENEMY_SIZES = {
  meteor: { width: 130, height: 130 },
  chaser: { width: 35, height: 29 },
  shooter: { width: 60, height: 40 },
} as const;
const BOSS_SIZE = { width: 173, height: 150 };
const BEAM_SIZE = { width: 24, height: 6 };
const PROJECTILE_SIZE = { width: 14, height: 8 };
const SCORE = { meteor: 100, chaser: 300, shooter: 500, bossHit: 100, clear: 2000 } as const;
const PHASES: GamePhase[] = ['meteor', 'chaser', 'shooter', 'boss'];

export class GameSession {
  readonly difficulty: Difficulty;
  readonly profile: GameProfile;
  readonly player: Body & { health: number; invincibility: number };
  phase: GamePhase = 'meteor';
  phaseElapsed = 0;
  score = 0;
  status: 'playing' | 'clear' | 'game-over' = 'playing';
  beams: MovingBody[] = [];
  enemies: Enemy[] = [];
  enemyProjectiles: MovingBody[] = [];
  boss: Boss | null = null;

  private beamCooldown = 0;
  private meteorSpawnCooldown: number;
  private chaserSpawnCooldown: number;
  private shooterSpawnCooldown: number;
  private nextEnemyId = 1;

  constructor(difficulty: Difficulty) {
    this.difficulty = difficulty;
    this.profile = PROFILES[difficulty];
    this.player = {
      x: 100,
      y: (HUD_HEIGHT + GAME_HEIGHT - PLAYER_SIZE.height) / 2,
      ...PLAYER_SIZE,
      health: this.profile.player.maxHealth,
      invincibility: 0,
    };
    this.meteorSpawnCooldown = this.profile.meteor.interval;
    this.chaserSpawnCooldown = this.profile.chaser.interval;
    this.shooterSpawnCooldown = this.profile.shooter.interval;
  }

  get remainingSeconds(): number | null {
    if (this.phase === 'boss') return null;
    return Math.max(this.profile.phaseDurations[this.phase] - this.phaseElapsed, 0);
  }

  update(command: PlayerCommand, elapsed: number): GameplayEvents {
    const events: GameplayEvents = {
      beamFired: false,
      destroyed: [],
      bossHits: [],
      playerHit: null,
      phaseChanged: false,
      finished: null,
    };
    if (this.status !== 'playing') return events;

    this.player.invincibility = Math.max(this.player.invincibility - elapsed, 0);
    this.movePlayer(command, elapsed);
    this.moveProjectiles(elapsed);
    events.beamFired = this.updateWeapon(command, elapsed);
    this.moveEnemies(elapsed);
    this.updateSpawning(elapsed);
    this.moveBoss(elapsed);
    this.updateEnemyFire(elapsed);
    this.resolveBeamEnemyCollisions(events);
    this.resolveBeamBossCollisions(events);
    if (this.status === 'playing') this.resolvePlayerCollisions(events);
    if (this.status === 'playing') this.updatePhase(elapsed, events);

    return events;
  }

  private movePlayer(command: PlayerCommand, elapsed: number): void {
    this.player.y = clamp(
      this.player.y + command.verticalDirection * this.profile.player.speed * elapsed,
      HUD_HEIGHT,
      GAME_HEIGHT - this.player.height,
    );
  }

  private moveProjectiles(elapsed: number): void {
    for (const beam of this.beams) {
      beam.x += beam.vx * elapsed;
    }
    this.beams = this.beams.filter((beam) => beam.x < GAME_WIDTH);

    for (const projectile of this.enemyProjectiles) {
      projectile.x += projectile.vx * elapsed;
      projectile.y += projectile.vy * elapsed;
    }
    this.enemyProjectiles = this.enemyProjectiles.filter(
      (projectile) =>
        projectile.x + projectile.width > 0 &&
        projectile.x < GAME_WIDTH &&
        projectile.y >= HUD_HEIGHT &&
        projectile.y < GAME_HEIGHT,
    );
  }

  private updateWeapon(command: PlayerCommand, elapsed: number): boolean {
    this.beamCooldown = Math.max(this.beamCooldown - elapsed, 0);
    if (!command.fire || this.beamCooldown > 0) return false;
    this.beams.push({
      x: this.player.x + this.player.width,
      y: this.player.y + (this.player.height - BEAM_SIZE.height) / 2,
      ...BEAM_SIZE,
      vx: this.profile.weapon.speed,
      vy: 0,
    });
    this.beamCooldown = this.profile.weapon.cooldown;
    return true;
  }

  private moveEnemies(elapsed: number): void {
    const playerCenter = this.player.y + this.player.height / 2;
    for (const enemy of this.enemies) {
      enemy.x -= enemy.speed * elapsed;
      if (enemy.kind === 'chaser') {
        const center = enemy.y + enemy.height / 2;
        const maxMovement = enemy.trackingSpeed * elapsed;
        enemy.y = clamp(enemy.y + clamp(playerCenter - center, -maxMovement, maxMovement), HUD_HEIGHT, GAME_HEIGHT - enemy.height);
      }
    }
    this.enemies = this.enemies.filter((enemy) => enemy.x + enemy.width > 0);
  }

  private updateSpawning(elapsed: number): void {
    if (this.phase === 'meteor' || this.phase === 'chaser') {
      this.meteorSpawnCooldown -= elapsed;
      while (this.meteorSpawnCooldown <= 0) {
        this.spawnEnemy('meteor');
        this.meteorSpawnCooldown += this.profile.meteor.interval;
      }
    }
    if (this.phase === 'chaser') {
      this.chaserSpawnCooldown -= elapsed;
      while (this.chaserSpawnCooldown <= 0) {
        this.spawnEnemy('chaser');
        this.chaserSpawnCooldown += this.profile.chaser.interval;
      }
    }
    if (this.phase === 'shooter') {
      this.shooterSpawnCooldown -= elapsed;
      while (this.shooterSpawnCooldown <= 0) {
        this.spawnEnemy('shooter');
        this.shooterSpawnCooldown += this.profile.shooter.interval;
      }
    }
  }

  private spawnEnemy(kind: Enemy['kind']): void {
    const size = ENEMY_SIZES[kind];
    let speed: number;
    let trackingSpeed = 0;
    let shotCooldown = 0;
    if (kind === 'meteor') {
      speed = this.random(this.profile.meteor.minSpeed, this.profile.meteor.maxSpeed);
    } else if (kind === 'chaser') {
      speed = this.profile.chaser.horizontalSpeed;
      trackingSpeed = this.profile.chaser.trackingSpeed;
    } else {
      speed = this.profile.shooter.horizontalSpeed;
      shotCooldown = this.profile.shooter.shotInterval;
    }
    this.enemies.push({
      id: this.nextEnemyId++,
      kind,
      x: GAME_WIDTH,
      y: this.random(HUD_HEIGHT, GAME_HEIGHT - size.height),
      ...size,
      speed,
      trackingSpeed,
      shotCooldown,
    });
  }

  private moveBoss(elapsed: number): void {
    if (!this.boss) return;
    this.boss.y += this.boss.direction * this.profile.boss.verticalSpeed * elapsed;
    if (this.boss.y <= HUD_HEIGHT) {
      this.boss.y = HUD_HEIGHT;
      this.boss.direction = 1;
    } else if (this.boss.y >= GAME_HEIGHT - this.boss.height) {
      this.boss.y = GAME_HEIGHT - this.boss.height;
      this.boss.direction = -1;
    }
  }

  private updateEnemyFire(elapsed: number): void {
    if (this.phase === 'shooter') {
      for (const shooter of this.enemies.filter((enemy) => enemy.kind === 'shooter')) {
        shooter.shotCooldown = Math.max(shooter.shotCooldown - elapsed, 0);
        if (shooter.shotCooldown === 0) {
          this.fireAimedProjectile(shooter.x - PROJECTILE_SIZE.width, shooter.y + (shooter.height - PROJECTILE_SIZE.height) / 2, this.profile.shooter.projectileSpeed);
          shooter.shotCooldown = this.profile.shooter.shotInterval;
        }
      }
    }
    if (this.boss) {
      this.boss.shotCooldown = Math.max(this.boss.shotCooldown - elapsed, 0);
      if (this.boss.shotCooldown === 0) {
        this.fireAimedProjectile(this.boss.x - PROJECTILE_SIZE.width, this.boss.y + (this.boss.height - PROJECTILE_SIZE.height) / 2, this.profile.boss.projectileSpeed);
        this.boss.shotCooldown = this.profile.boss.shotInterval;
      }
    }
  }

  private fireAimedProjectile(x: number, y: number, speed: number): void {
    const dx = this.player.x + this.player.width / 2 - (x + PROJECTILE_SIZE.width / 2);
    const dy = this.player.y + this.player.height / 2 - (y + PROJECTILE_SIZE.height / 2);
    const distance = Math.hypot(dx, dy) || 1;
    this.enemyProjectiles.push({ x, y, ...PROJECTILE_SIZE, vx: (dx / distance) * speed, vy: (dy / distance) * speed });
  }

  private resolveBeamEnemyCollisions(events: GameplayEvents): void {
    const remainingBeams: MovingBody[] = [];
    for (const beam of this.beams) {
      const hitIndex = this.enemies.findIndex((enemy) => overlaps(beam, enemy));
      if (hitIndex < 0) {
        remainingBeams.push(beam);
        continue;
      }
      const [enemy] = this.enemies.splice(hitIndex, 1);
      const reward = SCORE[enemy.kind];
      this.score += reward;
      events.destroyed.push({ x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2, reward });
    }
    this.beams = remainingBeams;
  }

  private resolveBeamBossCollisions(events: GameplayEvents): void {
    if (!this.boss) return;
    const remaining: MovingBody[] = [];
    for (const beam of this.beams) {
      if (!overlaps(beam, this.boss)) {
        remaining.push(beam);
        continue;
      }
      if (this.boss.health > 0) {
        this.boss.health -= 1;
        this.score += SCORE.bossHit;
        events.bossHits.push({ x: beam.x, y: beam.y });
      }
    }
    this.beams = remaining;
    if (this.boss.health <= 0) {
      this.score += SCORE.clear;
      this.status = 'clear';
      events.finished = 'clear';
    }
  }

  private resolvePlayerCollisions(events: GameplayEvents): void {
    const touchingEnemies = this.enemies.filter((enemy) => overlaps(this.player, enemy));
    const touchingProjectiles = this.enemyProjectiles.filter((projectile) => overlaps(this.player, projectile));
    if (touchingEnemies.length === 0 && touchingProjectiles.length === 0) return;
    this.enemies = this.enemies.filter((enemy) => !overlaps(this.player, enemy));
    this.enemyProjectiles = this.enemyProjectiles.filter((projectile) => !overlaps(this.player, projectile));
    if (this.player.invincibility > 0) return;
    this.player.health -= 1;
    this.player.invincibility = this.profile.player.invincibility;
    events.playerHit = touchingProjectiles.length > 0 ? 'projectile' : 'contact';
    if (this.player.health <= 0) {
      this.status = 'game-over';
      events.finished = 'game-over';
    }
  }

  private updatePhase(elapsed: number, events: GameplayEvents): void {
    if (this.phase === 'boss') return;
    this.phaseElapsed += elapsed;
    const duration = this.profile.phaseDurations[this.phase];
    if (this.phaseElapsed < duration) return;
    this.phaseElapsed -= duration;
    this.phase = PHASES[PHASES.indexOf(this.phase) + 1];
    events.phaseChanged = true;
    if (this.phase === 'boss') this.startBossBattle();
  }

  private startBossBattle(): void {
    this.enemies = [];
    this.enemyProjectiles = [];
    this.boss = {
      x: GAME_WIDTH - BOSS_SIZE.width - 40,
      y: (HUD_HEIGHT + GAME_HEIGHT - BOSS_SIZE.height) / 2,
      ...BOSS_SIZE,
      health: this.profile.boss.maxHealth,
      direction: 1,
      shotCooldown: this.profile.boss.shotInterval,
    };
  }

  private random(minimum: number, maximum: number): number {
    return minimum + Math.random() * (maximum - minimum);
  }
}
