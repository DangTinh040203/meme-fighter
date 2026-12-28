import type { Behavior, MoveDef } from '../types.ts';
export function findBehavior<T extends Behavior['type']>(
  m: MoveDef | null | undefined,
  type: T,
): Extract<Behavior, { type: T }> | undefined {
  return m?.behaviors.find((b): b is Extract<Behavior, { type: T }> => b.type === type);
}
