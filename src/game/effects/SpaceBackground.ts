import * as Phaser from 'phaser';
import { ASSET_KEYS, GAME_HEIGHT, GAME_WIDTH, HUD_HEIGHT } from '../constants';

const FAR_TEXTURE_KEY = 'space-background-far-seamless';
const MIDDLE_TEXTURE_KEY = 'space-background-middle-stars';
const NEAR_TEXTURE_KEY = 'space-background-near-stars';

const WORLD_HEIGHT = GAME_HEIGHT - HUD_HEIGHT;

interface BackgroundLayer {
  sprite: Phaser.GameObjects.TileSprite;
  speed: number;
}

export class SpaceBackground {
  private readonly layers: BackgroundLayer[];

  constructor(scene: Phaser.Scene) {
    createFarTexture(scene);
    createStarTexture(scene, MIDDLE_TEXTURE_KEY, 512, WORLD_HEIGHT, 48, 0x91b8e8, false);
    createStarTexture(scene, NEAR_TEXTURE_KEY, 768, WORLD_HEIGHT, 18, 0xd7efff, true);

    const far = scene.add
      .tileSprite(0, HUD_HEIGHT, GAME_WIDTH, WORLD_HEIGHT, FAR_TEXTURE_KEY)
      .setOrigin(0)
      .setAlpha(0.76)
      .setTint(0xc8d8f0)
      .setDepth(-30);
    far.tilePositionY = HUD_HEIGHT;

    const middle = scene.add
      .tileSprite(0, HUD_HEIGHT, GAME_WIDTH, WORLD_HEIGHT, MIDDLE_TEXTURE_KEY)
      .setOrigin(0)
      .setAlpha(0.52)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(-20);

    const near = scene.add
      .tileSprite(0, HUD_HEIGHT, GAME_WIDTH, WORLD_HEIGHT, NEAR_TEXTURE_KEY)
      .setOrigin(0)
      .setAlpha(0.42)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(-10);

    this.layers = [
      { sprite: far, speed: 5 },
      { sprite: middle, speed: 18 },
      { sprite: near, speed: 42 },
    ];
  }

  update(elapsedSeconds: number): void {
    for (const layer of this.layers) layer.sprite.tilePositionX += layer.speed * elapsedSeconds;
  }
}

function createFarTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(FAR_TEXTURE_KEY)) return;

  const source = scene.textures.get(ASSET_KEYS.background).getSourceImage() as CanvasImageSource;
  const sourceWidth = (source as HTMLImageElement | HTMLCanvasElement).width;
  const sourceHeight = (source as HTMLImageElement | HTMLCanvasElement).height;
  const texture = scene.textures.createCanvas(FAR_TEXTURE_KEY, sourceWidth * 2, sourceHeight);
  if (!texture) return;

  const context = texture.getContext();
  context.drawImage(source, 0, 0);
  context.save();
  context.translate(sourceWidth * 2, 0);
  context.scale(-1, 1);
  context.drawImage(source, 0, 0);
  context.restore();
  texture.refresh();
}

function createStarTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  count: number,
  color: number,
  streaks: boolean,
): void {
  if (scene.textures.exists(key)) return;

  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;

  const context = texture.getContext();
  const random = createRandom(key.length * 7919);
  const red = (color >> 16) & 0xff;
  const green = (color >> 8) & 0xff;
  const blue = color & 0xff;

  for (let index = 0; index < count; index += 1) {
    const x = random() * width;
    const y = 8 + random() * (height - 16);
    const radius = streaks ? 0.7 + random() * 0.65 : 0.45 + random() * 0.8;
    const length = streaks ? 2 + random() * 4 : 0;
    const alpha = streaks ? 0.3 + random() * 0.35 : 0.28 + random() * 0.42;
    context.fillStyle = `rgba(${red}, ${green}, ${blue}, ${alpha})`;
    drawWrappedStar(context, x, y, radius, length, width);
  }
  texture.refresh();
}

function drawWrappedStar(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  length: number,
  textureWidth: number,
): void {
  for (const offset of [-textureWidth, 0, textureWidth]) {
    const drawX = x + offset;
    if (drawX + length + radius < 0 || drawX - radius > textureWidth) continue;
    context.beginPath();
    context.roundRect(drawX - radius, y - radius, radius * 2 + length, radius * 2, radius);
    context.fill();
  }
}

function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}
