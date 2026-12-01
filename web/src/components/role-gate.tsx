"use client";

import { useRole, type Role } from "@/lib/role";
import { useRequireSession } from "@/lib/session";

/**
 * Shows its children only to users with one of the allowed roles. This is for
 * the screen only: row-level security in the database (and the API's role
 * check) is what keeps the data private.
 */
export function RoleGate({ lang, next, allow, loading, notAllowed, children }: {
  lang: string; next: string; allow: Role[]; loading: string; notAllowed: string; children: React.ReactNode;
}) {
  const session = useRequireSession(lang, next);
  const role = useRole();
  if (!session || role === undefined) return <p className="text-muted">{loading}</p>;
  if (!role || !allow.includes(role)) return <p role="alert" className="rounded-card bg-surface p-5 font-semibold">{notAllowed}</p>;
  return <>{children}</>;
}
