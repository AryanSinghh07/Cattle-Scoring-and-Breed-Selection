import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExamplePhoto } from "@/components/example-photo";
import { CameraIcon, CheckIcon, MarkerIcon, XIcon } from "@/components/icons";
import { getDictionary, hasLocale, locales, type Dictionary } from "@/i18n";

type T = Dictionary["guide"];

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/guide">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = (await getDictionary(lang)).guide;
  return { title: t.title, description: t.intro };
}

/** Top-down sketch: where to stand for each photo, and where the marker goes. */
function StandDiagram({ t }: { t: T }) {
  const camera = (x: number, y: number, rotate: number) => (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect x="-15" y="-10" width="30" height="20" rx="4" className="fill-forest" />
      <circle r="6" className="fill-ground" />
      <circle r="3" className="fill-forest" />
    </g>
  );
  return (
    <svg viewBox="0 0 360 270" role="img" aria-label={t.diagramAlt} className="h-auto w-full">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" className="fill-muted" />
        </marker>
      </defs>
      {/* animal from above: body, head, ears, tail */}
      <ellipse cx="190" cy="95" rx="78" ry="34" className="fill-soil-soft stroke-soil" strokeWidth="2" />
      <ellipse cx="282" cy="95" rx="20" ry="14" className="fill-soil-soft stroke-soil" strokeWidth="2" />
      <path d="M276 82l-6-12M276 108l-6 12" className="stroke-soil" strokeWidth="3" strokeLinecap="round" />
      <path d="M112 95c-14 0-20 6-28 14" className="stroke-soil" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* top view: from above the back */}
      <circle cx="190" cy="95" r="18" className="fill-none stroke-forest" strokeWidth="2" strokeDasharray="4 4" />
      <text x="190" y="52" textAnchor="middle" className="fill-forest text-[11px] font-bold">{t.mapTop}</text>
      {/* marker beside the animal, at the same distance from the camera */}
      <rect x="290" y="130" width="22" height="6" className="fill-ink" />
      <text x="301" y="152" textAnchor="middle" className="fill-ink text-[11px] font-bold">{t.mapMarker}</text>
      {/* side camera */}
      <line x1="190" y1="222" x2="190" y2="140" className="stroke-muted" strokeWidth="2" strokeDasharray="5 4" markerEnd="url(#arrow)" />
      {camera(190, 236, 0)}
      <text x="190" y="264" textAnchor="middle" className="fill-ink text-[12px] font-extrabold">{t.mapSide} · {t.mapRequired}</text>
      {/* back camera, behind the tail */}
      <line x1="44" y1="95" x2="100" y2="95" className="stroke-muted" strokeWidth="2" strokeDasharray="5 4" markerEnd="url(#arrow)" />
      {camera(28, 95, 90)}
      <text x="28" y="128" textAnchor="middle" className="fill-ink text-[11px] font-bold">{t.mapBack}</text>
      <text x="28" y="142" textAnchor="middle" className="fill-muted text-[10px]">{t.mapOptional}</text>
    </svg>
  );
}

function Checklist({ items, bad = false }: { items: string[]; bad?: boolean }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5 text-base leading-snug">
          {bad ? <XIcon size={20} className="mt-0.5 shrink-0 text-[#b91c1c]" /> : <CheckIcon size={20} className="mt-0.5 shrink-0 text-forest" />}
          {item}
        </li>
      ))}
    </ul>
  );
}

const card = "flex flex-col gap-3 rounded-card bg-surface p-5 md:p-6";
const step = "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-[15px] font-extrabold text-white";

