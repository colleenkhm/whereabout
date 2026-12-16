import { supabase } from "./supabase";

// National public holidays from Nager.Date (public_holidays, anon-readable).
export interface Holiday {
  countryId: string;
  date: string; // yyyy-mm-dd
  name: string;
  localName: string;
}

// Every national holiday in the given years. Null on failure.
export async function fetchHolidays(countryIds: string[], fromYear: number, toYear: number): Promise<Holiday[] | null> {
  if (countryIds.length === 0) return [];
  const { data, error } = await supabase()
    .from("public_holidays")
    .select("country_id, date, name, local_name")
    .in("country_id", countryIds)
    .eq("is_national", true)
    .gte("date", `${fromYear}-01-01`)
    .lte("date", `${toYear}-12-31`)
    .order("date");
  if (error) return null;
  return (data ?? []).map((r) => ({
    countryId: r.country_id as string,
    date: r.date as string,
    name: r.name as string,
    localName: r.local_name as string,
  }));
}
