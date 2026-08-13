import * as Phaser from 'phaser';
import { playMusic, unlockAudio } from '../services/audio';
import { addCenteredText, addMenuBackground, COLORS } from './sceneHelpers';

export class RulesScene extends Phaser.Scene {
  constructor() {
    super('rules');
  }

  create(): void {
    addMenuBackground(this);
    playMusic(this, 'title');
    addCenteredText(this, 64, 'RULES', 42, COLORS.orange);
    const rules = [
      ['MOVE', '↑ / ↓  Move the UFO'],
      ['ATTACK', 'Z  Hold to fire the beam'],
      ['SURVIVE', 'Clear seven invasion waves, then defeat the boss'],
      ['DAMAGE', 'Avoid enemies and red projectiles'],
      ['GOAL', 'Defeat the Earth Defense Boss'],
      ['RETURN', 'ENTER / ESC  Return to Title'],
    ];
    rules.forEach(([label, description], index) => {
      const y = 135 + index * 52;
      this.add.text(105, y, label, { fontFamily: 'monospace', fontSize: '19px', color: COLORS.orange }).setOrigin(0, 0.5);
      this.add.text(235, y, description, { fontFamily: 'monospace', fontSize: '17px', color: COLORS.text }).setOrigin(0, 0.5);
    });
    this.input.keyboard?.on('keydown-ENTER', this.returnToTitle, this);
    this.input.keyboard?.on('keydown-ESC', this.returnToTitle, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard?.removeAllListeners());
  }

  private returnToTitle(): void {
    unlockAudio(this);
    this.scene.start('title');
  }
}
