"use client";

import { useEffect, useState } from "react";
import { useSession } from "./session";
import { getSupabase } from "./supabase";

export type Role = "farmer" | "reviewer" | "admin";

/**
 * The signed-in user's role: undefined while loading, null when signed out.
 * Only for showing or hiding screens; the database's row-level security is what
 * actually protects the data.
 */
export function useRole(): Role | null | undefined {
  const { session } = useSession();
  const [role, setRole] = useState<{ user: string; role: Role } | null>(null);
  const userId = session?.user.id;

  useEffect(() => {
    const sb = getSupabase();
    if (!userId || !sb) return;
    let cancelled = false;
    sb.from("profiles").select("role").eq("id", userId).single().then(({ data }) => {
      if (!cancelled) setRole({ user: userId, role: ((data?.role as Role | undefined) ?? "farmer") });
    });
    return () => { cancelled = true; };
  }, [userId]);

  if (session === null) return null;
  if (!userId || role?.user !== userId) return undefined;
  return role.role;
}
