export function toUtcDateOnly(input = new Date()) {
  const d = input instanceof Date ? new Date(input.getTime()) : new Date(input);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function getMonthRange(month, year) {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
  return { start, end };
}

export function countWorkingDaysInRange(startDate, endDate, excludeWeekends = true) {
  const start = toUtcDateOnly(startDate);
  const end = toUtcDateOnly(endDate);
  if (end < start) return 0;

  let count = 0;
  const cursor = new Date(start.getTime());
  while (cursor <= end) {
    const day = cursor.getUTCDay();
    if (!excludeWeekends || (day !== 0 && day !== 6)) {
      count += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}

export function countWorkingDaysInMonth(month, year) {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0));
  return countWorkingDaysInRange(start, end, true);
}

export function formatIsoDate(date) {
  if (!date) return '';
  const d = new Date(date);
  return d.toISOString().split('T')[0];
}
