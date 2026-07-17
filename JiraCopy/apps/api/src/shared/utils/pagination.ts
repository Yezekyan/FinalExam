export interface PageMeta {
  nextCursor: string | null;
  hasMore: boolean;
}

export function paginate<T extends { id: string }>(
  rows: T[],
  limit: number
): { items: T[]; meta: PageMeta } {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  return {
    items,
    meta: {
      nextCursor: hasMore ? items[items.length - 1].id : null,
      hasMore,
    },
  };
}
