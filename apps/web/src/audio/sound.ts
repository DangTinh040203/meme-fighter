import type { GameEvent, GameState } from '@meme/sim';
import type { Settings, SettingsStore } from '../settings/settings.ts';
import { TRACKS, cuesFor, levels, linesFor, SHOUT, shoutFor, trackFor } from './cues.ts';
import type { Track, Voice } from './cues.ts';
import { RATE, SFX, synth } from './synth.ts';
import type { Sfx } from './synth.ts';
const files = import.meta.glob<string>('../sounds/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
});
const url = (name: string): string | undefined => files[`../sounds/${name}.mp3`];
const FADE = 0.35;
/** Loa của cả game. Trình duyệt chỉ cho kêu sau lần bấm đầu tiên, nên trước đó mọi lệnh chỉ được ghi nhớ. */
class Sound {
  #ctx: AudioContext | null = null;
  #master!: GainNode;
  #music!: GainNode;
  #sfx!: GainNode;
  #fx = new Map<Sfx, AudioBuffer>();
  #files = new Map<string, Promise<AudioBuffer | null>>();
  #want: Track = 'menu';
  #playing: {
    track: Track;
    src: AudioBufferSourceNode;
    gain: GainNode;
  } | null = null;
  #last = new Map<string, number>();
  #said = '';
  #voiceEnd = 0;
  #settings: Settings | null = null;
  attach(store: SettingsStore): void {
    this.#settings = store.value;
    store.onChange((s) => {
      this.#settings = s;
      this.#mix();
    });
    const wake = (): void => this.#wake();
    window.addEventListener('pointerdown', wake, true);
    window.addEventListener('keydown', wake, true);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.#ctx?.suspend();
      else void this.#ctx?.resume();
    });
    document.addEventListener('click', (e) => {
      if ((e.target as Element | null)?.closest?.('button')) this.play('pick', 0.6);
    });
    document.addEventListener('focusin', (e) => {
      if (e.target instanceof HTMLButtonElement) this.play('click', 0.5);
    });
  }
  #wake(): void {
    if (this.#ctx) {
      if (this.#ctx.state === 'suspended' && !document.hidden) void this.#ctx.resume();
      return;
    }
    if (typeof AudioContext === 'undefined') return;
    const c = new AudioContext();
    this.#ctx = c;
    this.#master = c.createGain();
    this.#master.connect(c.destination);
    this.#music = c.createGain();
    this.#music.connect(this.#master);
    this.#sfx = c.createGain();
    this.#sfx.connect(this.#master);
    for (const name of SFX) {
      const wave = synth(name),
        b = c.createBuffer(1, wave.length, RATE);
      b.copyToChannel(wave, 0);
      this.#fx.set(name, b);
    }
    this.#mix();
    this.#turn();
  }
  #mix(): void {
    const c = this.#ctx;
    if (!c || !this.#settings) return;
    const v = levels(this.#settings);
    this.#master.gain.setTargetAtTime(v.master, c.currentTime, 0.02);
    this.#music.gain.setTargetAtTime(v.music * 1.8, c.currentTime, 0.02);
    this.#sfx.gain.setTargetAtTime(v.sfx, c.currentTime, 0.02);
  }
  #load(name: string): Promise<AudioBuffer | null> {
    let p = this.#files.get(name);
    if (!p) {
      const c = this.#ctx,
        u = url(name);
      p =
        !c || !u
          ? Promise.resolve(null)
          : fetch(u)
              .then((r) => r.arrayBuffer())
              .then((b) => c.decodeAudioData(b))
              .catch(() => null); // mất mạng thì im lặng, trận vẫn đánh tiếp
      this.#files.set(name, p);
    }
    return p;
  }
  play(name: Sfx, gain = 1, rate = 1): void {
    const c = this.#ctx,
      b = this.#fx.get(name);
    if (!c || !b || c.state !== 'running' || c.currentTime - (this.#last.get(name) ?? -1) < 0.035) return;
    this.#last.set(name, c.currentTime);
    const src = c.createBufferSource(),
      g = c.createGain();
    src.buffer = b;
    src.playbackRate.value = rate;
    g.gain.value = gain;
    src.connect(g).connect(this.#sfx);
    src.start();
  }
  /** `now` = chen ngang; không thì đợi câu trước đọc xong */
  async say(name: Voice, now = false): Promise<void> {
    const b = await this.#load(`voice-${name}`),
      c = this.#ctx;
    if (!b || !c || c.state !== 'running') return;
    const src = c.createBufferSource(),
      at = now ? c.currentTime : Math.max(c.currentTime, this.#voiceEnd);
    src.buffer = b;
    src.connect(this.#sfx);
    src.start(at);
    this.#voiceEnd = at + b.duration;
    // nhạc nhỏ lại nhường lời
    const m = this.#playing?.gain.gain;
    m?.setTargetAtTime(0.45, at, 0.05);
    m?.setTargetAtTime(1, this.#voiceEnd, 0.2);
  }
  music(track: string): void {
    const t = (TRACKS as readonly string[]).includes(track) ? (track as Track) : 'alley';
    if (t === this.#want && this.#playing?.track === t) return;
    this.#want = t;
    this.#turn();
  }
  #turn(): void {
    const c = this.#ctx,
      track = this.#want;
    if (!c || this.#playing?.track === track) return;
    void this.#load(`music-${track}`).then((b) => {
      if (!b || this.#want !== track || this.#playing?.track === track) return;
      const old = this.#playing;
      if (old) {
        old.gain.gain.cancelScheduledValues(c.currentTime);
        old.gain.gain.setTargetAtTime(0, c.currentTime, FADE / 3);
        old.src.stop(c.currentTime + FADE * 2);
      }
      const src = c.createBufferSource(),
        gain = c.createGain();
      src.buffer = b;
      src.loop = true;
      gain.gain.setValueAtTime(0, c.currentTime);
      gain.gain.linearRampToValueAtTime(1, c.currentTime + FADE);
      src.connect(gain).connect(this.#music);
      src.start();
      this.#playing = { track, src, gain };
    });
  }
  /** Trận vừa mở: tải trước giọng và nhạc tuyệt chiêu để lúc cần là có ngay. */
  begin(s: Readonly<GameState>, stage: string): void {
    this.#said = '';
    this.music(stage);
    if (!this.#ctx) return;
    for (const v of ['round1', 'fight', 'ko', 'bonk'] satisfies Voice[]) void this.#load(`voice-${v}`);
    for (const f of s.fighters) {
      void this.#load(`voice-${f.char}`);
      const own = SHOUT[f.char];
      for (const v of [own.ult, own.airUlt, own.super, own.support, own.transform]) void this.#load(`voice-${v}`);
      void this.#load(`music-${own.track}`);
    }
  }
  hear(e: GameEvent, s: Readonly<GameState>, strength: 1 | 2 | 3): void {
    if (s.frame - e.frame > 6) return; // vừa tua nhanh: chuyện cũ thì thôi
    for (const c of cuesFor(e, strength, s.rules.arena)) this.play(c.sfx, c.gain, c.rate);
    const f = s.fighters[e.fighter],
      shout = shoutFor(e, f.char, f.form);
    if (shout) void this.say(shout, true);
  }
  watch(s: Readonly<GameState>, stage: string): void {
    const lines = linesFor(s),
      key = lines.length ? `${s.round}:${lines.join()}` : '';
    if (key && key !== this.#said) lines.forEach((l, i) => void this.say(l, i === 0));
    if (key) this.#said = key;
    this.music(trackFor(s, (TRACKS as readonly string[]).includes(stage) ? (stage as Track) : 'alley'));
  }
}
export const sound = new Sound();
