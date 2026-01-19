export function calculateDayNumber(startDate: string, now: Date = new Date()): number {
  const start = new Date(new Date(startDate).toDateString());
  const current = new Date(now.toDateString());
  const diffMs = current.getTime() - start.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays + 1);
}
