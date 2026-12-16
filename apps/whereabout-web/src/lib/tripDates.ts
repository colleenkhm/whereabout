import type { TripStop } from "./trips";

// Date-only math for the trip page. Days are whole calendar days, no time zones.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const dayNumber = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};

// Today in the viewer's local calendar.
export function todayIso(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

// "Mar 3". With year: "Mar 3, 2027".
export function formatDay(iso: string, withYear = false): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}${withYear ? `, ${y}` : ""}`;
}

// "Mar 3 – 14, 2027", "Mar 28 – Apr 4, 2027", "Dec 28, 2026 – Jan 4, 2027".
export function formatRange(start: string, end: string | null): string {
  if (!end || end === start) return formatDay(start, true);
  const [sy, sm] = start.split("-");
  const [ey, em, ed] = end.split("-");
  if (sy !== ey) return `${formatDay(start, true)} – ${formatDay(end, true)}`;
  if (sm === em) return `${formatDay(start)} – ${Number(ed)}, ${ey}`;
  return `${formatDay(start)} – ${formatDay(end, true)}`;
}

export const tripLength = (start: string, end: string | null) => (end ? dayNumber(end) - dayNumber(start) + 1 : null);

// Past: ended before today. Future: starts after today. Current: everything between,
// including a started trip with no end date.
export type TripPhase = "past" | "current" | "future";

export function tripPhase(start: string, end: string | null, today: string): TripPhase {
  if (end && end < today) return "past";
  if (start > today) return "future";
  return "current";
}

// Masthead strip: "IN 42 DAYS", "TOMORROW", "DAY 3 OF 12", "UNDERWAY", "TRIP ENDED".
export function countdown(start: string, end: string | null, today: string): string {
  const t = dayNumber(today);
  const s = dayNumber(start);
  if (t < s) return s - t === 1 ? "TOMORROW" : `IN ${s - t} DAYS`;
  if (end && t > dayNumber(end)) return "TRIP ENDED";
  const length = tripLength(start, end);
  return length ? `DAY ${t - s + 1} OF ${length}` : `DAY ${t - s + 1}`;
}

// Each stop's dates. From: its arrival, else the previous stop's start, else the trip start.
// To: the day before the next set arrival, else the trip end (null if open-ended).
export interface StopWindow {
  countryId: string;
  from: string;
  to: string | null;
  // False when a neighbor's arrival is unknown, so the window is a guess at its edges.
  exact: boolean;
}

export function stopWindows(stops: TripStop[], start: string, end: string | null): StopWindow[] {
  if (stops.length === 1) return [{ countryId: stops[0].countryId, from: start, to: end, exact: true }];
  const out: StopWindow[] = [];
  let from = start;
  stops.forEach((stop, i) => {
    if (stop.arrivalDate) from = stop.arrivalDate;
    const next = stops.slice(i + 1).find((s) => s.arrivalDate)?.arrivalDate ?? null;
    const to = next ? dayBefore(next, from) : end;
    const exact = (i === 0 || !!stop.arrivalDate) && (i === stops.length - 1 || !!stops[i + 1].arrivalDate);
    out.push({ countryId: stop.countryId, from, to, exact });
  });
  return out;
}

// The day before iso, but never before floor (two countries the same day).
function dayBefore(iso: string, floor: string): string {
  const d = new Date((dayNumber(iso) - 1) * 86_400_000).toISOString().slice(0, 10);
  return d < floor ? floor : d;
}

// Whole years the trip touches; open-ended trips only their start year.
export function yearsOf(start: string, end: string | null): [number, number] {
  return [Number(start.slice(0, 4)), Number((end ?? start).slice(0, 4))];
}
