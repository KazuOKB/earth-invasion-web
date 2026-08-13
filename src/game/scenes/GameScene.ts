import * as Phaser from 'phaser';
import { ASSET_KEYS, GAME_HEIGHT, GAME_WIDTH, HUD_HEIGHT } from '../constants';
import type { Difficulty } from '../data/profiles';
import { GameSession } from '../model/GameSession';
import type { GameplayEvents, MovingBody } from '../model/types';
import { playMusic, playSoundEffect, unlockAudio } from '../services/audio';
import { COLORS } from './sceneHelpers';

interface GameSceneData {
  difficulty: Difficulty;
}

const PHASE_LABELS = { meteor: 'METEOR', chaser: 'CHASER', shooter: 'SHOOTER', boss: 'BOSS' } as const;

export class GameScene extends Phaser.Scene {
  private session!: GameSession;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private fireKey?: Phaser.Input.Keyboard.Key;
  private playerImage?: Phaser.GameObjects.Image;
  private enemyImages = new Map<number, Phaser.GameObjects.Image>();
  private bossImage?: Phaser.GameObjects.Image;
  private projectileGraphics?: Phaser.GameObjects.Graphics;
  private hudGraphics?: Phaser.GameObjects.Graphics;
  private hudText?: Phaser.GameObjects.Text;
  private phaseBanner?: Phaser.GameObjects.Text;
  private damageFlash?: Phaser.GameObjects.Rectangle;
  private backgroundLayers: Phaser.GameObjects.TileSprite[] = [];

  constructor() {
    super('game');
  }

  init(data: GameSceneData): void {
    this.session = new GameSession(data.difficulty ?? 'normal');
    this.enemyImages.clear();
    this.backgroundLayers = [];
  }

  create(): void {
    unlockAudio(this);
    playMusic(this, 'invasion');
    const background = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, ASSET_KEYS.background).setOrigin(0);
    const middle = this.add.tileSprite(0, HUD_HEIGHT, GAME_WIDTH, GAME_HEIGHT - HUD_HEIGHT, ASSET_KEYS.background)
      .setOrigin(0).setAlpha(0.18).setBlendMode(Phaser.BlendModes.ADD);
    const foreground = this.add.tileSprite(0, HUD_HEIGHT, GAME_WIDTH, GAME_HEIGHT - HUD_HEIGHT, ASSET_KEYS.background)
      .setOrigin(0).setAlpha(0.08).setScale(1.35).setBlendMode(Phaser.BlendModes.ADD);
    this.backgroundLayers = [background, middle, foreground];

    this.playerImage = this.add.image(0, 0, ASSET_KEYS.player).setOrigin(0);
    this.projectileGraphics = this.add.graphics();
    this.damageFlash = this.add.rectangle(0, HUD_HEIGHT, GAME_WIDTH, GAME_HEIGHT - HUD_HEIGHT, 0xff2020, 0).setOrigin(0).setDepth(20);
    this.hudGraphics = this.add.graphics().setDepth(30);
    this.hudText = this.add.text(18, 14, '', { fontFamily: 'monospace', fontSize: '16px', color: COLORS.text, lineSpacing: 13 }).setDepth(31);
    this.phaseBanner = this.add.text(GAME_WIDTH / 2, 135, 'METEOR PHASE', {
      fontFamily: 'monospace', fontSize: '30px', color: COLORS.orange,
    }).setOrigin(0.5).setDepth(40);
    this.tweens.add({ targets: this.phaseBanner, alpha: 0, y: 120, duration: 1100, delay: 500 });

