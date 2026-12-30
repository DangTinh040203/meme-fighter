# Miss Signal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Miss Signal and her scooter form are playable, with their own moves, pictures, effects, films, CPU play and guide page.

**Architecture:** The kit is data in `packages/sim` plus a few small new rules. Pictures go through the importer in `tools/art`. The web app gets one skin entry, one effect table and one film file per form. Cocky (commits c1a904c and 09a029d) is the template for every file.

**Tech Stack:** TypeScript 6, vitest, Phaser, playwright, Vertex AI image model.

**Spec:** `docs/superpowers/specs/2026-12-30-miss-signal-design.md`

## Global Constraints

- Character id `signal`, name `Miss Signal`; exports `signal` (`characters/signal.ts`) and `fullThrottle` (`characters/signalForm.ts`); picture sets `signal` and `signal-form`.
- The simulation stays deterministic: integers only, no clock, no random numbers, no advantage for player 1.
- `comboMoves` 11. Combo damage at most 54 %, at most 67 % with form or W + I.
- At least 17 combos, exactly 9 with `guide`, one of them `form`.
- S + I in the form costs one bar and ends the form.
- All text in the game is English; code comments Vietnamese like the rest; pictures only from Vertex AI.
- Never commit `CONTEXT.MD`, `.claude/settings.local.json`, `.scratch`, secrets or raw art.

## Review Focus

1. A shot sent back by W + I: hits its owner with the thrower's numbers, never bounces twice, and the thrower can throw again afterwards.
2. The drift against a foe at the wall: she and the foe both stay inside the stage, on the side the player asked for or the only side with room.
3. Wrong Way ending in time up, a knockout or the form running out while she is off screen: she is back on the stage and visible.
4. The phone against a many-hit move, a throw and a projectile: one dodge each; supers still hit.
5. The ride on the back seat into the wall, and the form running out during it.

### Task 1: rules and both kits (simulation)

**Files:** create `packages/sim/src/characters/signal.ts`, `signalForm.ts`, `src/combos/signal.ts`, new behaviour files as needed; modify `types.ts`, `constants.ts`, `characters/index.ts`, `combos.ts`, `state.ts`, `status.ts`, `damage.ts`, `combat.ts`, `movement.ts`, `behaviors/*`; test `test/signal.test.ts`, `endless.signalA/B.test.ts`, `combos.test.ts` and the lists in the other tests.

**Produces:** ids and frame counts that the pictures, effects and films use: `characters.signal`, `forms.signal`, `Projectile.nth`, `Projectile.kit`, events `reflect` and `dodge`, buffs `cover` and `dodge`.

- [ ] One test per button and form, from both sides; one per line of Review Focus.
- [ ] Full sim run passes, commit.

### Task 2: pictures

**Files:** create `tools/art/pictures/signal.{ts,look.ts}`, `signal-form.{ts,look.ts}`; output `apps/web/src/art/signal*`

- [ ] About 42 sheets painted and looked at, broken ones painted again.
- [ ] Picture tests pass for both sets, commit.

### Task 3: effects and films

**Files:** create `tools/art/pictures/fx/signal.ts`, `apps/web/src/characters/signalFx.ts`, `apps/web/src/render/cinematics/{signal,signalForm}.ts`; modify `importFx.ts`, `artLoader.ts`, `player.ts`, `objects.ts`

- [ ] 10 to 14 effect sheets, at least 4 painted scenes per film. Film beats match the `hits` in the sim. Commit.

### Task 4: the rest of the game

**Files:** modify `skins.ts`, `ai/params.ts`, `audio/cues.ts`, `howTo.ts`, `README.md`, the select screen if six do not fit, and the web and e2e tests

- [ ] `npm run typecheck`, `npm run lint`, `npm run art -- --check`, `npm test`, `npm run e2e` pass; CPU balance 35 to 65 %.
- [ ] Play every move on the real page and look at screenshots. Merge to main, push.
