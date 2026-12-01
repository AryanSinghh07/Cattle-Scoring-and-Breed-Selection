import Image from "next/image";
import cowPhoto from "../../public/images/example-cow.jpg";

/** "Sindhi 01.JPG" by Pavanaja, Wikimedia Commons, CC BY-SA 3.0 (resized to 1600 px). */
const CREDIT = {
  author: "Pavanaja",
  page: "https://commons.wikimedia.org/wiki/File:Sindhi_01.JPG",
  license: "CC BY-SA 3.0",
  licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
};

// Real output of the detector on this photo (% of width/height; orange = "please check"). (#89)
const POINTS = [
  { x: 28, y: 44.4, check: true }, // nose
  { x: 61.8, y: 19.9, check: false }, // back
  { x: 61.8, y: 53.7, check: false }, // belly
  { x: 89.5, y: 69, check: true }, // tail
  { x: 52, y: 66.1, check: true }, // knee
  { x: 52, y: 78.5, check: false }, // hoof
  { x: 49.4, y: 30.4, check: false }, // rib_top_left
  { x: 61.8, y: 47.1, check: false }, // rib_bottom_right
];
const RIB_BOX = { left: 49.4, top: 30.4, width: 12.4, height: 16.7 };

/** The example side photo with the detector's body points and rib box drawn on it. */
export function ExamplePhoto({ alt, priority = false, sizes, className = "" }: {
  alt: string; priority?: boolean; sizes: string; className?: string;
}) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Image src={cowPhoto} alt={alt} priority={priority} placeholder="blur" className="block h-auto w-full" sizes={sizes} />
      <div aria-hidden="true" className="absolute rounded border-2 border-dashed border-check-dot"
        style={{ left: `${RIB_BOX.left}%`, top: `${RIB_BOX.top}%`, width: `${RIB_BOX.width}%`, height: `${RIB_BOX.height}%` }} />
      {POINTS.map((p, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow md:h-4 md:w-4 ${p.check ? "bg-check-dot" : "bg-ok"}`}
          style={{ left: `${p.x}%`, top: `${p.y}%` }}
        />
      ))}
      <a href={CREDIT.page} target="_blank" rel="noopener noreferrer"
        className="absolute bottom-1.5 right-1.5 rounded bg-black/55 px-1.5 py-0.5 text-[11px] leading-tight text-white no-underline hover:bg-black/70">
        Photo: {CREDIT.author} · {CREDIT.license}
      </a>
    </div>
  );
}
