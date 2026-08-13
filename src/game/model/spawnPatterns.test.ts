import { describe, expect, it } from 'vitest';
import type { SpawnPattern, SpawnRequest } from '../data/waves';
import { resolveSpawnY } from './spawnPatterns';

describe('resolveSpawnY', () => {
  it('preserves random placement through the injected random source', () => {
    expect(resolveSpawnY(request('random', 0), 100, 400, () => 0.25)).toBe(175);
  });

  it('alternates between upper and lower positions', () => {
    expect([0, 1, 2, 3].map((index) => resolveSpawnY(request('alternating', index), 100, 400, () => 0.5)))
      .toEqual([160, 340, 160, 340]);
  });

  it('cycles through three fixed lanes', () => {
    expect([0, 1, 2, 3].map((index) => resolveSpawnY(request('lanes', index), 100, 400, () => 0.5)))
      .toEqual([145, 250, 355, 145]);
  });
});

function request(pattern: SpawnPattern, patternIndex: number): SpawnRequest {
  return { type: 'meteor', pattern, patternIndex };
}
