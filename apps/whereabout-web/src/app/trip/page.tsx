import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listCountries } from "@/lib/countryRepository";
import { features } from "@/lib/features";
import { allPostcardColors } from "@/lib/flagPalette";
import { TripPage } from "@/components/AccountsGate";

export const metadata: Metadata = { title: "Trip · whereabout", robots: { index: false } };

// One trip's dashboard, by ?id=<trip id>.
export default async function Trip() {
  if (!features.accounts) notFound();
  const countries = await listCountries();
  const postcardColors = await allPostcardColors(countries.map((c) => c.isoCode));
  return <TripPage countries={countries} postcardColors={postcardColors} />;
}
