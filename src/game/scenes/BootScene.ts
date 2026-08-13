import * as Phaser from 'phaser';
import { ASSET_KEYS, AUDIO_KEYS } from '../constants';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      console.error(`[assets] Failed to load ${file.type}: ${file.key}`);
    });
    this.load.image(ASSET_KEYS.background, 'assets/images/background.png');
    this.load.image(ASSET_KEYS.player, 'assets/images/player.png');
    this.load.image(ASSET_KEYS.meteor, 'assets/images/meteor.png');
    this.load.image(ASSET_KEYS.chaser, 'assets/images/chaser.png');
    this.load.image(ASSET_KEYS.shooter, 'assets/images/shooter.png');
    this.load.image(ASSET_KEYS.boss, 'assets/images/boss.png');
    this.load.audio(AUDIO_KEYS.titleMusic, ['assets/audio/music/bright_title.ogg']);
    this.load.audio(AUDIO_KEYS.invasionMusic, ['assets/audio/music/cheerful_invasion.ogg']);
    this.load.audio(AUDIO_KEYS.bossMusic, ['assets/audio/music/defense_boss.ogg']);
  }

  create(): void {
    this.scene.start('title');
  }
}
