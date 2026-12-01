"use client";

import { useRole } from "@/lib/role";
import { useRequireSession } from "@/lib/session";

/**
 * Shows its children only to admins. This is for the screen only: row-level
 * security in the database is what keeps other users' tickets private.
 */
export function AdminGate({ lang, next, loading, notAllowed, children }: {
  lang: string; next: string; loading: string; notAllowed: string; children: React.ReactNode;
}) {
  const session = useRequireSession(lang, next);
  const role = useRole();
  if (!session || role === undefined) return <p className="text-muted">{loading}</p>;
  if (role !== "admin") return <p role="alert" className="rounded-card bg-surface p-5 font-semibold">{notAllowed}</p>;
  return <>{children}</>;
}
