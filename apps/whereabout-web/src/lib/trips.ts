"use client";

import { useEffect, useState } from "react";
import { authClient } from "./auth";
import { croppedJpeg, fittedJpeg, signedUrl } from "./images";

// Trips (#96). Own rows via RLS; anyone's via get_profile_trips, which checks visibility.
export interface Trip {
  id: string;
  name: string | null;
  startDate: string; // yyyy-mm-dd
  endDate: string | null;
  photoPath: string | null;
  countryIds: string[];
}

// A country on a trip, in order. Arrival is optional; departure is the next arrival or the trip end.
export interface TripStop {
  countryId: string;
  arrivalDate: string | null;
}

// A gallery photo; separate from the postcard cover (photoPath).
export interface TripPhoto {
  id: string;
  path: string;
}

// One trip page (#11): the trip, its stops and whose it is, plus memories for past trips.
export interface TripDetail extends Trip {
  ownerId: string;
  ownerName: string | null;
  ownerTheme: string | null;
  stops: TripStop[];
  notes: string | null;
  photos: TripPhoto[];
}

export const TRIP_NOTES_MAX = 5000;
export const TRIP_PHOTOS_MAX = 60;

export interface TripDraft {
  name: string | null;
  startDate: string;
  endDate: string | null;
  stops: TripStop[];
}

export const TRIP_NAME_MAX = 80;

export async function fetchTrips(ownerId: string): Promise<Trip[] | null> {
  const { data, error } = await authClient().rpc("get_profile_trips", { p_id: ownerId });
  if (error) return null;
  return (data ?? []).map((r: Record<string, unknown>) => ({
    id: r.id as string,
    name: r.name as string | null,
    startDate: r.start_date as string,
    endDate: r.end_date as string | null,
    photoPath: r.photo_path as string | null,
    countryIds: r.country_ids as string[],
  }));
}

// undefined: missing or not visible (get_trip doesn't say which); null: failed.
export async function fetchTrip(id: string): Promise<TripDetail | null | undefined> {
  const { data, error } = await authClient().rpc("get_trip", { p_id: id });
  if (error) return null;
  const r = (data as Record<string, unknown>[] | null)?.[0];
  if (!r) return undefined;
  const stops = ((r.stops as Record<string, unknown>[]) ?? []).map((s) => ({
    countryId: s.country_id as string,
    arrivalDate: (s.arrival_date as string | null) ?? null,
  }));
  return {
    id: r.id as string,
    ownerId: r.owner_id as string,
    ownerName: r.owner_name as string | null,
    ownerTheme: r.owner_theme as string | null,
    name: r.name as string | null,
    startDate: r.start_date as string,
    endDate: r.end_date as string | null,
    photoPath: r.photo_path as string | null,
    countryIds: stops.map((s) => s.countryId),
    stops,
    notes: r.notes as string | null,
    photos: ((r.photos as Record<string, unknown>[]) ?? []).map((p) => ({ id: p.id as string, path: p.path as string })),
  };
}

export const tripHref = (id: string) => `/trip?id=${id}`;

const tripRow = (ownerId: string, d: TripDraft) => ({
  owner_id: ownerId,
  name: d.name,
  start_date: d.startDate,
  end_date: d.endDate,
});

// Stops are replaced wholesale, in the order given. Returns the trip id, or null.
export async function saveTrip(ownerId: string, draft: TripDraft, id?: string): Promise<string | null> {
  const db = authClient();
  let tripId = id;
  if (tripId) {
    const { error } = await db.from("trips").update(tripRow(ownerId, draft)).eq("id", tripId);
    if (error) return null;
    const { error: delError } = await db.from("trip_countries").delete().eq("trip_id", tripId);
    if (delError) return null;
  } else {
    const { data, error } = await db.from("trips").insert(tripRow(ownerId, draft)).select("id").single();
    if (error || !data) return null;
    tripId = data.id as string;
  }
  const rows = draft.stops.map((s, sort_order) => ({
    trip_id: tripId,
    country_id: s.countryId,
    arrival_date: s.arrivalDate,
    sort_order,
  }));
  const { error } = await db.from("trip_countries").insert(rows);
  return error ? null : tripId!;
}

