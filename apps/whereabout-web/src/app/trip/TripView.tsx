"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { MdOutlineBadge, MdOutlineCurrencyExchange, MdOutlineLuggage, MdOutlineShield } from "react-icons/md";
import PaperTexture from "@/components/PaperTexture";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import Stamp, { FlagStamp } from "@/components/Stamp";
import { CurrencyConverter } from "@/components/country/LocalFacts";
import PostageSheet, { type SheetContent } from "@/components/country/PostageSheet";
import SectionSource from "@/components/country/SectionSource";
import TravelAdvisorySection from "@/components/country/TravelAdvisorySection";
import VisaSection from "@/components/country/VisaSection";
import { advisoryColor, cssVars, type SectionColors } from "@/lib/color";
import { fetchTripEssentials, type TripEssentials } from "@/lib/countryRepository";
import { fetchRate } from "@/lib/currency";
import { fetchHolidays, type Holiday } from "@/lib/holidays";
import { groundCss } from "@/lib/postcards";
import { profileHref } from "@/lib/profile";
import { themeOf } from "@/lib/themes";
import {
  countdown,
  formatDay,
  formatRange,
  stopWindows,
  todayIso,
  tripLength,
  tripPhase,
  yearsOf,
  type StopWindow,
  type TripPhase,
} from "@/lib/tripDates";
import { fetchTrip, useTripPhotoUrl, type TripDetail } from "@/lib/trips";
import type { CountrySummary, ExchangeRate, TravelAdvisory } from "@/lib/types";
import TripForm from "../account/TripForm";
import profile from "../account/Profile.module.css";
import Checklist from "./Checklist";
import { TripNotes, TripPhotos, TripPlaces } from "./Memories";
import styles from "./Trip.module.css";

interface Props {
  tripId: string;
  viewer: User | null;
  countries: CountrySummary[];
  postcardColors: Record<string, string[]>;
}

