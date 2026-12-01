"use client";

import { useState } from "react";
import type { Points } from "@/lib/api";

const NEEDS_CHECK = 0.5;

/**
 * A stored photo with its saved body points drawn on top (read-only).
 * Points are in the photo's own pixels, so the overlay uses the photo's
 * natural size as its coordinate system.
 */
export function PointsPhoto({ url, alt, points }: { url: string; alt: string; points?: Points }) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const p = points ?? {};
  const tl = p.rib_top_left, br = p.rib_bottom_right;
  const r = size ? Math.max(size.w, size.h) * 0.009 : 0;

  return (
    <div className="relative overflow-hidden rounded-2xl bg-[#ddd3bf]">
      {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from storage */}
      <img src={url} alt={alt} className="block h-auto w-full"
        onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} />
      {size && (
        <svg viewBox={`0 0 ${size.w} ${size.h}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          {tl && br && (
            <rect x={Math.min(tl.x, br.x)} y={Math.min(tl.y, br.y)} width={Math.abs(br.x - tl.x)} height={Math.abs(br.y - tl.y)}
              fill="none" stroke="#f59e0b" strokeWidth={r * 0.5} strokeDasharray={`${r * 1.5} ${r}`} />
          )}
          {Object.entries(p).filter(([k]) => !k.startsWith("rib_")).map(([k, pt]) => (
            <circle key={k} cx={pt.x} cy={pt.y} r={r} stroke="#fff" strokeWidth={r * 0.45}
              fill={pt.confidence < NEEDS_CHECK ? "#f59e0b" : "#2f7d32"} />
          ))}
        </svg>
      )}
    </div>
  );
}
