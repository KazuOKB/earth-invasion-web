import * as Phaser from 'phaser';
import { AUDIO_KEYS } from '../constants';

export type MusicTrack = 'title' | 'invasion' | 'boss';
export type SoundEffect = 'beam' | 'enemy-destroyed' | 'boss-hit' | 'player-hit' | 'enemy-attack-hit';
export type VolumeTarget = 'music' | 'effects';

export interface AudioSettings {
  musicVolume: number;
  effectsVolume: number;
  selected: VolumeTarget;
}

const SETTINGS_KEY = 'audio-settings';
const VOLUME_STEP = 0.05;
const MUSIC_KEYS: Record<MusicTrack, string> = {
  title: AUDIO_KEYS.titleMusic,
  invasion: AUDIO_KEYS.invasionMusic,
  boss: AUDIO_KEYS.bossMusic,
};
const EFFECT_TONES: Record<SoundEffect, { frequency: number; duration: number; amplitude: number }> = {
  beam: { frequency: 760, duration: 0.07, amplitude: 0.16 },
  'enemy-destroyed': { frequency: 180, duration: 0.12, amplitude: 0.25 },
  'boss-hit': { frequency: 300, duration: 0.08, amplitude: 0.2 },
  'player-hit': { frequency: 95, duration: 0.18, amplitude: 0.3 },
  'enemy-attack-hit': { frequency: 520, duration: 0.16, amplitude: 0.32 },
};

export function getAudioSettings(scene: Phaser.Scene): AudioSettings {
  const existing = scene.registry.get(SETTINGS_KEY) as AudioSettings | undefined;
  if (existing) return existing;

  const settings: AudioSettings = { musicVolume: 0, effectsVolume: 0, selected: 'music' };
  scene.registry.set(SETTINGS_KEY, settings);
  return settings;
}

export function unlockAudio(scene: Phaser.Scene): void {
  scene.sound.setMute(false);
  scene.sound.setVolume(1);

  if (scene.sound instanceof Phaser.Sound.WebAudioSoundManager) {
    if (scene.sound.context.state !== 'running') {
      void scene.sound.context.resume().catch((error: unknown) => {
        console.warn('[audio] AudioContext could not be resumed.', error);
      });
    }
    return;
  }

  if (scene.sound instanceof Phaser.Sound.HTML5AudioSoundManager && scene.sound.locked) {
    scene.sound.unlock();
  }
}

export function playMusic(scene: Phaser.Scene, track: MusicTrack): void {
  const settings = getAudioSettings(scene);
  const targetKey = MUSIC_KEYS[track];

  for (const key of Object.values(MUSIC_KEYS)) {
    if (key !== targetKey) scene.sound.stopByKey(key);
  }

  setKeyVolume(scene, targetKey, settings.musicVolume);
  if (settings.musicVolume > 0 && !scene.sound.isPlaying(targetKey)) {
    const started = scene.sound.play(targetKey, { loop: true, volume: settings.musicVolume });
    if (!started && !scene.sound.locked) console.warn(`[audio] Failed to start music: ${targetKey}`);
  }
}

export function adjustVolume(scene: Phaser.Scene, direction: -1 | 1): void {
  const settings = getAudioSettings(scene);
  const property = settings.selected === 'music' ? 'musicVolume' : 'effectsVolume';
  settings[property] = Phaser.Math.Clamp(Math.round((settings[property] + direction * VOLUME_STEP) * 100) / 100, 0, 1);
  scene.registry.set(SETTINGS_KEY, settings);

  for (const key of Object.values(MUSIC_KEYS)) {
    setKeyVolume(scene, key, settings.musicVolume);
  }
}

export function selectVolumeTarget(scene: Phaser.Scene, target: VolumeTarget): void {
  const settings = getAudioSettings(scene);
  settings.selected = target;
  scene.registry.set(SETTINGS_KEY, settings);
}

export function playSoundEffect(scene: Phaser.Scene, effect: SoundEffect): void {
  const settings = getAudioSettings(scene);
  if (settings.effectsVolume <= 0 || !(scene.sound instanceof Phaser.Sound.WebAudioSoundManager)) return;

  const manager = scene.sound;
  if (manager.context.state !== 'running') {
    void manager.context.resume().then(() => synthesizeTone(manager, effect, settings.effectsVolume)).catch((error: unknown) => {
      console.warn(`[audio] Failed to play sound effect: ${effect}`, error);
    });
    return;
  }

  synthesizeTone(manager, effect, settings.effectsVolume);
}

function synthesizeTone(manager: Phaser.Sound.WebAudioSoundManager, effect: SoundEffect, volume: number): void {
  const { context, destination } = manager;
  const tone = EFFECT_TONES[effect];
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const startedAt = context.currentTime;
  const endsAt = startedAt + tone.duration;
  oscillator.frequency.setValueAtTime(tone.frequency, startedAt);
  gain.gain.setValueAtTime(tone.amplitude * volume, startedAt);
  gain.gain.linearRampToValueAtTime(0, endsAt);
  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start(startedAt);
  oscillator.stop(endsAt);
}

function setKeyVolume(scene: Phaser.Scene, key: string, volume: number): void {
  const sounds = scene.sound.getAll(key) as Array<
    Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound | Phaser.Sound.NoAudioSound
  >;
  for (const sound of sounds) sound.setVolume(volume);
}
