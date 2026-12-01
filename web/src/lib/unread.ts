"use client";

import { useEffect, useState } from "react";
import { useSession } from "./session";
import { unreadCount } from "./tickets";

/**
 * Number of the user's questions with a team reply they haven't opened yet.
 * Checked again on every page change (pass the current path), so the badge
 * clears after the user opens the reply.
 */
export function useUnreadReplies(pathname: string | null): number {
  const { session } = useSession();
  const userId = session?.user.id;
  const [state, setState] = useState<{ user: string; count: number } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    unreadCount(userId).then(
      (count) => !cancelled && setState({ user: userId, count }),
      () => undefined, // e.g. offline: just show no badge
    );
    return () => { cancelled = true; };
  }, [userId, pathname]);

  return userId && state?.user === userId ? state.count : 0;
}
