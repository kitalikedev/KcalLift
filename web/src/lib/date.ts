export function formatIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getOffsetIsoDate(
  daysOffset: number,
  baseDate: Date = new Date(),
): string {
  const copy = new Date(baseDate);
  copy.setDate(copy.getDate() + daysOffset);
  return formatIsoDate(copy);
}

export function getWeekStartIso(date: Date = new Date()): string {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return formatIsoDate(copy);
}
