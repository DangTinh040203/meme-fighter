/** Lửa phụt theo thời gian: nứt sàn, bốc cao, rồi tàn. */
export function pillarAt(t: number, life: number): string {
  if (t < 4) return 'pillar1';
  if (t >= life - 8) return 'pillar6';
  if (t < 8) return 'pillar2';
  return `pillar${3 + (Math.trunc(t / 5) % 3)}`;
}
