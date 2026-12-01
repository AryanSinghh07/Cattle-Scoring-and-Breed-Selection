import Image from "next/image";
import { CowIcon } from "@/components/icons";
import { photoSrc, type BreedGuide, type Milk, type Purpose } from "@/lib/breed-guide";
import type { Dictionary } from "@/i18n";

type T = Dictionary["breeds"];

const fmt = (n: number, lang: string) => n.toLocaleString(lang === "hi" ? "hi-IN" : "en-IN");

/** "1,752 kg", "about 220 kg" */
export function milkText(m: Milk, t: T, lang: string) {
  const kg = t.kg.replace("{n}", fmt(m.avg, lang));
  return m.approx ? t.about.replace("{n}", kg) : kg;
}

export const rangeText = (m: Milk, t: T, lang: string) =>
  m.min != null && m.max != null ? t.range.replace("{min}", fmt(m.min, lang)).replace("{max}", fmt(m.max, lang)) : null;

/** "4.6% (3.9–5.1%)", "4.6%", or just the range when the source gives no average. */
export function fatText(m: Milk, t: T) {
  const range = m.fatMin != null && m.fatMax != null ? t.fatRange.replace("{min}", String(m.fatMin)).replace("{max}", String(m.fatMax)) : null;
  if (m.fat == null) return range;
  return range ? `${m.fat}% (${range})` : `${m.fat}%`;
}

const PURPOSE_STYLE: Record<Purpose, string> = {
  milk: "bg-forest-soft text-forest-dark",
  dual: "bg-soil-soft text-soil",
  draught: "bg-[#e3ecf5] text-[#1e4e79]",
};

export function PurposeChip({ purpose, t }: { purpose: Purpose; t: T }) {
  const label = { milk: t.purposeMilk, dual: t.purposeDual, draught: t.purposeDraught }[purpose];
  return <span className={`rounded-full px-3 py-0.5 text-[13px] font-bold ${PURPOSE_STYLE[purpose]}`}>{label}</span>;
}

/** The breed photo, or a plain placeholder when no free-to-use photo exists. */
export function BreedPhoto({ breed, lang, t, sizes, priority = false, className = "" }: {
  breed: BreedGuide; lang: string; t: T; sizes: string; priority?: boolean; className?: string;
}) {
  const name = lang === "hi" ? breed.hi : breed.en;
  return (
    <div className={`relative aspect-3/2 overflow-hidden bg-[#ddd3bf] ${className}`}>
      {breed.photo ? (
        <Image src={photoSrc(breed.slug)} alt={name} fill sizes={sizes} className="object-cover"
          {...(priority ? { preload: true, loading: "eager" as const, fetchPriority: "high" as const } : {})} />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-2 bg-linear-to-br from-soil-soft to-[#e9dfcc] p-4 text-center text-soil">
          <CowIcon size={44} />
          <span className="text-[13px] font-semibold">{t.noPhoto}</span>
        </div>
      )}
    </div>
  );
}
