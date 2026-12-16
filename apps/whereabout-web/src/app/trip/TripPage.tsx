"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useUser } from "@/lib/auth";
import type { CountrySummary } from "@/lib/types";
import TripView from "./TripView";

interface Props {
  countries: CountrySummary[];
  postcardColors: Record<string, string[]>;
}

// Static export: the id comes from the query string. Suspense for prerendering.
export default function TripPage(props: Props) {
  return (
    <Suspense>
      <ByQuery {...props} />
    </Suspense>
  );
}

function ByQuery({ countries, postcardColors }: Props) {
  const id = useSearchParams().get("id") ?? "";
  const user = useUser();
  // Wait for the session so the first fetch already knows the viewer.
  if (user === undefined) return null;
  return <TripView key={id} tripId={id} viewer={user} countries={countries} postcardColors={postcardColors} />;
}