// Loaded alongside the trip; each part fails on its own.
interface Extras {
  essentials: TripEssentials[] | null;
  holidays: Holiday[] | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Trip dashboard (#11). Future and current trips: countdown, essentials, checklist.
// Past trips: places, photos, notes. Current trips get their own tools later.
export default function TripView({ tripId, viewer, countries, postcardColors }: Props) {
  // undefined: loading; null: failed; "missing": no such trip, or not visible.
  const [trip, setTrip] = useState<TripDetail | null | "missing" | undefined>(undefined);
  const [extras, setExtras] = useState<Extras | undefined>(undefined);
  const [rates, setRates] = useState<Record<string, ExchangeRate>>({});
  const [sheet, setSheet] = useState<SheetContent | null>(null);
  const [reload, setReload] = useState(0);
  const router = useRouter();

  const viewerId = viewer?.id;
  useEffect(() => {
    let live = true;
    (async () => {
      const t = UUID.test(tripId) ? await fetchTrip(tripId) : undefined;
      if (!live) return;
      setTrip(t === undefined ? "missing" : t);
      // Past trips don't plan, so skip the essentials.
      if (!t || tripPhase(t.startDate, t.endDate, todayIso()) === "past") return;
      const [from, to] = yearsOf(t.startDate, t.endDate);
      const [essentials, holidays] = await Promise.all([
        fetchTripEssentials(t.countryIds),
        fetchHolidays(t.countryIds, from, to),
      ]);
      if (!live) return;
      setExtras({ essentials, holidays });
      const codes = [...new Set((essentials ?? []).map((e) => e.currencyCode).filter((c): c is string => !!c && c !== "USD"))];
      const fetched = await Promise.all(codes.map(async (c) => [c, await fetchRate(c)] as const));
      if (live) setRates(Object.fromEntries(fetched.filter(([, r]) => r)) as Record<string, ExchangeRate>);
    })();
    return () => {
      live = false;
    };
  }, [tripId, viewerId, reload]);

  const names = useMemo(() => new Map(countries.map((c) => [c.isoCode, c.nameCommon])), [countries]);
  const loaded = trip && trip !== "missing" ? trip : null;
  const theme = themeOf(loaded?.ownerTheme);
  const colors: SectionColors = { tint: theme.main, textColor: "#fbf6ec", accentOnWhite: theme.main };
  const vars = cssVars({ "--main": theme.main, "--accent": theme.accent });
  const own = !!loaded && viewerId === loaded.ownerId;
  const closeSheet = () => setSheet(null);

  const edit = () => {
    if (!loaded || !viewer) return;
    setSheet({
      title: "Edit trip",
      icon: MdOutlineLuggage,
      colors,
      body: (
        <TripForm
          key={loaded.id}
          userId={viewer.id}
          trip={loaded}
          countries={countries}
          onDone={(id) => {
            closeSheet();
            if (id) setReload((n) => n + 1);
            else router.push("/account");
          }}
        />
      ),
    });
  };

  return (
    <PaperTexture color={theme.accent}>
      <SiteHeader background={theme.accent} />
      <main className={profile.root} style={vars}>
        {trip === undefined ? (
          <Message>Loading…</Message>
        ) : trip === null ? (
          <Message error>Couldn&apos;t load this trip. Please refresh to try again.</Message>
        ) : trip === "missing" ? (
          <Message>
            This trip doesn&apos;t exist, or it&apos;s on a profile you can&apos;t see.
            {!viewer && (
              <>
                {" "}
                <Link href="/account" className="tf-link">
                  Sign in
                </Link>{" "}
                if it&apos;s yours or a travel companion&apos;s.
              </>
            )}
          </Message>
        ) : (
          <Dashboard
            trip={trip}
            own={own}
            names={names}
            postcardColors={postcardColors}
            extras={extras}
            rates={rates}
            onEdit={own ? edit : undefined}
            openSheet={(s) => setSheet({ ...s, colors })}
            closeSheet={closeSheet}
          />
        )}
        <PostageSheet sheet={sheet} onClose={closeSheet} />
      </main>
      <SiteFooter />
    </PaperTexture>
  );
}

function Message({ children, error = false }: { children: React.ReactNode; error?: boolean }) {
  return (
    <div className={profile.body}>
      <p className={`s-body ${error ? "error-text" : ""}`} role={error ? "alert" : undefined}>
        {children}
      </p>
    </div>
  );
}

type OpenSheet = (s: Omit<SheetContent, "colors">) => void;

function Dashboard({
  trip,
  own,
  names,
  postcardColors,
  extras,
  rates,
  onEdit,
  openSheet,
  closeSheet,
}: {
  trip: TripDetail;
  own: boolean;
  names: Map<string, string>;
  postcardColors: Record<string, string[]>;
  extras: Extras | undefined;
  rates: Record<string, ExchangeRate>;
  onEdit?: () => void;
  openSheet: OpenSheet;
  closeSheet: () => void;
}) {
  const today = todayIso();
  const phase = tripPhase(trip.startDate, trip.endDate, today);
  const place = trip.countryIds.map((iso) => names.get(iso) ?? iso).join(" + ");
  const ground = groundCss(trip.countryIds.map((iso) => postcardColors[iso]?.[0] ?? "#1a1520"));
  const photo = useTripPhotoUrl(trip.photoPath);
  const windows = stopWindows(trip.stops, trip.startDate, trip.endDate);
  const length = tripLength(trip.startDate, trip.endDate);
  const ownerName = trip.ownerName ?? "Traveler";
  const strip = [
    PHASE_LABELS[phase],
    ...(phase === "past" ? [] : [countdown(trip.startDate, trip.endDate, today)]),
    ...(length ? [`${length} ${length === 1 ? "DAY" : "DAYS"}`] : []),
    `${trip.countryIds.length} ${trip.countryIds.length === 1 ? "COUNTRY" : "COUNTRIES"}`,
  ];

  return (
    <>
      <section className={`${profile.masthead} ${styles.masthead}`} style={cssVars({ "--ground": ground })}>
        <div className={`${profile.inner} ${profile.mastRow}`}>
          <div>
            <Link href={own ? "/account" : profileHref(trip.ownerId)} className={`tk-eyebrow ${styles.back}`}>
              ← {own ? "YOUR TRIPS" : `${ownerName.toUpperCase()}'S TRIPS`}
            </Link>
            <h1 className={profile.name}>{place}</h1>
            <div className={`tf-sub ${profile.homeBase}`}>
              {[trip.name, formatRange(trip.startDate, trip.endDate)].filter(Boolean).join(" · ")}
            </div>
            {onEdit && (
              <div className={profile.mastActions}>
                <button type="button" className={profile.ghost} onClick={onEdit}>
                  EDIT TRIP
                </button>
              </div>
            )}
          </div>
          {photo ? (
            <Stamp
              fill
              art={
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="" />
              }
            />
          ) : (
            <FlagStamp isoCode={trip.countryIds[0]} />
          )}
        </div>
      </section>

      <div className={profile.stats}>{strip.join(" · ")}</div>

      {/* Desktop: itinerary plus checklist or places on the side; the rest in the main column. */}
      <div className={`${profile.body} ${styles.columns}`}>
        <section className={styles.side}>
          <h2 className={`tk-eyebrow ${profile.sectionHead}`}>ITINERARY</h2>
          <ol className={styles.itinerary}>
            {windows.map((w, i) => (
              <li key={w.countryId} className={styles.stop}>
                <span className={styles.stopNumber}>{i + 1}</span>
                <FlagStamp isoCode={w.countryId} size="sm" />
                <Link href={`/country/${w.countryId.toLowerCase()}`} className={styles.stopName}>
                  {names.get(w.countryId) ?? w.countryId}
                </Link>
                <span className={`src-row ${styles.stopDates}`}>{stopLabel(w, trip.stops.length)}</span>
              </li>
            ))}
          </ol>
          {trip.stops.length > 1 && own && trip.stops.some((s) => !s.arrivalDate) && (
            <p className={`src-row ${styles.hint}`}>Add arrival dates under EDIT TRIP to split the days by country.</p>
          )}
        </section>

        {phase === "past" ? (
          <>
            <div className={styles.side}>
              <TripPlaces countryIds={trip.countryIds} names={names} />
            </div>
            <div className={`${profile.main} ${styles.mainArea}`}>
              <TripPhotos key={`photos-${trip.id}`} trip={trip} own={own} openSheet={openSheet} closeSheet={closeSheet} />
              <TripNotes key={`notes-${trip.id}`} trip={trip} own={own} />
            </div>
          </>
        ) : (
          // Current trips use the future layout for now.
          <>
            <div className={styles.mainArea}>
              <BeforeYouGo windows={windows} names={names} extras={extras} rates={rates} openSheet={openSheet} />
            </div>
            {own && (
              <div className={styles.side}>
                <Checklist tripId={trip.id} />
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

const PHASE_LABELS: Record<TripPhase, string> = { past: "PAST TRIP", current: "CURRENT TRIP", future: "FUTURE TRIP" };

function BeforeYouGo({
  windows,
  names,
  extras,
  rates,
  openSheet,
}: {
  windows: StopWindow[];
  names: Map<string, string>;
  extras: Extras | undefined;
  rates: Record<string, ExchangeRate>;
  openSheet: OpenSheet;
}) {
  return (
    <section>
      <h2 className={`tk-eyebrow ${profile.sectionHead}`}>BEFORE YOU GO</h2>
      {extras === undefined ? (
        <p className="s-body">Loading…</p>
      ) : (
        <div className={styles.essentials}>
          {extras.essentials === null && (
            <p className={`s-body error-text ${styles.fullRow}`} role="alert">
              Couldn&apos;t load visa, advisory and currency details. Please refresh to try again.
            </p>
          )}
          {windows.map((w) => (
            <CountryEssentials
              key={w.countryId}
              window={w}
              name={names.get(w.countryId) ?? w.countryId}
              essentials={extras.essentials?.find((e) => e.isoCode === w.countryId) ?? null}
              essentialsFailed={extras.essentials === null}
              holidays={extras.holidays}
              rates={rates}
              accent="var(--main)"
              openSheet={openSheet}
            />
          ))}
          <div className={styles.fullRow}>
            <SectionSource
              notes={["Visa details assume a US passport."]}
              links={[
                ["travel.state.gov", "https://travel.state.gov/"],
                ["Nager.Date", "https://date.nager.at/"],
              ]}
              color="var(--main)"
            />
          </div>
        </div>
      )}
    </section>
  );
}

// "Mar 3 – 7" for a stop on a multi-country trip; nothing when it'd repeat the masthead.
function stopLabel(w: StopWindow, stopCount: number): string {
  if (stopCount === 1) return "";
  const range = w.to && w.to !== w.from ? `${formatDay(w.from)} – ${formatDay(w.to)}` : formatDay(w.from);
  return w.exact ? range : `${range}, roughly`;
}

const levelNumber = (a: TravelAdvisory) => {
  const m = /(\d+)/.exec(a.level ?? "");
  return m ? Number(m[1]) : null;
};

function CountryEssentials({
  window: w,
  name,
  essentials,
  essentialsFailed,
  holidays,
  rates,
  accent,
  openSheet,
}: {
  window: StopWindow;
  name: string;
  essentials: TripEssentials | null;
  essentialsFailed: boolean;
  holidays: Holiday[] | null;
  rates: Record<string, ExchangeRate>;
  accent: string;
  openSheet: OpenSheet;
}) {
  // US State Dept only for now, as on the country page.
  const advisories = essentials?.advisories.filter((a) => a.issuingAuthority === "US State Department") ?? [];
  const advisory = advisories[0];
  const level = advisory ? levelNumber(advisory) : null;
  const rate = essentials?.currencyCode ? rates[essentials.currencyCode] : undefined;

  return (
    <article className={styles.card}>
      <header className={styles.cardHead}>
        <FlagStamp isoCode={w.countryId} size="sm" />
        <h3 className={styles.cardTitle}>{name}</h3>
      </header>

      {!essentialsFailed && (
        <>
          <Row label="ADVISORY">
            {advisory ? (
              <span
                className={styles.level}
                style={cssVars({ "--level": level == null ? undefined : advisoryColor(level) })}
              >
                {[advisory.level, advisory.levelLabel].filter(Boolean).join(" — ") || "See details"}
              </span>
            ) : (
              <span className="s-body">No advisory on file.</span>
            )}
            {advisory && (
              <More
                label="DETAILS"
                onClick={() =>
                  openSheet({
                    title: `Travel advisory: ${name}`,
                    icon: MdOutlineShield,
                    body: <TravelAdvisorySection advisories={advisories} accent={accent} />,
                  })
                }
              />
            )}
          </Row>

          <Row label="VISA & ENTRY">
            <span className={`s-body ${styles.clamp}`}>{essentials?.visa?.summary ?? "No visa information yet."}</span>
            <More
              label={essentials?.visa ? "READ" : "WHERE TO CHECK"}
              onClick={() =>
                openSheet({
                  title: `Visa & entry: ${name}`,
                  icon: MdOutlineBadge,
                  body: (
                    <VisaSection visa={essentials?.visa ?? null} accent={accent} stateDeptUrl={advisory?.officialUrl ?? null} />
                  ),
                })
              }
            />
          </Row>

          {essentials?.currencyCode && essentials.currencyCode !== "USD" && (
            <Row label="MONEY">
              <span className="s-body">
                {rate ? `$1 USD = ${formatRate(rate.rateFromUsd)} ${rate.currencyCode}` : `${essentials.currencyCode} · rate unavailable`}
              </span>
              {rate && (
                <More
                  label="CONVERT"
                  onClick={() =>
                    openSheet({
                      title: "Currency converter",
                      icon: MdOutlineCurrencyExchange,
                      body: <CurrencyConverter rate={rate} currencyName={essentials.currencyName} accent={accent} />,
                    })
                  }
                />
              )}
            </Row>
          )}
        </>
      )}

      <Row label="HOLIDAYS">
        <HolidayList window={w} name={name} holidays={holidays} />
      </Row>
    </article>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={styles.row}>
      <div className={`tk-eyebrow ${styles.rowLabel}`}>{label}</div>
      <div className={styles.rowValue}>{children}</div>
    </div>
  );
}

function More({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className={profile.textButton} onClick={onClick}>
      {label} +
    </button>
  );
}

const formatRate = (n: number) => (n >= 100 ? Math.round(n).toLocaleString("en-US") : n.toFixed(2));

// National public holidays inside this stop's dates.
function HolidayList({ window: w, name, holidays }: { window: StopWindow; name: string; holidays: Holiday[] | null }) {
  if (holidays === null) return <span className="s-body error-text">Couldn&apos;t load holidays.</span>;
  const mine = holidays.filter((h) => h.countryId === w.countryId);
  if (mine.length === 0) return <span className="s-body">No public holiday data for {name} yet.</span>;
  if (!w.to) return <span className="s-body">Add an end date to see holidays during the trip.</span>;
  const during = mine.filter((h) => h.date >= w.from && h.date <= w.to!);
  // Years in the window with no rows at all weren't imported yet.
  const missingYears = yearRange(w.from, w.to).filter((y) => !mine.some((h) => h.date.startsWith(`${y}-`)));
  return (
    <div className={styles.holidays}>
      {during.length > 0 ? (
        <ul className={styles.holidayList}>
          {during.map((h) => (
            <li key={`${h.date}-${h.name}`} className="s-body">
              <b>{formatDay(h.date)}</b> · {h.name}
              {h.localName && h.localName !== h.name && <span className={styles.local}> ({h.localName})</span>}
            </li>
          ))}
        </ul>
      ) : (
        <span className="s-body">
          {missingYears.length > 0 ? "None found so far." : "No national public holidays during your stay."}
        </span>
      )}
      {missingYears.length > 0 && <span className="src-row">Holiday dates for {missingYears.join(", ")} aren&apos;t available yet.</span>}
    </div>
  );
}

function yearRange(from: string, to: string): number[] {
  const out: number[] = [];
  for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) out.push(y);
  return out;
}
