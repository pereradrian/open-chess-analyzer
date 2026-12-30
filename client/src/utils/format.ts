const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 60],
  ["month", 30 * 24 * 60],
  ["day", 24 * 60],
  ["hour", 60],
  ["minute", 1],
];

const relativeTime = new Intl.RelativeTimeFormat("en", { numeric: "always" });

/** For example "3 hours ago" */
export function formatTimeAgo(time: number, now = Date.now()): string {
  const minutes = (now - time) / 60_000;
  for (const [unit, size] of UNITS) {
    if (minutes >= size)
      return relativeTime.format(-Math.floor(minutes / size), unit);
  }
  return "just now";
}

export function formatMegabytes(bytes: number): string {
  const megabytes = bytes / 1e6;
  return megabytes < 0.1 ? "less than 0.1 MB" : `${megabytes.toFixed(1)} MB`;
}
