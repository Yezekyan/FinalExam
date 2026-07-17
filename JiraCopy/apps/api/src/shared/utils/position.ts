export const POSITION_GAP = 1000;

export interface InsertPositionInput {
  beforePosition: number | null;
  afterPosition: number | null;
  maxPosition: number | null;
}

export function computeInsertPosition({
  beforePosition,
  afterPosition,
  maxPosition,
}: InsertPositionInput): number {
  if (beforePosition !== null && afterPosition !== null) {
    return (beforePosition + afterPosition) / 2;
  }
  if (beforePosition !== null) {
    return beforePosition + POSITION_GAP;
  }
  if (afterPosition !== null) {
    return afterPosition / 2;
  }
  return (maxPosition ?? 0) + POSITION_GAP;
}
