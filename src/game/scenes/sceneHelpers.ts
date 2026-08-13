import * as Phaser from 'phaser';
import { ASSET_KEYS, GAME_HEIGHT, GAME_WIDTH } from '../constants';
import type { RankingEntry } from '../services/ranking';

export const COLORS = {
  text: '#e6ebff',
  muted: '#9fb4d0',
  orange: '#ff642d',
  green: '#64ffa0',
  red: '#ff4646',
} as const;

export function addMenuBackground(scene: Phaser.Scene): void {
  scene.add.image(0, 0, ASSET_KEYS.background).setOrigin(0).setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
  scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x00000a, 0.7).setOrigin(0);
}

export function addCenteredText(
  scene: Phaser.Scene,
  y: number,
  text: string,
  size = 20,
  color: string = COLORS.text,
): Phaser.GameObjects.Text {
  return scene.add.text(GAME_WIDTH / 2, y, text, {
    fontFamily: 'monospace',
    fontSize: `${size}px`,
    color,
    align: 'center',
  }).setOrigin(0.5);
}

export function rankingText(ranking: RankingEntry[]): string {
  const rows = Array.from({ length: 5 }, (_, index) => {
    const entry = ranking[index];
    return `${index + 1}. ${entry ? `${entry.name.padEnd(12)} ${entry.score}` : '---'}`;
  });
  return ['TOP 5', ...rows].join('\n');
}
