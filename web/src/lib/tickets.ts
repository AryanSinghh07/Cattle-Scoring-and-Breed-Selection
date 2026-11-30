"use client";

import { getSupabase } from "./supabase";

/** Support tickets (#35). Row-level security limits users to their own tickets. */
export const CATEGORIES = ["wrong_score", "wrong_breed", "app_problem", "health", "feeding", "other"] as const;
export type Category = (typeof CATEGORIES)[number];
export type Status = "open" | "answered" | "closed";

export type Ticket = {
  id: string;
  category: Category;
  subject: string;
  analysis_id: string | null;
  status: Status;
  user_unread: boolean;
  last_message_at: string;
  created_at: string;
};

export type Message = { id: string; from_staff: boolean; body: string; created_at: string };

/** A saved analysis the user can attach to a ticket. */
export type AttachableAnalysis = { id: string; created_at: string; bcs_score: number | null; animal: { name: string | null; tag_id: string | null } | null };

export const SUBJECT_MIN = 3;
export const SUBJECT_MAX = 120;
export const BODY_MAX = 4000;

const FIELDS = "id, category, subject, analysis_id, status, user_unread, last_message_at, created_at";

function db() {
  const sb = getSupabase();
  if (!sb) throw new Error("not configured");
  return sb;
}

export const isCategory = (v: unknown): v is Category => typeof v === "string" && (CATEGORIES as readonly string[]).includes(v);

/** The user's own tickets, most recent activity first (admins can read all, so filter by owner). */
export async function listMine(userId: string): Promise<Ticket[]> {
  const { data, error } = await db().from("tickets").select(FIELDS).eq("owner_id", userId).order("last_message_at", { ascending: false }).limit(200);
  if (error) throw error;
  return (data ?? []) as Ticket[];
}

/** One ticket and its messages, oldest message first (null if not found or not yours). */
export async function getTicket(id: string): Promise<{ ticket: Ticket; messages: Message[] } | null> {
  const [t, m] = await Promise.all([
    db().from("tickets").select(FIELDS).eq("id", id).maybeSingle(),
    db().from("ticket_messages").select("id, from_staff, body, created_at").eq("ticket_id", id).order("created_at"),
  ]);
  if (t.error) throw t.error;
  if (m.error) throw m.error;
  if (!t.data) return null;
  return { ticket: t.data as Ticket, messages: (m.data ?? []) as Message[] };
}

/** Raise a ticket with its first message; returns the new ticket's id. */
export async function createTicket(input: { category: Category; subject: string; body: string; analysisId: string | null }): Promise<string> {
  const { data, error } = await db().rpc("create_ticket", {
    p_category: input.category,
    p_subject: input.subject.trim(),
    p_body: input.body.trim(),
    p_analysis_id: input.analysisId,
  });
  if (error) throw error;
  return data as string;
}

export async function reply(ticketId: string, body: string): Promise<Message> {
  const { data, error } = await db()
    .from("ticket_messages")
    .insert({ ticket_id: ticketId, body: body.trim() })
    .select("id, from_staff, body, created_at")
    .single();
  if (error) throw error;
  return data as Message;
}

/** Owners may close or reopen their ticket. */
export async function setStatus(ticketId: string, status: "open" | "closed"): Promise<void> {
  const { error } = await db().from("tickets").update({ status }).eq("id", ticketId);
  if (error) throw error;
}

export async function markRead(ticketId: string): Promise<void> {
  const { error } = await db().from("tickets").update({ user_unread: false }).eq("id", ticketId);
  if (error) throw error;
}

/** The user's own recent saved analyses, to attach one to a ticket (staff can read others', so filter by owner). */
export async function attachableAnalyses(userId: string): Promise<AttachableAnalysis[]> {
  const { data, error } = await db()
    .from("analyses")
    .select("id, created_at, bcs_score, animal:animals(name, tag_id)")
    .eq("owner_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw error;
  return (data ?? []) as unknown as AttachableAnalysis[];
}
