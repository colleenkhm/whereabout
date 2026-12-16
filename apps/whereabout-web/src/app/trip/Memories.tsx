"use client";

import { useEffect, useRef, useState } from "react";
import { MdOutlinePhotoLibrary } from "react-icons/md";
import { FlagStamp } from "@/components/Stamp";
import form from "@/components/country/ContributeForm.module.css";
import type { SheetContent } from "@/components/country/PostageSheet";
import { track } from "@/lib/analytics";
import { signedUrls } from "@/lib/images";
import {
  addTripPhoto,
  deleteTripPhoto,
  saveTripNotes,
  TRIP_NOTES_MAX,
  TRIP_PHOTOS_MAX,
  type TripDetail,
  type TripPhoto,
} from "@/lib/trips";
import profile from "../account/Profile.module.css";
import styles from "./Trip.module.css";

// Past trips (#11): places, photos and notes.

// Skeleton until city pages (V2) exist to link places to.
export function TripPlaces({ countryIds, names }: { countryIds: string[]; names: Map<string, string> }) {
  return (
    <section>
      <h2 className={`tk-eyebrow ${profile.sectionHead}`}>PLACES</h2>
      <div className={styles.essentials}>
        {countryIds.map((iso) => (
          <article key={iso} className={styles.card}>
            <header className={styles.cardHead}>
              <FlagStamp isoCode={iso} size="sm" />
              <h3 className={styles.cardTitle}>{names.get(iso) ?? iso}</h3>
            </header>
            <p className={`src-row ${styles.placeholder}`}>Cities and places from this trip are coming soon.</p>
          </article>
        ))}
      </div>
    </section>
  );
}

type OpenSheet = (s: Omit<SheetContent, "colors">) => void;

export function TripPhotos({
  trip,
  own,
  openSheet,
  closeSheet,
}: {
  trip: TripDetail;
  own: boolean;
  openSheet: OpenSheet;
  closeSheet: () => void;
}) {
  const [photos, setPhotos] = useState<TripPhoto[]>(trip.photos);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // Sign any paths we don't have a URL for yet.
  const missing = photos.filter((p) => !urls[p.path]).map((p) => p.path);
  const missingKey = missing.join("|");
  useEffect(() => {
    if (!missingKey) return;
    let live = true;
    signedUrls("trip-photos", missingKey.split("|")).then((got) => live && setUrls((u) => ({ ...u, ...got })));
    return () => {
      live = false;
    };
  }, [missingKey]);

  if (!own && photos.length === 0) return null;
  const room = TRIP_PHOTOS_MAX - photos.length;

  async function upload(files: File[]) {
    if (files.length === 0) return;
    const batch = files.slice(0, room);
    setError(files.length > room ? `Only ${TRIP_PHOTOS_MAX} photos fit on a trip; added the first ${room}.` : null);
    const failures: string[] = [];
    for (const [i, file] of batch.entries()) {
      setUploading(batch.length - i);
      const result = await addTripPhoto(trip.ownerId, trip.id, file);
      if ("error" in result) failures.push(result.error);
      else setPhotos((list) => [...list, result]);
    }
    setUploading(0);
    if (batch.length > failures.length) track("trip-photos-add", { count: batch.length - failures.length });
    if (failures.length) setError(failures.join(" "));
  }

  const view = (photo: TripPhoto) =>
    openSheet({
      title: "Trip photo",
      icon: MdOutlinePhotoLibrary,
      body: (
        <div className={profile.sheetBody}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urls[photo.path]} alt="" className={styles.photoLarge} />
          {own && (
            <div>
              <button
                type="button"
                className={profile.textButton}
                onClick={async () => {
                  closeSheet();
                  if (await deleteTripPhoto(photo)) setPhotos((list) => list.filter((p) => p.id !== photo.id));
                  else setError("Couldn't delete that photo. Please try again.");
                }}
              >
                DELETE PHOTO
              </button>
            </div>
          )}
        </div>
      ),
    });

  return (
    <section>
      <div className={profile.sectionHead}>
        <h2 className="tk-eyebrow">PHOTOS</h2>
        {photos.length > 0 && <span className="tk-eyebrow">{photos.length}</span>}
      </div>
      <ul className={styles.gallery}>
        {photos.map((p) => (
          <li key={p.id}>
            <button type="button" className={styles.thumb} onClick={() => urls[p.path] && view(p)} aria-label="Open photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {urls[p.path] && <img src={urls[p.path]} alt="" loading="lazy" />}
            </button>
          </li>
        ))}
        {own && room > 0 && (
          <li>
            <button
              type="button"
              className={`${styles.thumb} ${styles.addThumb}`}
              disabled={uploading > 0}
              onClick={() => input.current?.click()}
            >
              {uploading > 0 ? `UPLOADING ${uploading}…` : "+ ADD PHOTOS"}
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          upload([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      {error && (
        <p className={`src-row error-text ${styles.hint}`} role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

export function TripNotes({ trip, own }: { trip: TripDetail; own: boolean }) {
  const [saved, setSaved] = useState(trip.notes ?? "");
  const [text, setText] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  if (!own) {
    if (!saved) return null;
    return (
      <section>
        <h2 className={`tk-eyebrow ${profile.sectionHead}`}>NOTES</h2>
        <div className={styles.card}>
          <p className={`s-body ${styles.notes}`}>{saved}</p>
        </div>
      </section>
    );
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const value = text.trim();
    const ok = await saveTripNotes(trip.id, value || null);
    setBusy(false);
    if (!ok) return setStatus({ ok: false, message: "Couldn't save your notes. Please try again." });
    track("trip-notes-save");
    setSaved(value);
    setText(value);
    setStatus({ ok: true, message: "Saved." });
  }

  return (
    <section>
      <h2 className={`tk-eyebrow ${profile.sectionHead}`}>NOTES</h2>
      <form onSubmit={save} className={styles.card}>
        <textarea
          className={`${form.input} ${styles.notesInput}`}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setStatus(null);
          }}
          maxLength={TRIP_NOTES_MAX}
          rows={6}
          placeholder="What do you want to remember? Anyone who can see your profile can read these."
          aria-label="Trip notes"
        />
        <div className={styles.notesActions}>
          <button type="submit" className={`${form.submit} ${profile.small}`} disabled={busy || text.trim() === saved}>
            {busy ? "SAVING…" : "SAVE NOTES"}
          </button>
          {status && (
            <span className={`src-row ${status.ok ? "" : "error-text"}`} role={status.ok ? "status" : "alert"}>
              {status.message}
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
