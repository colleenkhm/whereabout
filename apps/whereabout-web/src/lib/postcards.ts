import type { Trip } from "./trips";

// One flag color per country; repeat visits step through the flag's colors.
export function groundsFor(trips: Trip[], all: Record<string, string[]>): Map<string, string[]> {
  const seen = new Map<string, number>();
  const out = new Map<string, string[]>();
  for (const t of [...trips].reverse()) {
    out.set(
      t.id,
      t.countryIds.map((iso) => {
        const options = all[iso]?.length ? all[iso] : ["#1a1520"];
        const n = seen.get(iso) ?? 0;
        seen.set(iso, n + 1);
        return options[n % options.length];
      }),
    );
  }
  return out;
}

// Several countries: slanted bands, like the mockup's Spain + Portugal.
export function groundCss(colors: string[]): string {
  if (colors.length <= 1) return colors[0] ?? "#1a1520";
  const step = 100 / colors.length;
  const stops = colors.map((c, i) => `${c} ${(i * step).toFixed(1)}% ${((i + 1) * step).toFixed(1)}%`);
  return `linear-gradient(105deg, ${stops.join(", ")})`;
}
