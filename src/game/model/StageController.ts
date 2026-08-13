import type { GameProfile } from '../data/profiles';
import { STAGE_1_WAVES } from '../data/waves';
import type { SpawnRequest, WaveDefinition } from '../data/waves';

interface ScheduledSpawn extends SpawnRequest {
  at: number;
  order: number;
}

interface ScheduledWave {
  label: string;
  spawns: ScheduledSpawn[];
  duration: number;
}

export interface StageUpdate {
  spawnRequests: SpawnRequest[];
  waveChanged: boolean;
  bossStarted: boolean;
}

export class StageController {
  waveElapsed = 0;

  private readonly waves: ScheduledWave[];
  private waveIndex = 0;
  private nextSpawnIndex = 0;

  constructor(profile: GameProfile, definitions: WaveDefinition[] = STAGE_1_WAVES) {
    this.waves = definitions.map((definition) => scheduleWave(definition, profile));
  }

  get waveNumber(): number | null {
    return this.currentWave ? this.waveIndex + 1 : null;
  }

  get waveCount(): number {
    return this.waves.length;
  }

  get waveLabel(): string {
    return this.currentWave?.label ?? 'BOSS';
  }

  get remainingSeconds(): number | null {
    const wave = this.currentWave;
    return wave ? Math.max(wave.duration - this.waveElapsed, 0) : null;
  }

  update(elapsed: number): StageUpdate {
    const spawnRequests: SpawnRequest[] = [];
    let waveChanged = false;
    let remainingElapsed = Math.max(elapsed, 0);

    while (remainingElapsed > 0 && this.currentWave) {
      const wave = this.currentWave;
      const step = Math.min(remainingElapsed, wave.duration - this.waveElapsed);
      const targetElapsed = this.waveElapsed + step;

      while (
        this.nextSpawnIndex < wave.spawns.length
        && wave.spawns[this.nextSpawnIndex].at <= targetElapsed + Number.EPSILON
      ) {
        const { type, pattern, patternIndex } = wave.spawns[this.nextSpawnIndex];
        spawnRequests.push({ type, pattern, patternIndex });
        this.nextSpawnIndex += 1;
      }

      this.waveElapsed = targetElapsed;
      remainingElapsed -= step;
      if (this.waveElapsed + Number.EPSILON < wave.duration) break;

      this.waveIndex += 1;
      this.waveElapsed = 0;
      this.nextSpawnIndex = 0;
      waveChanged = true;
    }

    return { spawnRequests, waveChanged, bossStarted: waveChanged && !this.currentWave };
  }

  private get currentWave(): ScheduledWave | undefined {
    return this.waves[this.waveIndex];
  }
}

function scheduleWave(definition: WaveDefinition, profile: GameProfile): ScheduledWave {
  const spawns = definition.enemies.flatMap((group, groupIndex) => {
    const count = Math.max(1, Math.ceil(group.count * profile.wave.countScale));
    const interval = group.interval * profile.wave.intervalScale;
    return Array.from({ length: count }, (_, spawnIndex) => ({
      at: interval * (spawnIndex + 1),
      type: group.type,
      pattern: group.pattern ?? 'random',
      patternIndex: spawnIndex,
      order: groupIndex,
    }));
  });
  spawns.sort((left, right) => left.at - right.at || left.order - right.order);

  const lastSpawnAt = spawns.at(-1)?.at ?? 0;
  return {
    label: definition.label,
    spawns,
    duration: lastSpawnAt + definition.delayAfter * profile.wave.delayScale,
  };
}
