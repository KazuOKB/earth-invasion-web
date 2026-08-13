import type { GamePhase, GameProfile } from '../data/profiles';

export type SpawnKind = Exclude<GamePhase, 'boss'>;

const PHASES: GamePhase[] = ['meteor', 'chaser', 'shooter', 'boss'];

export class StageController {
  phase: GamePhase = 'meteor';
  phaseElapsed = 0;

  private readonly profile: GameProfile;
  private meteorSpawnCooldown: number;
  private chaserSpawnCooldown: number;
  private shooterSpawnCooldown: number;

  constructor(profile: GameProfile) {
    this.profile = profile;
    this.meteorSpawnCooldown = profile.meteor.interval;
    this.chaserSpawnCooldown = profile.chaser.interval;
    this.shooterSpawnCooldown = profile.shooter.interval;
  }

  get remainingSeconds(): number | null {
    if (this.phase === 'boss') return null;
    return Math.max(this.profile.phaseDurations[this.phase] - this.phaseElapsed, 0);
  }

  updateSpawning(elapsed: number): SpawnKind[] {
    const spawnKinds: SpawnKind[] = [];

    if (this.phase === 'meteor' || this.phase === 'chaser') {
      this.meteorSpawnCooldown -= elapsed;
      while (this.meteorSpawnCooldown <= 0) {
        spawnKinds.push('meteor');
        this.meteorSpawnCooldown += this.profile.meteor.interval;
      }
    }

    if (this.phase === 'chaser') {
      this.chaserSpawnCooldown -= elapsed;
      while (this.chaserSpawnCooldown <= 0) {
        spawnKinds.push('chaser');
        this.chaserSpawnCooldown += this.profile.chaser.interval;
      }
    }

    if (this.phase === 'shooter') {
      this.shooterSpawnCooldown -= elapsed;
      while (this.shooterSpawnCooldown <= 0) {
        spawnKinds.push('shooter');
        this.shooterSpawnCooldown += this.profile.shooter.interval;
      }
    }

    return spawnKinds;
  }

  advance(elapsed: number): boolean {
    if (this.phase === 'boss') return false;

    this.phaseElapsed += elapsed;
    const duration = this.profile.phaseDurations[this.phase];
    if (this.phaseElapsed < duration) return false;

    this.phaseElapsed -= duration;
    this.phase = PHASES[PHASES.indexOf(this.phase) + 1];
    return true;
  }
}