export default async function GuidePage({ params }: PageProps<"/[lang]/guide">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = (await getDictionary(lang)).guide;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 md:gap-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-extrabold md:text-4xl">{t.title}</h1>
        <p className="max-w-3xl text-base text-muted md:text-lg">{t.intro}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href={`/${lang}/analyze`} className="flex min-h-12 items-center justify-center gap-2 rounded-control bg-forest px-6 text-base font-bold text-white no-underline hover:bg-forest-dark">
            <CameraIcon size={20} />
            {t.ctaAnalyze}
          </Link>
          <Link href={`/${lang}/marker`} className="flex min-h-12 items-center justify-center gap-2 rounded-control border-2 border-line bg-surface px-6 text-base font-bold text-ink no-underline hover:border-forest">
            <MarkerIcon size={20} />
            {t.ctaMarker}
          </Link>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-[1fr_1.3fr]">
        <section className={card} aria-labelledby="need">
          <h2 id="need" className="text-xl font-extrabold">{t.needTitle}</h2>
          <Checklist items={[t.need1, t.need2, t.need3, t.need4]} />
        </section>
        <section className={card} aria-labelledby="map">
          <h2 id="map" className="text-xl font-extrabold">{t.mapTitle}</h2>
          <p className="text-[15px] text-muted">{t.mapText}</p>
          <StandDiagram t={t} />
        </section>
      </div>

      <section className={`${card} md:grid md:grid-cols-[1.1fr_1fr] md:items-start md:gap-6`} aria-labelledby="side">
        <figure className="flex flex-col gap-2">
          <ExamplePhoto alt={t.exampleAlt} sizes="(min-width: 768px) 50vw, 100vw" className="rounded-2xl" />
          <figcaption className="text-[14px] text-muted">{t.exampleCaption}</figcaption>
        </figure>
        <div className="flex flex-col gap-3">
          <h2 id="side" className="flex items-center gap-2.5 text-xl font-extrabold"><span className={step}>1</span>{t.sideTitle}</h2>
          <Checklist items={[t.side1, t.side2, t.side3, t.side4, t.side5, t.side6]} />
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className={card} aria-labelledby="marker">
          <h2 id="marker" className="flex items-center gap-2.5 text-xl font-extrabold"><span className={step}>2</span>{t.markerTitle}</h2>
          <Checklist items={[t.marker1, t.marker2, t.marker3, t.marker4, t.marker5]} />
          <Link href={`/${lang}/marker`} className="flex min-h-11 items-center gap-2 self-start font-bold text-forest">
            <MarkerIcon size={20} />
            {t.ctaMarker}
          </Link>
        </section>
        <section className={card} aria-labelledby="extra">
          <h2 id="extra" className="flex items-center gap-2.5 text-xl font-extrabold"><span className={step}>3</span>{t.extraTitle}</h2>
          <p className="text-[15px] text-muted">{t.extraText}</p>
          <Checklist items={[t.back1, t.top1]} />
        </section>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className={card} aria-labelledby="points">
          <h2 id="points" className="flex items-center gap-2.5 text-xl font-extrabold"><span className={step}>4</span>{t.pointsTitle}</h2>
          <ul className="flex flex-col gap-2.5 text-base leading-snug">
            <li className="flex items-start gap-2.5">
              <span aria-hidden="true" className="mt-1 flex shrink-0 gap-1">
                <span className="h-4 w-4 rounded-full border-[3px] border-white bg-ok shadow" />
                <span className="h-4 w-4 rounded-full border-[3px] border-white bg-check-dot shadow" />
              </span>
              {t.points1}
            </li>
            <li className="flex gap-2.5"><CheckIcon size={20} className="mt-0.5 shrink-0 text-forest" />{t.points2}</li>
            <li className="flex items-start gap-2.5">
              <span aria-hidden="true" className="mt-1 h-4 w-5 shrink-0 rounded border-2 border-dashed border-check-dot" />
              {t.points3}
            </li>
          </ul>
        </section>
        <section className={card} aria-labelledby="mistakes">
          <h2 id="mistakes" className="text-xl font-extrabold">{t.mistakesTitle}</h2>
          <Checklist bad items={[t.m1, t.m2, t.m3, t.m4, t.m5, t.m6]} />
        </section>
      </div>

      <Link href={`/${lang}/analyze`} className="flex min-h-14 items-center justify-center gap-2.5 rounded-control bg-forest px-6 text-lg font-bold text-white no-underline hover:bg-forest-dark sm:self-center sm:px-10">
        <CameraIcon size={22} />
        {t.ctaAnalyze}
      </Link>
    </div>
  );
}
