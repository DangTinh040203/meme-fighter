import Phaser from 'phaser';
import type { Match } from '../match/match.ts';
import { FightScene } from './FightScene.ts';
export interface GameHost {
  play(match: Match): void;
  pause(on: boolean): void;
  stop(): void;
}
export function createGameHost(parent: HTMLElement): GameHost {
  const scene = new FightScene();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    banner: false,
    backgroundColor: '#14121f',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: 1280, height: 720 },
  });
  const ready = new Promise<void>((r) => {
    if (game.isBooted) r();
    else game.events.once(Phaser.Core.Events.READY, () => r());
  }).then(() => {
    game.scene.add('fight', scene, false);
  });
  return {
    play: (match) => {
      void ready.then(() => game.scene.start('fight', { match }));
    },
    pause: (on) => {
      scene.paused = on;
    },
    stop: () => {
      void ready.then(() => game.scene.stop('fight'));
    },
  };
}
