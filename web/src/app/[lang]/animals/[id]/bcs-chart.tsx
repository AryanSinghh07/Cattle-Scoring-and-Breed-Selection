"use client";

import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n";
import { formatDate, IDEAL } from "@/lib/bcs";

type T = Dictionary["animals"];
export type ChartPoint = { id: string; date: string; score: number; label: string };

const H = 220;
const PAD = { top: 12, right: 16, bottom: 28, left: 30 };
const Y_TICKS = [1, 2, 3, 4, 5];

/**
 * Body condition over time: one series, so one colour and no legend (the title names it).
 * Dates are placed on a real time axis; the ideal band (3–4) is shaded behind the line.
 * Hover or focus a point for its date and score; the history list below is the table view.
 */
export function BcsChart({ points, lang, t }: { points: ChartPoint[]; lang: string; t: T }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const data = [...points].sort((a, b) => a.date.localeCompare(b.date));
  const times = data.map((p) => new Date(p.date).getTime());
  const t0 = Math.min(...times);
  const t1 = Math.max(...times);
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = H - PAD.top - PAD.bottom;
  const x = (time: number) => PAD.left + (t1 === t0 ? plotW / 2 : ((time - t0) / (t1 - t0)) * plotW);
  const y = (score: number) => PAD.top + ((5 - score) / 4) * plotH;
  const path = data.map((p, i) => `${i ? "L" : "M"}${x(times[i]).toFixed(1)},${y(p.score).toFixed(1)}`).join(" ");
  const shown = active != null ? data[active] : null;

  return (
    <div ref={wrap} className="relative w-full">
      {width > 0 && (
        <svg width={width} height={H} role="img"
          aria-label={t.chartLabel.replace("{first}", formatDate(data[0].date, lang)).replace("{last}", formatDate(data[data.length - 1].date, lang))}>
          {/* ideal band */}
          <rect x={PAD.left} y={y(IDEAL[1])} width={plotW} height={y(IDEAL[0]) - y(IDEAL[1])} className="fill-forest-soft" />
          {/* recessive grid + y labels */}
          {Y_TICKS.map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={PAD.left + plotW} y1={y(v)} y2={y(v)} className="stroke-line" strokeWidth={1} />
              <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end" className="fill-muted text-[12px] tabular-nums">{v}</text>
            </g>
          ))}
          {/* x labels: first and last date only */}
          <text x={x(t0)} y={H - 8} textAnchor={data.length > 1 ? "start" : "middle"} className="fill-muted text-[12px]">{formatDate(data[0].date, lang)}</text>
          {data.length > 1 && (
            <text x={x(t1)} y={H - 8} textAnchor="end" className="fill-muted text-[12px]">{formatDate(data[data.length - 1].date, lang)}</text>
          )}
          {shown && active != null && (
            <line x1={x(times[active])} x2={x(times[active])} y1={PAD.top} y2={PAD.top + plotH} className="stroke-muted" strokeWidth={1} strokeDasharray="3 3" />
          )}
          {data.length > 1 && <path d={path} fill="none" className="stroke-forest" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
          {data.map((p, i) => (
            <g key={p.id} tabIndex={0} role="button" aria-label={`${formatDate(p.date, lang)}: ${p.score} ${p.label}`}
              onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)} onBlur={() => setActive(null)} className="cursor-default outline-none">
              <circle cx={x(times[i])} cy={y(p.score)} r={14} fill="transparent" />
              <circle cx={x(times[i])} cy={y(p.score)} r={active === i ? 6.5 : 5} className="fill-forest stroke-surface" strokeWidth={2} />
            </g>
          ))}
        </svg>
      )}
      {/* outside the plot so it never sits on a data point */}
      <p className="mt-1 flex items-center gap-2 pl-[30px] text-[13px] text-muted">
        <span aria-hidden="true" className="inline-block h-3 w-5 rounded-sm bg-forest-soft" />
        {t.chartIdeal} ({IDEAL[0]}–{IDEAL[1]})
      </p>
      {shown && active != null && (
        <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-2.5 py-1.5 text-[13px] whitespace-nowrap text-white shadow-lg"
          style={{ left: Math.min(Math.max(x(times[active]), 70), width - 70), top: y(shown.score) - 12 }}>
          <div className="font-semibold">{formatDate(shown.date, lang)}</div>
          <div className="tabular-nums">{shown.score} · {shown.label}</div>
        </div>
      )}
    </div>
  );
}
