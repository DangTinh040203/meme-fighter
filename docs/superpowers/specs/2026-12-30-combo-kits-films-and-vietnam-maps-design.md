# Combo kits, films and Vietnamese maps (2026-12-30)

The user's verdict after playing: only Spin Cat has beautiful effects, skills that link easily into combos and a grand ultimate. Doge, Gigachad and Safecracker are not special enough, hard to link, and their ultimates are too fast, jerky, dizzying and not grand. All map backgrounds should be redrawn with a Vietnamese touch. All pictures come from the GCP picture generator.

## Why Spin Cat links easily (measured)
- 11 moves per combo and two moves that may be used twice (`comboMoves`, `twice`); the others stop at 10 and use nothing twice.
- U that hits still lets him launch or jump after (`frees`), multi-hit skills carry the victim along (`carries`), normals have longer hitstun, nothing in the middle of a route knocks down for good.
- Every route can be played by HOLDING keys: J chain, then W+U held gives part two, then U in the air.

## Rules for the three kits
1. Each fighter keeps his own way of fighting (Doge fast and tricky, Gigachad armoured wrestler, Safecracker traps and locks; forms completely different from the normal kit). No copies of the cat's moves.
2. From the J chain every ground skill (U, D+U, S+U, W+U) can be linked, and every skill that hits links into at least two others. At least four different routes of 7 to 11 moves without a super, two of them playable by only holding keys, one that ends in I, one in the air super, one in S+I. The same for a form.
3. A skill that ends a combo does so on purpose and looks like it. No accidental knockdown in the middle.
4. Limits stay: no endless combo (`endless.*` tests), the same skill cannot be used twice within 40 frames, damage limits of the tests stay, CPU against CPU 35 to 65 % on every level.
5. Low launcher for Doge and Safecracker, high for Gigachad (and the cat).

## Rules for the effects
- Own effect set per fighter from the generator, in `tools/art/pictures/fx/<fighter>.ts` and `apps/web/src/art/fx/<fighter>.webp`: 8 to 12 sheets of 6 frames. Every skill has its own picture; nothing important is drawn with code lines any more (air supers, traps, rays, coins).
- Colours: Doge warm cream, orange and rocket blue; Gigachad black, white marble and gold; Safecracker brass gold and teal; Day Job blueprint blue and white; Swole Doge red-orange fire. The cat owns wind blue and gold wind.
- Effects are big and rich at the moment of the hit, but never hide the fighters for longer than about 10 frames. No spammed texts, hardly any screen shake.

## Rules for the ultimates
- S+I film: 540 to 620 frames (9 to 10 s), 5 to 7 shots, most of them 70 frames or longer, one clear action per shot, the camera glides (no jump, no fast pan, no repeated flashing), at least four painted scenes made for this film, at most 8 layers drawn with code lines, few layers at once, one huge payoff picture, then a calm ending shot. It passes the `CALM_FILMS` test.
- I and air I: a readable build-up, a strong middle, a big last hit; many frames, painted effects, smooth movement instead of teleporting pictures.

## Maps
Six maps keep their rules (`ArenaId`, numbers), get new Vietnamese backgrounds, English names and rule texts, and matching hazard pictures. No readable text in the pictures.
