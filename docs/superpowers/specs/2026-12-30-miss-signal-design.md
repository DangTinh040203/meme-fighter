# Miss Signal, the sixth fighter

## Why

The player asked for a "ninja Lead": the Vietnamese street legend who rides a scooter covered from head to toe against the sun, signals left and turns right. Looks and kit were shown first and approved on 2026-12-30 ("chot~, oke lam di").

## Who

- **Normal, on foot:** pink flower hoodie with matching mask, big sunglasses, pink half helmet, long denim wrap skirt, split-toe socks, honeycomb sandals. Her cream scooter shows up for some skills. Quick and slippery: nobody knows which side she will come out on.
- **J + K, Full Throttle:** black clothes with glowing pink flowers, and she fights **on the scooter** the whole time. Faster, heavier, but a longer body that is easier to hit.
- She is the coolest person on the road, never the butt of a joke about women driving. No face, no brand, no plate.

## Kit

| Button | On foot | On the scooter |
|---|---|---|
| J | slap, curb kick, skirt spin, helmet butt (4) | front wheel drop, tail swing, ram (3) |
| W + J, S + J | high kick; slide | hop with the wheel up; low skid |
| U | throws sandals, up to three with U pressed or held; the third is huge and launches | high beam: a long cone of light, the foe is blinded and stands still |
| A/D + U | the scooter drifts round the foe, 4 hits; still holding the direction at the end = comes out behind them, letting go = stays in front | takes the foe for a ride on the back seat, brakes hard, they fly over the handlebar |
| W + U | wheelie throws the foe up; U again: jumps off the seat with a kick | the scooter leaps, the rear wheel grinds on the foe, 4 hits up |
| S + U | exhaust smoke that stays on the floor, the foe coughs in it | burnout: a turning ring of fire hits both sides |
| air U | the hoodie opens like a glider while U is held, then a diving kick | sandal brakes: slides down at an angle with sparks |
| W + I | zips up for 6 s: takes 25 % less, thrown things fly back | on the phone for 5 s: dodges the next 2 hits without looking |
| I | the whole ninja club rides through the screen, five scooters | wrong way: leaves the screen in front, comes back in from behind |
| air I | the trunk opens in the sky: melons, fans, a fridge | the scooter parks on the foe |
| S + I | film "I SIGNALLED." | film "...OH, IT WAS STILL ON." |

## Approaches

1. **On foot, then on the scooter in the form (picked).** The scooter form is unlike any other fighter, and the normal form still has scooter skills.
2. On the scooter from the start. Loses the reveal of J + K, and every normal needs a wide body.
3. On foot in both forms with signal-light blades. Easier to draw, but looks like any ninja.

## New rules in the simulation

- `projectile.taps`: shots after the first only come out while U is held or was pressed again; the last one alone uses the move's `launch`, and does `finish` damage.
- `swerve`: ends a dash on the side the player chooses.
- `hover.vx / sink` with `charge`: gliding while U is held; does not wait when the foe is already stunned.
- Buff `cover`: 25 % less damage and straight-flying shots turn round and hit their owner, once.
- Buff `dodge`: the next two moves that would touch her (not supers) miss; needs a counter and a short grace so a many-hit move counts once.
- `edge`: a volley that starts at the edge of the stage behind her. `scatter`: each shot of a volley has its own x.
- `loop`: leaves through the front edge and comes back through the other one.

## Rules kept from the other fighters

- Every skill that hits links into at least two others; J links into every ground skill. At least four routes of 7 to 11 moves without a super, two of them playable by only holding keys, in each form. J keeps the beat of the others.
- No endless combos; damage at most 54 %, at most 67 % in the form or with W + I. CPU against CPU 35 to 65 %.
- S + I in the form costs one bar and ends the form. All pictures and effects from Vertex AI, every sheet looked at. Films 540 to 620 frames, calm, one payoff, hardly any shake or text. All text in the game is English.
- Colours of her own effects: flower pink, amber signal light and warm exhaust grey on foot; hot pink neon, amber and white headlight on the scooter.

## Left to the builder

Exact numbers, shot timing, sounds, names of moves and combos.
