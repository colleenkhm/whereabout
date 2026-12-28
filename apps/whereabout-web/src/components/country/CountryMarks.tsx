"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MdAdd, MdArrowForward, MdCheck, MdOutlineLuggage } from "react-icons/md";
import TripForm from "@/app/account/TripForm";
import { track } from "@/lib/analytics";
import { useUser } from "@/lib/auth";
import { INK_HEAD } from "@/lib/color";
import { fetchCountryMarks, MARK_KINDS, setCountryMark, type MarkKind } from "@/lib/countryMarks";
import { fetchTrips, tripHref } from "@/lib/trips";
import type { CountrySummary } from "@/lib/types";
import PostageSheet, { type SheetContent } from "./PostageSheet";
import styles from "./CountryMarks.module.css";

const LABELS: Record<MarkKind, string> = { visited: "VISITED", interested: "INTERESTED" };

// After VISITED goes on: offer to add a trip (#120), then link to the saved one.
type TripPrompt = { step: "ask" } | { step: "saved"; tripId: string };

// VISITED / INTERESTED toggles in the masthead. Signed out, they link to sign-in and back.
// Import via AccountsGate so flag-off builds drop it.
export default function CountryMarks({
  isoCode,
  name,
  allCountries,
}: {
  isoCode: string;
  name: string;
  allCountries: CountrySummary[];
}) {
  const user = useUser();
  const [marks, setMarks] = useState<Set<MarkKind>>(new Set());
  const [error, setError] = useState(false);
  const [prompt, setPrompt] = useState<TripPrompt | null>(null);
  const [sheet, setSheet] = useState<SheetContent | null>(null);
  // A toggle before the saved marks load wins over them.
  const touched = useRef(false);

  useEffect(() => {
    if (!user) return;
    touched.current = false;
    fetchCountryMarks(isoCode).then((m) => m && !touched.current && setMarks(m));
  }, [user, isoCode]);

  if (user === undefined) return null;

  if (!user) {
    const next = encodeURIComponent(`/country/${isoCode.toLowerCase()}`);
    return (
      <div className={styles.row}>
        {MARK_KINDS.map((kind) => (
          <Link key={kind} href={`/account?next=${next}`} className={`tf-link ${styles.mark}`}>
            <MdAdd size={14} aria-hidden />
            {LABELS[kind]}
          </Link>
        ))}
      </div>
    );
  }

  async function toggle(kind: MarkKind) {
    const on = !marks.has(kind);
    const apply = (add: boolean) => (s: Set<MarkKind>) => {
      const n = new Set(s);
      if (add) n.add(kind);
      else n.delete(kind);
      return n;
    };
    // Optimistic; rolled back on failure.
    touched.current = true;
    setMarks(apply(on));
    setError(false);
    if (kind === "visited" && !on) setPrompt(null);
    if (await setCountryMark(user!.id, isoCode, kind, on)) {
      track(on ? `mark-${kind}` : `unmark-${kind}`);
      if (kind === "visited" && on) offerTrip(user!.id);
    } else {
      setMarks(apply(!on));
      setError(true);
    }
  }

  // Only when no trip of theirs already includes this country. Skipped quietly if trips don't load.
  async function offerTrip(userId: string) {
    const trips = await fetchTrips(userId);
    if (trips && !trips.some((t) => t.countryIds.includes(isoCode))) setPrompt({ step: "ask" });
  }

  function openTripForm() {
    track("trip-prompt-add");
    setSheet({
      title: "New trip",
      icon: MdOutlineLuggage,
      colors: INK_HEAD,
      body: (
        <TripForm
          key="new"
          userId={user!.id}
          initialCountries={[isoCode]}
          countries={allCountries}
          onDone={(id) => {
            setSheet(null);
            if (id) setPrompt({ step: "saved", tripId: id });
          }}
        />
      ),
    });
  }

  return (
    <div className={styles.row}>
      {MARK_KINDS.map((kind) => {
        const on = marks.has(kind);
        return (
          <button
            key={kind}
            type="button"
            className={`tf-link ${styles.mark} ${on ? styles.on : ""}`}
            aria-pressed={on}
            onClick={() => toggle(kind)}
          >
            {on ? <MdCheck size={14} aria-hidden /> : <MdAdd size={14} aria-hidden />}
            {LABELS[kind]}
          </button>
        );
      })}
      {error && (
        <span className={styles.error} role="alert">
          Couldn&apos;t save. Try again.
        </span>
      )}
      {prompt?.step === "ask" && (
        <div className={styles.prompt} role="status">
          <span className={styles.question}>Add a trip to {name}?</span>
          <button type="button" className={`tf-link ${styles.mark}`} onClick={openTripForm}>
            <MdAdd size={14} aria-hidden />
            ADD TRIP
          </button>
          <button
            type="button"
            className={`tf-link ${styles.dismiss}`}
            onClick={() => {
              track("trip-prompt-dismiss");
              setPrompt(null);
            }}
          >
            NOT NOW
          </button>
        </div>
      )}
      {prompt?.step === "saved" && (
        <div className={styles.prompt} role="status">
          <span className={styles.question}>Trip saved.</span>
          <Link href={tripHref(prompt.tripId)} className={`tf-link ${styles.mark}`}>
            VIEW TRIP
            <MdArrowForward size={14} aria-hidden />
          </Link>
        </div>
      )}
      <PostageSheet sheet={sheet} onClose={() => setSheet(null)} />
    </div>
  );
}
