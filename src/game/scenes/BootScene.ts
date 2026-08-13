import * as Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../constants';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 24, 'EARTH INVASION', {
        fontFamily: 'monospace',
        fontSize: '42px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 36, 'Phaser 4 / TypeScript v1 bootstrap', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#9fb4d0',
      })
      .setOrigin(0.5);
  }
}