    this.cursors = this.input.keyboard?.createCursorKeys();
    this.fireKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    this.input.keyboard?.on('keydown-ESC', this.returnToTitle, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard?.removeAllListeners());
    this.renderSession();
  }

  update(_time: number, deltaMilliseconds: number): void {
    const elapsed = Math.min(deltaMilliseconds / 1000, 0.05);
    this.backgroundLayers[0].tilePositionX += 8 * elapsed;
    this.backgroundLayers[1].tilePositionX += 22 * elapsed;
    this.backgroundLayers[2].tilePositionX += 40 * elapsed;

    const verticalDirection = this.cursors?.up.isDown ? -1 : this.cursors?.down.isDown ? 1 : 0;
    const events = this.session.update({ verticalDirection, fire: this.fireKey?.isDown ?? false }, elapsed);
    this.handleEvents(events);
    this.renderSession();
  }

  private handleEvents(events: GameplayEvents): void {
    if (events.beamFired && this.playerImage) {
      this.flashMuzzle();
      playSoundEffect(this, 'beam');
    }
    for (const destroyed of events.destroyed) this.showExplosion(destroyed.x, destroyed.y, destroyed.reward);
    if (events.destroyed.length > 0) playSoundEffect(this, 'enemy-destroyed');
    for (const hit of events.bossHits) this.showBossHit(hit.x, hit.y);
    if (events.bossHits.length > 0) playSoundEffect(this, 'boss-hit');
    if (events.playerHit) this.showPlayerDamage();
    if (events.playerHit === 'projectile') playSoundEffect(this, 'enemy-attack-hit');
    else if (events.playerHit === 'contact') playSoundEffect(this, 'player-hit');
    if (events.phaseChanged) {
      this.showPhaseBanner();
      if (this.session.phase === 'boss') playMusic(this, 'boss');
    }
    if (events.finished) {
      this.scene.start('result', {
        outcome: events.finished,
        score: this.session.score,
        difficulty: this.session.difficulty,
      });
    }
  }

  private renderSession(): void {
    this.playerImage?.setPosition(this.session.player.x, this.session.player.y);
    const blinkVisible = this.session.player.invincibility <= 0 || Math.floor(this.session.player.invincibility / 0.1) % 2 === 0;
    this.playerImage?.setVisible(blinkVisible);
    this.syncEnemies();
    this.syncBoss();
    this.drawProjectiles();
    this.drawHud();
  }

  private syncEnemies(): void {
    const activeIds = new Set<number>();
    for (const enemy of this.session.enemies) {
      activeIds.add(enemy.id);
      let image = this.enemyImages.get(enemy.id);
      if (!image) {
        image = this.add.image(enemy.x, enemy.y, ASSET_KEYS[enemy.kind]).setOrigin(0.5).setDepth(5);
        if (enemy.kind === 'shooter') image.setDisplaySize(enemy.width, enemy.height).setTint(0xb44bff);
        this.enemyImages.set(enemy.id, image);
      }
      image.setPosition(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
      if (enemy.kind === 'meteor') image.setRotation(image.rotation - 0.018);
    }
    for (const [id, image] of this.enemyImages) {
      if (!activeIds.has(id)) {
        image.destroy();
        this.enemyImages.delete(id);
      }
    }
  }

  private syncBoss(): void {
    const boss = this.session.boss;
    if (!boss) {
      this.bossImage?.destroy();
      this.bossImage = undefined;
      return;
    }
    if (!this.bossImage) this.bossImage = this.add.image(boss.x, boss.y, ASSET_KEYS.boss).setOrigin(0).setDepth(5);
    this.bossImage.setPosition(boss.x, boss.y);
  }

  private drawProjectiles(): void {
    this.projectileGraphics?.clear();
    this.drawBodies(this.session.beams, 0x64ebff, 0xbef8ff);
    this.drawBodies(this.session.enemyProjectiles, 0xff5050, 0xffc0a0);
  }

  private drawBodies(bodies: MovingBody[], color: number, highlight: number): void {
    for (const body of bodies) {
      this.projectileGraphics?.fillStyle(color, 0.24).fillRoundedRect(body.x - 8, body.y - 4, body.width + 16, body.height + 8, 5);
      this.projectileGraphics?.fillStyle(color, 1).fillRoundedRect(body.x, body.y, body.width, body.height, 3);
      this.projectileGraphics?.fillStyle(highlight, 1).fillRect(body.x + 4, body.y + 1, Math.max(body.width - 8, 2), 2);
    }
  }

  private drawHud(): void {
    const graphics = this.hudGraphics;
    if (!graphics) return;
    graphics.clear().fillStyle(0x060a1c, 0.96).fillRect(0, 0, GAME_WIDTH, HUD_HEIGHT);
    graphics.lineStyle(2, 0x506491).lineBetween(0, HUD_HEIGHT - 1, GAME_WIDTH, HUD_HEIGHT - 1);
    const time = this.session.remainingSeconds === null ? 'NO LIMIT' : `${this.session.remainingSeconds.toFixed(1)}s`;
    this.hudText?.setText(`PROFILE ${this.session.profile.label}    PHASE ${PHASE_LABELS[this.session.phase]}    TIME ${time}\nLIFE ${'♥'.repeat(this.session.player.health)}${'♡'.repeat(this.session.profile.player.maxHealth - this.session.player.health)}                                 SCORE ${this.session.score}`);
    if (this.session.boss) {
      const ratio = this.session.boss.health / this.session.profile.boss.maxHealth;
      graphics.fillStyle(0x2d3246).fillRect(510, 68, 220, 12);
      graphics.fillStyle(0xff4646).fillRect(510, 68, 220 * ratio, 12);
    }
  }

  private flashMuzzle(): void {
    const flash = this.add.circle(this.session.player.x + this.session.player.width + 5, this.session.player.y + this.session.player.height / 2, 10, 0x80f7ff, 0.9).setDepth(12);
    this.tweens.add({ targets: flash, alpha: 0, scale: 2, duration: 90, onComplete: () => flash.destroy() });
  }

  private showExplosion(x: number, y: number, reward: number): void {
    const particles = Array.from({ length: 9 }, (_, index) => {
      const angle = (Math.PI * 2 * index) / 9;
      return this.add.circle(x, y, 3 + (index % 3), index % 2 ? 0xff742f : 0xffd35c, 1).setDepth(15).setData('dx', Math.cos(angle) * 38).setData('dy', Math.sin(angle) * 38);
    });
    for (const particle of particles) {
      this.tweens.add({ targets: particle, x: particle.x + particle.getData('dx'), y: particle.y + particle.getData('dy'), alpha: 0, scale: 0.2, duration: 340, onComplete: () => particle.destroy() });
    }
    const score = this.add.text(x, y - 20, `+${reward}`, { fontFamily: 'monospace', fontSize: '17px', color: '#ffe060' }).setOrigin(0.5).setDepth(16);
    this.tweens.add({ targets: score, y: score.y - 32, alpha: 0, duration: 650, onComplete: () => score.destroy() });
  }

  private showBossHit(x: number, y: number): void {
    const hit = this.add.circle(x, y, 16, 0xffffff, 0.9).setDepth(16);
    this.tweens.add({ targets: hit, alpha: 0, scale: 2, duration: 130, onComplete: () => hit.destroy() });
    this.cameras.main.shake(60, 0.0015);
  }

  private showPlayerDamage(): void {
    this.damageFlash?.setAlpha(0.42);
    if (this.damageFlash) this.tweens.add({ targets: this.damageFlash, alpha: 0, duration: 240 });
    this.cameras.main.shake(180, 0.009);
  }

  private showPhaseBanner(): void {
    this.phaseBanner?.setText(`${PHASE_LABELS[this.session.phase]} PHASE`).setPosition(GAME_WIDTH / 2, 135).setAlpha(1);
    if (this.phaseBanner) this.tweens.add({ targets: this.phaseBanner, alpha: 0, y: 120, duration: 1100, delay: 500 });
  }

  private returnToTitle(): void {
    this.scene.start('title');
  }
}
