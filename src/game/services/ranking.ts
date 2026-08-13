export interface RankingEntry {
  name: string;
  score: number;
}

const STORAGE_KEY = 'earth-invasion-v1-ranking';

export function loadRanking(): RankingEntry[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(value)) return [];
    return value
      .filter((entry): entry is RankingEntry =>
        typeof entry === 'object' && entry !== null && typeof entry.name === 'string' && typeof entry.score === 'number',
      )
      .slice(0, 5);
  } catch {
    return [];
  }
}

export function saveScore(name: string, score: number): RankingEntry[] {
  const ranking = loadRanking();
  if (score > 0) {
    const safeName = name.trim().slice(0, 12) || 'PLAYER';
    ranking.push({ name: safeName, score });
    ranking.sort((a, b) => b.score - a.score);
    ranking.splice(5);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ranking));
    } catch {
      // Private browsing and storage policies may make persistence unavailable.
    }
  }
  return ranking;
}
