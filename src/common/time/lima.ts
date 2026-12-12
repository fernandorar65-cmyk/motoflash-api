const LIMA_OFFSET_MS = 5 * 60 * 60 * 1000;

export function toIsoLima(date = new Date()): string {
  return new Date(date.getTime() - LIMA_OFFSET_MS)
    .toISOString()
    .replace('Z', '-05:00');
}

export function parseDayRange(from?: string, to?: string) {
  const start = from ? new Date(`${from}T00:00:00-05:00`) : undefined;
  const end = to ? new Date(`${to}T23:59:59.999-05:00`) : undefined;
  return { start, end };
}

export function inRange(date: Date, start?: Date, end?: Date) {
  if (start && date < start) return false;
  if (end && date > end) return false;
  return true;
}
