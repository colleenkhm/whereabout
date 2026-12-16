"use client";

import { authClient } from "./auth";

// Pre-trip checklist (#11). Owner only, via RLS.
export interface ChecklistItem {
  id: string;
  title: string;
  isDone: boolean;
  dueDate: string | null; // yyyy-mm-dd
}

export const CHECKLIST_TITLE_MAX = 120;

const toItem = (r: Record<string, unknown>): ChecklistItem => ({
  id: r.id as string,
  title: r.title as string,
  isDone: r.is_done as boolean,
  dueDate: r.due_date as string | null,
});

export async function fetchChecklist(tripId: string): Promise<ChecklistItem[] | null> {
  const { data, error } = await authClient()
    .from("checklist_items")
    .select("id, title, is_done, due_date")
    .eq("trip_id", tripId)
    .order("created_at");
  return error ? null : (data ?? []).map(toItem);
}

export async function addChecklistItem(tripId: string, title: string, dueDate: string | null): Promise<ChecklistItem | null> {
  const { data, error } = await authClient()
    .from("checklist_items")
    .insert({ trip_id: tripId, title, due_date: dueDate })
    .select("id, title, is_done, due_date")
    .single();
  return error || !data ? null : toItem(data);
}

export async function setChecklistDone(id: string, isDone: boolean): Promise<boolean> {
  const { error } = await authClient().from("checklist_items").update({ is_done: isDone }).eq("id", id);
  return !error;
}

export async function deleteChecklistItem(id: string): Promise<boolean> {
  const { error } = await authClient().from("checklist_items").delete().eq("id", id);
  return !error;
}