// Gallery rows go with the trip (cascade); their files are removed here.
export async function deleteTrip(trip: TripDetail): Promise<boolean> {
  const db = authClient();
  const { error } = await db.from("trips").delete().eq("id", trip.id);
  if (error) return false;
  const files = [trip.photoPath, ...trip.photos.map((p) => p.path)].filter((p): p is string => !!p);
  if (files.length) await db.storage.from("trip-photos").remove(files);
  return true;
}

export async function saveTripNotes(tripId: string, notes: string | null): Promise<boolean> {
  const { error } = await authClient().from("trips").update({ notes }).eq("id", tripId);
  return !error;
}

const GALLERY_SIDE = 1600;
const BUCKET_MAX_BYTES = 1_048_576;

// Resizes, uploads, then records the row; the file is removed if the row fails.
export async function addTripPhoto(ownerId: string, tripId: string, file: File): Promise<TripPhoto | { error: string }> {
  const blob = await fittedJpeg(file, GALLERY_SIDE, BUCKET_MAX_BYTES);
  if (!blob) return { error: `Couldn't read ${file.name}. Try a JPEG or PNG.` };
  const path = `${ownerId}/${tripId}/gallery/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const db = authClient();
  const storage = db.storage.from("trip-photos");
  const { error } = await storage.upload(path, blob, { contentType: "image/jpeg" });
  if (error) return { error: `Couldn't upload ${file.name}. Please try again.` };
  const { data, error: rowError } = await db.from("trip_photos").insert({ trip_id: tripId, path }).select("id").single();
  if (rowError || !data) {
    await storage.remove([path]);
    return { error: `Couldn't save ${file.name}. Please try again.` };
  }
  return { id: data.id as string, path };
}

export async function deleteTripPhoto(photo: TripPhoto): Promise<boolean> {
  const db = authClient();
  const { error } = await db.from("trip_photos").delete().eq("id", photo.id);
  if (error) return false;
  await db.storage.from("trip-photos").remove([photo.path]);
  return true;
}

// Postcard shape, 3:2.
const PHOTO_W = 900;
const PHOTO_H = 600;

// Uploads, saves the path, and removes the old photo. Returns the new path, or an error message.
export async function uploadTripPhoto(
  ownerId: string,
  trip: Pick<Trip, "id" | "photoPath">,
  file: File,
): Promise<{ path: string } | { error: string }> {
  const blob = await croppedJpeg(file, PHOTO_W, PHOTO_H);
  if (!blob) return { error: "Couldn't read that image. Try a JPEG or PNG." };
  const path = `${ownerId}/${trip.id}/${Date.now()}.jpg`;
  const db = authClient();
  const storage = db.storage.from("trip-photos");
  const { error } = await storage.upload(path, blob, { contentType: "image/jpeg" });
  if (error) return { error: "Couldn't upload your photo. Please try again." };
  const { error: saveError } = await db.from("trips").update({ photo_path: path }).eq("id", trip.id);
  if (saveError) {
    await storage.remove([path]);
    return { error: "Couldn't save your photo. Please try again." };
  }
  if (trip.photoPath) await storage.remove([trip.photoPath]);
  return { path };
}

export async function removeTripPhoto(trip: Pick<Trip, "id" | "photoPath">): Promise<boolean> {
  if (!trip.photoPath) return true;
  const db = authClient();
  const { error } = await db.from("trips").update({ photo_path: null }).eq("id", trip.id);
  if (error) return false;
  await db.storage.from("trip-photos").remove([trip.photoPath]);
  return true;
}

export const tripPhotoUrl = (path: string) => signedUrl("trip-photos", path);

// Signed URL for a trip photo; null while loading or without one.
export function useTripPhotoUrl(path: string | null): string | null {
  const [url, setUrl] = useState<{ path: string; url: string } | null>(null);
  useEffect(() => {
    if (!path) return;
    let live = true;
    tripPhotoUrl(path).then((u) => live && u && setUrl({ path, url: u }));
    return () => {
      live = false;
    };
  }, [path]);
  return path && url?.path === path ? url.url : null;
}
