import type { Combo } from '../combos.ts';

export const gigachadCombos: readonly Combo[] = [
  { name: 'Three Sets', bars: 0, guide: true, steps: ['j1', 'j2', 'forwardS'] },
  { name: 'Leg Day', bars: 0, guide: true, steps: ['j1', 'j2', 'j3', 'upS', 'extra'] },
  { name: 'Alley-Oop', bars: 0, guide: true, steps: ['j1', 'launch', 'jump', 'airJ', 'airJ2', 'airS'] },
  { name: 'Loading Complete', bars: 0, guide: true, steps: ['j1', 'j2', 'neutralS', 'forwardS'] },
  { name: 'Drop and Give Me One', bars: 0, guide: true, steps: ['sweep', 'neutralS', 'upS', 'extra'] },
  { name: 'Pre-Workout', bars: 1, guide: true, steps: ['j1', 'neutralS', 'support', 'forwardS'] },
  { name: 'Jawline Tax', bars: 1, guide: true, steps: ['j1', 'launch', 'jump', 'airJ', 'airJ2', 'airUlt'] },
  { name: 'Gains Goblin', bars: 1, guide: true, steps: ['throwJ', 'support', 'upS', 'extra'] },
  { name: 'Final Form', bars: 3, guide: true, steps: ['j1', 'j2', 'neutralS', 'rush', 'dashJ', 'super'] },
  { name: 'Come Here, Bro', bars: 0, steps: ['throwJ', 'upS', 'extra'] },
  { name: 'Full Body Day', bars: 0, steps: ['j1', 'j2', 'j3', 'upS', 'extra', 'neutralS'] },
  { name: 'Black Hole Chin', bars: 0, steps: ['sweep', 'upS', 'extra'] },
  { name: 'Chin Reaction', bars: 0, steps: ['launch', 'upS', 'extra'] },
  { name: 'Elevator Music', bars: 0, steps: ['j1', 'j2', 'launch', 'upS', 'extra'] },
  { name: 'Chin Check', bars: 0, steps: ['j1', 'j2', 'j3', 'neutralS'] },
  { name: 'Free Spotter', bars: 0, steps: ['throwJ', 'upS'] },
  { name: 'Spot Me', bars: 0, steps: ['j1', 'neutralS', 'rush', 'dashJ', 'j2', 'forwardS'] },
  { name: 'Slam Dunk Contest', bars: 0, steps: ['j1', 'j2', 'launch', 'jump', 'airJ', 'airJ2', 'airS'] },
  { name: 'Sigma Landing', bars: 1, steps: ['j1', 'j2', 'launch', 'jump', 'airJ', 'airJ2', 'airUlt'] },
  { name: 'Wall Sit', bars: 0, corner: true, steps: ['j1', 'neutralS', 'forwardS'] },
];
