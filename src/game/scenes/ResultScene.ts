import * as Phaser from 'phaser';
import type { Difficulty } from '../data/profiles';
import { playMusic, unlockAudio } from '../services/audio';
import { loadRanking, saveScore } from '../services/ranking';
import { addCenteredText, addMenuBackground, COLORS, rankingText } from './sceneHelpers';

interface ResultData {
  outcome: 'clear' | 'game-over';
  score: number;
  difficulty: Difficulty;
}

export class ResultScene extends Phaser.Scene {
  private result!: ResultData;
  private playerName = '';
  private saved = false;
  private nameText?: Phaser.GameObjects.Text;
  private rankingDisplay?: Phaser.GameObjects.Text;
  private instructions?: Phaser.GameObjects.Text;

  constructor() {
    super('result');
  }

  init(data: ResultData): void {
    this.result = data;
    this.playerName = '';
    this.saved = false;
  }

  create(): void {
    addMenuBackground(this);
    playMusic(this, 'title');
    const clear = this.result.outcome === 'clear';
    addCenteredText(this, 62, clear ? 'MISSION COMPLETE' : 'MISSION FAILED', 39, clear ? COLORS.green : COLORS.red);
    addCenteredText(this, 112, clear ? "Earth's defenses have fallen" : 'The invasion fleet was destroyed', 17, COLORS.muted);
    addCenteredText(this, 158, `SCORE: ${this.result.score}`, 31);
    this.nameText = addCenteredText(this, 204, 'NAME: PLAYER_', 20, COLORS.orange);
    this.rankingDisplay = this.add.text(375, 238, rankingText(loadRanking()), {
      fontFamily: 'monospace', fontSize: '17px', lineSpacing: 6, color: COLORS.text, align: 'left',
    }).setOrigin(0.5, 0);
    this.instructions = addCenteredText(this, 460, 'TYPE NAME / ENTER TO SAVE', 16, COLORS.orange);

    this.input.keyboard?.on('keydown', this.handleKey, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard?.removeAllListeners());
  }

  private handleKey(event: KeyboardEvent): void {
    unlockAudio(this);
    if (this.saved) {
      if (event.key.toLowerCase() === 'r') this.scene.start('game', { difficulty: this.result.difficulty });
      else if (event.key === 'Enter' || event.key === 'Escape') this.scene.start('title');
      return;
    }
    if (event.key === 'Enter') {
      const ranking = saveScore(this.playerName, this.result.score);
      this.saved = true;
      const savedName = this.playerName || 'PLAYER';
      this.nameText?.setText(`SAVED: ${savedName}`).setColor(COLORS.green);
      this.rankingDisplay?.setText(rankingText(ranking));
      this.instructions?.setText('R RETRY    ENTER / ESC TITLE').setColor(COLORS.text);
      return;
    }
    if (event.key === 'Backspace') {
      this.playerName = this.playerName.slice(0, -1);
      this.refreshName();
      return;
    }
    if (/^[a-zA-Z0-9 _-]$/.test(event.key) && this.playerName.length < 12) {
      this.playerName += event.key.toUpperCase();
      this.refreshName();
    }
  }

  private refreshName(): void {
    this.nameText?.setText(`NAME: ${this.playerName || 'PLAYER'}_`);
  }
}
