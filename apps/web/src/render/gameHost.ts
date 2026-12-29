import Phaser from 'phaser';
import type { Match } from '../match/match.ts';
import type { Stage } from '../stages.ts';
import { FightScene } from './FightScene.ts';
import { HUD_FONT } from './hudView.ts';
export interface GameHost {
  play(match: Match, stage: Stage): void;
  pause(on: boolean): void;
  stop(): void;
}
export function createGameHost(parent: HTMLElement): GameHost {
  const scene = new FightScene();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    banner: false,
    // phím do game tự nghe; bộ phím của Phaser thay mất stopImmediatePropagation nên menu không chặn được phím lọt vào trận
    input: { keyboard: false },
    backgroundColor: '#1b1030',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: 1280, height: 720 },
  });
  const ready = new Promise<void>((r) => {
    if (game.isBooted) r();
    else game.events.once(Phaser.Core.Events.READY, () => r());
  }).then(async () => {
    // chữ trong canvas không tự đổi khi phông tải xong, nên phải có phông trước đã
    await document.fonts.load(`24px ${HUD_FONT}`).catch(() => undefined);
    game.scene.add('fight', scene, false);
  });
  return {
    play: (match, stage) => {
      void ready.then(() => game.scene.start('fight', { match, stage }));
    },
    pause: (on) => {
      scene.paused = on;
    },
    stop: () => {
      void ready.then(() => game.scene.stop('fight'));
    },
  };
}
