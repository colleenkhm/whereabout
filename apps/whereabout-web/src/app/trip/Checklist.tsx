"use client";

import { useEffect, useState } from "react";
import { MdClose } from "react-icons/md";
import form from "@/components/country/ContributeForm.module.css";
import { track } from "@/lib/analytics";
import {
  addChecklistItem,
  CHECKLIST_TITLE_MAX,
  deleteChecklistItem,
  fetchChecklist,
  setChecklistDone,
  type ChecklistItem,
} from "@/lib/checklist";
import { formatDay } from "@/lib/tripDates";
import profile from "../account/Profile.module.css";
import styles from "./Trip.module.css";

// Owner-only pre-trip checklist. Changes apply right away; failures roll back.
export default function Checklist({ tripId }: { tripId: string }) {
  // undefined: loading; null: failed.
  const [items, setItems] = useState<ChecklistItem[] | null | undefined>(undefined);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetchChecklist(tripId).then((list) => live && setItems(list));
    return () => {
      live = false;
    };
  }, [tripId]);

  const done = items?.filter((i) => i.isDone).length ?? 0;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const t = title.trim();
    if (!t || busy || !items) return;
    setBusy(true);
    setError(null);
    const item = await addChecklistItem(tripId, t, due || null);
    setBusy(false);
    if (!item) return setError("Couldn't add that. Please try again.");
    track("checklist-add");
    setItems([...items, item]);
    setTitle("");
    setDue("");
  }

  async function toggle(item: ChecklistItem) {
    const flip = (on: boolean) => setItems((list) => list?.map((i) => (i.id === item.id ? { ...i, isDone: on } : i)));
    flip(!item.isDone);
    setError(null);
    if (!(await setChecklistDone(item.id, !item.isDone))) {
      flip(item.isDone);
      setError("Couldn't save that change. Please try again.");
    }
  }

  async function remove(item: ChecklistItem) {
    const before = items;
    setItems((list) => list?.filter((i) => i.id !== item.id));
    setError(null);
    if (!(await deleteChecklistItem(item.id))) {
      setItems(before);
      setError("Couldn't remove that. Please try again.");
    }
  }

  return (
    <section>
      <div className={profile.sectionHead}>
        <h2 className="tk-eyebrow">CHECKLIST</h2>
        {items && items.length > 0 && (
          <span className="tk-eyebrow">
            {done} OF {items.length} DONE
          </span>
        )}
      </div>

      {items === undefined ? (
        <p className="s-body">Loading…</p>
      ) : items === null ? (
        <p className="s-body error-text" role="alert">
          Couldn&apos;t load your checklist. Please refresh to try again.
        </p>
      ) : (
        <div className={styles.card}>
          {items.length > 0 ? (
            <ul className={styles.checklist}>
              {items.map((item) => (
                <li key={item.id} className={styles.checkItem}>
                  <label className={styles.checkLabel}>
                    <input type="checkbox" checked={item.isDone} onChange={() => toggle(item)} className={styles.checkbox} />
                    <span className={`s-body ${item.isDone ? styles.checkDone : ""}`}>{item.title}</span>
                  </label>
                  {item.dueDate && <span className="src-row">by {formatDay(item.dueDate)}</span>}
                  <button
                    type="button"
                    className={styles.removeItem}
                    onClick={() => remove(item)}
                    aria-label={`Remove ${item.title}`}
                  >
                    <MdClose size={16} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={`s-body ${profile.empty}`}>Only you can see this list. Passport, plug adapter, bank notice…</p>
          )}

          <form onSubmit={add} className={styles.addItem}>
            <input
              className={form.input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={CHECKLIST_TITLE_MAX}
              placeholder="Add a task"
              aria-label="New task"
            />
            <input
              type="date"
              className={form.input}
              value={due}
              onChange={(e) => setDue(e.target.value)}
              aria-label="Due date (optional)"
            />
            <button type="submit" className={`${form.submit} ${profile.small}`} disabled={!title.trim() || busy}>
              ADD
            </button>
          </form>
          {error && (
            <p className="src-row error-text" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
