import * as Phaser from 'phaser';
import type { Difficulty } from '../data/profiles';
import { nextDifficulty, PROFILES } from '../data/profiles';
import {
  adjustVolume,
  getAudioSettings,
  playMusic,
  playSoundEffect,
  selectVolumeTarget,
  unlockAudio,
} from '../services/audio';
import { loadRanking } from '../services/ranking';
import { addCenteredText, addMenuBackground, COLORS, rankingText } from './sceneHelpers';

export class TitleScene extends Phaser.Scene {
  private difficulty: Difficulty = 'normal';
  private difficultyText?: Phaser.GameObjects.Text;
  private musicVolumeText?: Phaser.GameObjects.Text;
  private effectsVolumeText?: Phaser.GameObjects.Text;

  constructor() {
    super('title');
  }

  create(): void {
    addMenuBackground(this);
    addCenteredText(this, 52, 'EARTH INVASION', 44, COLORS.orange);
    addCenteredText(this, 94, 'Invade Earth and defeat its defenses', 16, COLORS.muted);

    const divider = this.add.graphics();
    divider.lineStyle(1, 0x506491, 0.8).lineBetween(375, 128, 375, 302);
    this.add.text(70, 128, 'MENU', {
      fontFamily: 'monospace', fontSize: '18px', color: COLORS.orange, fixedWidth: 270, align: 'center',
    });
    this.add.text(70, 170, 'ENTER  START GAME', {
      fontFamily: 'monospace', fontSize: '19px', color: COLORS.text, fixedWidth: 270, align: 'center',
    });
    this.difficultyText = this.add.text(70, 218, '', {
      fontFamily: 'monospace', fontSize: '18px', color: COLORS.orange, fixedWidth: 270, align: 'center',
    });
    this.add.text(70, 266, 'R  RULES', {
      fontFamily: 'monospace', fontSize: '18px', color: COLORS.text, fixedWidth: 270, align: 'center',
    });

    this.add.text(415, 128, rankingText(loadRanking()), {
      fontFamily: 'monospace',
      fontSize: '16px',
      lineSpacing: 7,
      color: COLORS.text,
      fixedWidth: 285,
      align: 'center',
    });

    addCenteredText(this, 329, 'AUDIO', 18, COLORS.orange);
    this.musicVolumeText = addCenteredText(this, 361, '', 17);
    this.effectsVolumeText = addCenteredText(this, 390, '', 17);
    addCenteredText(this, 425, '↑ / ↓ SELECT    ← / → VOLUME', 15, COLORS.muted);
    addCenteredText(this, 466, 'GAME: ↑ / ↓ MOVE    Z FIRE    ESC TITLE', 14, COLORS.muted);

    this.refreshDifficulty();
    this.refreshAudioControls();
    playMusic(this, 'title');
    this.input.keyboard?.on('keydown', this.handleFirstInteraction, this);
    this.input.keyboard?.on('keydown-ENTER', this.startGame, this);
    this.input.keyboard?.on('keydown-D', this.changeDifficulty, this);
    this.input.keyboard?.on('keydown-R', this.showRules, this);
    this.input.keyboard?.on('keydown-UP', this.selectMusicVolume, this);
    this.input.keyboard?.on('keydown-DOWN', this.selectEffectsVolume, this);
    this.input.keyboard?.on('keydown-LEFT', this.decreaseVolume, this);
    this.input.keyboard?.on('keydown-RIGHT', this.increaseVolume, this);
    this.input.once('pointerdown', this.handleFirstInteraction, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard?.removeAllListeners());
  }

  private startGame(): void {
    unlockAudio(this);
    this.scene.start('game', { difficulty: this.difficulty });
  }

  private changeDifficulty(): void {
    this.difficulty = nextDifficulty(this.difficulty);
    this.refreshDifficulty();
  }

  private showRules(): void {
    this.scene.start('rules');
  }

  private refreshDifficulty(): void {
    this.difficultyText?.setText(`D  DIFFICULTY: ${PROFILES[this.difficulty].label}`);
  }

  private handleFirstInteraction(): void {
    unlockAudio(this);
    playMusic(this, 'title');
  }

  private selectMusicVolume(): void {
    selectVolumeTarget(this, 'music');
    this.refreshAudioControls();
  }

  private selectEffectsVolume(): void {
    selectVolumeTarget(this, 'effects');
    this.refreshAudioControls();
  }

  private decreaseVolume(): void {
    this.changeVolume(-1);
  }

  private increaseVolume(): void {
    this.changeVolume(1);
  }

  private changeVolume(direction: -1 | 1): void {
    unlockAudio(this);
    const selected = getAudioSettings(this).selected;
    adjustVolume(this, direction);
    playMusic(this, 'title');
    if (selected === 'effects') playSoundEffect(this, 'beam');
    this.refreshAudioControls();
  }

  private refreshAudioControls(): void {
    const settings = getAudioSettings(this);
    const musicSelected = settings.selected === 'music';
    this.musicVolumeText
      ?.setText(`${musicSelected ? '>' : ' '} BGM: ${Math.round(settings.musicVolume * 100)}%`)
      .setColor(musicSelected ? COLORS.orange : COLORS.text);
    this.effectsVolumeText
      ?.setText(`${musicSelected ? ' ' : '>'} EFFECTS: ${Math.round(settings.effectsVolume * 100)}%`)
      .setColor(musicSelected ? COLORS.text : COLORS.orange);
  }
}
