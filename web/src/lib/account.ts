"use client";

import { disablePush } from "./push";
import { getSupabase } from "./supabase";

/** Days between "Delete my account" and the permanent deletion (#102). */
export const RECOVERY_DAYS = 30;

function db() {
  const sb = getSupabase();
  if (!sb) throw new Error("not configured");
  return sb;
}

/** When the account will be deleted for good, from when deletion was asked for. */
export const deletionDate = (requestedAt: string) => new Date(new Date(requestedAt).getTime() + RECOVERY_DAYS * 86_400_000);

/** When the user asked to delete their account, or null for an active account. */
export async function deletionRequestedAt(userId: string): Promise<string | null> {
  const { data, error } = await db().from("profiles").select("deletion_requested_at").eq("id", userId).maybeSingle();
  if (error) throw error;
  return (data?.deletion_requested_at as string | null) ?? null;
}

/**
 * Pause the account for 30 days (the caller then signs out). The password is
 * checked first, so someone holding an unlocked phone can't do it.
 */
export async function requestDeletion(email: string, password: string): Promise<"wrong-password" | "done"> {
  const sb = db();
  const check = await sb.auth.signInWithPassword({ email, password });
  if (check.error) return "wrong-password";
  await disablePush().catch(() => undefined); // this device first; the database removes the others
  const { error } = await sb.rpc("request_account_deletion");
  if (error) throw error;
  return "done";
}

export async function cancelDeletion(): Promise<void> {
  const { error } = await db().rpc("cancel_account_deletion");
  if (error) throw error;
}
