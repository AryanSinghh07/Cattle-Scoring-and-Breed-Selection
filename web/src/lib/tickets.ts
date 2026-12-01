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

export type Message = { id: string; from_staff: boolean; body: string; attachments: string[]; created_at: string };
const MESSAGE_FIELDS = "id, from_staff, body, attachments, created_at";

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
    db().from("ticket_messages").select(MESSAGE_FIELDS).eq("ticket_id", id).order("created_at"),
  ]);
  if (t.error) throw t.error;
  if (m.error) throw m.error;
  if (!t.data) return null;
  return { ticket: t.data as Ticket, messages: (m.data ?? []) as Message[] };
}

/** Raise a ticket with its first message; returns the new ticket's id. */
export async function createTicket(input: { category: Category; subject: string; body: string; analysisId: string | null; attachments?: string[] }): Promise<string> {
  const { data, error } = await db().rpc("create_ticket", {
    p_category: input.category,
    p_subject: input.subject.trim(),
    p_body: input.body.trim(),
    p_analysis_id: input.analysisId,
    p_attachments: input.attachments ?? [],
  });
  if (error) throw error;
  return data as string;
}

export async function reply(ticketId: string, body: string, attachments: string[] = []): Promise<Message> {
  const { data, error } = await db()
    .from("ticket_messages")
    .insert({ ticket_id: ticketId, body: body.trim(), attachments })
    .select(MESSAGE_FIELDS)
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

// ---------------------------------------------------------------------------
// Unread replies (nav badge)
// ---------------------------------------------------------------------------

/** How many of the user's tickets have a staff reply they haven't opened. */
export async function unreadCount(userId: string): Promise<number> {
  const { count, error } = await db()
    .from("tickets")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", userId)
    .eq("user_unread", true);
  if (error) throw error;
  return count ?? 0;
}

// ---------------------------------------------------------------------------
// Admins (row-level security lets only admins read others' tickets)
// ---------------------------------------------------------------------------

export type Owner = { full_name: string | null; phone: string | null; username: string | null };
export type AdminTicket = Ticket & { owner_id: string; sent_to_review_at: string | null; owner: Owner | null };
/** Admins can read an analysis only if its owner allowed photos (consent), so this may be null. */
export type LinkedAnalysis = { id: string; created_at: string; bcs_score: number | null; breed_slug: string | null; photo_consent: boolean };

const ADMIN_FIELDS = `${FIELDS}, owner_id, sent_to_review_at, owner:profiles(full_name, phone, username)`;

export async function adminList(filter: { status: Status | "all"; category: Category | "all" }): Promise<AdminTicket[]> {
  let q = db().from("tickets").select(ADMIN_FIELDS).order("last_message_at", { ascending: false }).limit(300);
  if (filter.status !== "all") q = q.eq("status", filter.status);
  if (filter.category !== "all") q = q.eq("category", filter.category);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as unknown as AdminTicket[];
}

export async function adminGet(id: string): Promise<{ ticket: AdminTicket; messages: Message[]; analysis: LinkedAnalysis | null } | null> {
  const [t, m] = await Promise.all([
    db().from("tickets").select(ADMIN_FIELDS).eq("id", id).maybeSingle(),
    db().from("ticket_messages").select(MESSAGE_FIELDS).eq("ticket_id", id).order("created_at"),
  ]);
  if (t.error) throw t.error;
  if (m.error) throw m.error;
  if (!t.data) return null;
  const ticket = t.data as unknown as AdminTicket;
  let analysis: LinkedAnalysis | null = null;
  if (ticket.analysis_id) {
    const a = await db().from("analyses").select("id, created_at, bcs_score, breed_slug, photo_consent").eq("id", ticket.analysis_id).maybeSingle();
    analysis = (a.data as LinkedAnalysis | null) ?? null;
  }
  return { ticket, messages: (m.data ?? []) as Message[], analysis };
}

/** Admins may set any status. */
export async function adminSetStatus(ticketId: string, status: Status): Promise<void> {
  const { error } = await db().from("tickets").update({ status }).eq("id", ticketId);
  if (error) throw error;
}

/** Put the ticket's analysis at the front of the review queue; returns when it was sent. */
export async function sendToReview(ticketId: string): Promise<string> {
  const at = new Date().toISOString();
  const { error } = await db().from("tickets").update({ sent_to_review_at: at }).eq("id", ticketId);
  if (error) throw error;
  return at;
}

// ---------------------------------------------------------------------------
// Photos (#99): private bucket "ticket-photos", <ticket owner>/<upload id>/<n>.<ext>
// ---------------------------------------------------------------------------

export const MAX_PHOTOS = 3;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const BUCKET = "ticket-photos";

/** Upload photos into the ticket owner's folder; returns their paths for the message. */
export async function uploadPhotos(ownerId: string, photos: { blob: Blob }[]): Promise<string[]> {
  if (photos.length === 0) return [];
  const batch = crypto.randomUUID();
  const paths: string[] = [];
  try {
    for (const [i, p] of photos.entries()) {
      const path = `${ownerId}/${batch}/${i}.${EXT[p.blob.type] ?? "jpg"}`;
      const { error } = await db().storage.from(BUCKET).upload(path, p.blob, { contentType: p.blob.type, upsert: false });
      if (error) throw error;
      paths.push(path);
    }
    return paths;
  } catch (e) {
    await removePhotos(paths);
    throw e;
  }
}

/** Best-effort clean-up after a failed send. */
export async function removePhotos(paths: string[]): Promise<void> {
  if (paths.length) await db().storage.from(BUCKET).remove(paths).catch(() => undefined);
}

/** Signed links (1 hour) for showing the photos. */
export async function photoUrls(paths: string[]): Promise<Record<string, string>> {
  const { data, error } = await db().storage.from(BUCKET).createSignedUrls(paths, 3600);
  if (error) throw error;
  const out: Record<string, string> = {};
  for (const d of data ?? []) if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  return out;
}
