import * as Phaser from 'phaser';
import { ASSET_KEYS } from '../constants';

interface DestructionFeedback {
  x: number;
  y: number;
  reward: number;
}

const METEOR_DEBRIS_COLORS = [0x76513a, 0xa8683f, 0xd48a48, 0xffc667];

export class CombatEffects {
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  showMuzzleFlash(x: number, y: number): void {
    const flash = this.scene.add.graphics().setPosition(x, y).setDepth(12);
    flash.fillStyle(0x62e8ff, 0.2).fillCircle(0, 0, 9);
    flash.fillStyle(0xbef8ff, 0.95).fillCircle(0, 0, 4);
    flash.fillStyle(0xffffff, 1).fillTriangle(0, -3, 13, 0, 0, 3);
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      scaleX: 1.35,
      scaleY: 0.7,
      duration: 75,
      onComplete: () => flash.destroy(),
    });
  }

  showEnemyDestroyed(feedback: DestructionFeedback, source?: Phaser.GameObjects.Image): void {
    const isMeteor = source?.texture.key === ASSET_KEYS.meteor;
    if (isMeteor && source) {
      this.showMeteorHitFlash(source);
      this.showMeteorDebris(feedback.x, feedback.y);
    } else {
      this.showEnergyBurst(feedback.x, feedback.y);
    }
    this.showScorePopup(feedback.x, feedback.y, feedback.reward);
  }

  private showMeteorHitFlash(source: Phaser.GameObjects.Image): void {
    const flash = this.scene.add
      .image(source.x, source.y, ASSET_KEYS.meteor)
      .setOrigin(source.originX, source.originY)
      .setDisplaySize(source.displayWidth, source.displayHeight)
      .setRotation(source.rotation)
      .setTint(0xffffff)
      .setTintMode(Phaser.TintModes.FILL)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.82)
      .setDepth(14);
    const scaleX = flash.scaleX;
    const scaleY = flash.scaleY;
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      scaleX: scaleX * 1.035,
      scaleY: scaleY * 1.035,
      duration: 90,
      onComplete: () => flash.destroy(),
    });
  }

  private showMeteorDebris(x: number, y: number): void {
    const fragmentCount = 8;
    for (let index = 0; index < fragmentCount; index += 1) {
      const angle = (Math.PI * 2 * index) / fragmentCount + 0.2;
      const distance = 28 + (index % 3) * 8;
      const fragment = this.scene.add
        .rectangle(x, y, 7 + (index % 2) * 3, 4 + (index % 3), METEOR_DEBRIS_COLORS[index % METEOR_DEBRIS_COLORS.length], 0.95)
        .setRotation(angle)
        .setDepth(15);
      this.scene.tweens.add({
        targets: fragment,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance + 8,
        rotation: angle + (index % 2 === 0 ? 1.2 : -1.2),
        alpha: 0,
        scale: 0.45,
        duration: 260 + (index % 3) * 35,
        onComplete: () => fragment.destroy(),
      });
    }

    const ring = this.scene.add.circle(x, y, 16, 0x000000, 0).setStrokeStyle(2, 0xffc667, 0.7).setDepth(14);
    this.scene.tweens.add({
      targets: ring,
      alpha: 0,
      scale: 1.8,
      duration: 170,
      onComplete: () => ring.destroy(),
    });
  }

  private showEnergyBurst(x: number, y: number): void {
    const particles = Array.from({ length: 7 }, (_, index) => {
      const angle = (Math.PI * 2 * index) / 7;
      return this.scene.add
        .circle(x, y, 3 + (index % 2), index % 2 ? 0xff742f : 0xffd35c, 1)
        .setDepth(15)
        .setData('dx', Math.cos(angle) * 34)
        .setData('dy', Math.sin(angle) * 34);
    });
    for (const particle of particles) {
      this.scene.tweens.add({
        targets: particle,
        x: particle.x + particle.getData('dx'),
        y: particle.y + particle.getData('dy'),
        alpha: 0,
        scale: 0.2,
        duration: 300,
        onComplete: () => particle.destroy(),
      });
    }
  }

  private showScorePopup(x: number, y: number, reward: number): void {
    const score = this.scene.add
      .text(x, y - 20, `+${reward}`, { fontFamily: 'monospace', fontSize: '17px', color: '#ffe060' })
      .setOrigin(0.5)
      .setDepth(16);
    this.scene.tweens.add({
      targets: score,
      y: score.y - 32,
      alpha: 0,
      duration: 650,
      onComplete: () => score.destroy(),
    });
  }
}
