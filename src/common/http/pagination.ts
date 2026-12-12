export function paginate<T extends { id: string }>(
  items: T[],
  cursor?: string,
  limit = 20,
) {
  const cap = Math.min(Math.max(Number(limit) || 20, 1), 50);
  let start = 0;
  if (cursor) {
    const id = Buffer.from(cursor, 'base64url').toString('utf8');
    const idx = items.findIndex((item) => item.id === id);
    start = idx >= 0 ? idx + 1 : 0;
  }
  const data = items.slice(start, start + cap);
  const last = data[data.length - 1];
  const hasMore = start + cap < items.length;
  return {
    data,
    meta: {
      nextCursor:
        hasMore && last
          ? Buffer.from(last.id, 'utf8').toString('base64url')
          : null,
      hasMore,
    },
  };
}
