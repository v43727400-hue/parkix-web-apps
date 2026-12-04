/** Prototype tariff: Rp 5.000 first hour, Rp 3.000 each subsequent hour. */
export function calculateParkingFee(minutes = 0) {
  const safe = Math.max(0, Number(minutes) || 0);
  if (safe === 0) return 0;
  const hours = Math.max(1, Math.ceil(safe / 60));
  return 5000 + (hours - 1) * 3000;
}

export function parkingDurationMinutes(entry, exit = new Date()) {
  const start = new Date(entry).getTime();
  const end = new Date(exit).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.max(1, Math.round((end - start) / 60000));
}
