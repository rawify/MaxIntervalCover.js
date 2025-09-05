/**
 * MaxIntervalCover
 * Computes an optimal non-overlapping subset of intervals that maximizes total covered length.
 */

export type IntervalObject = { a: number; b: number };
export type IntervalTuple = [number, number];
export type Interval = IntervalObject | IntervalTuple;

export function MaxIntervalCover<T extends Interval>(
  ints: readonly T[],
  isHalfOpen?: boolean
): T[];

export default MaxIntervalCover;