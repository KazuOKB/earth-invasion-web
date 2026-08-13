import type { SpawnRequest } from '../data/waves';

const ALTERNATING_POSITIONS = [0.2, 0.8];
const LANE_POSITIONS = [0.15, 0.5, 0.85];

export function resolveSpawnY(
  request: SpawnRequest,
  minimumY: number,
  maximumY: number,
  randomSource: () => number,
): number {
  if (request.pattern === 'random') return interpolate(minimumY, maximumY, randomSource());

  const positions = request.pattern === 'alternating' ? ALTERNATING_POSITIONS : LANE_POSITIONS;
  return interpolate(minimumY, maximumY, positions[request.patternIndex % positions.length]);
}

function interpolate(minimum: number, maximum: number, ratio: number): number {
  return minimum + ratio * (maximum - minimum);
}
