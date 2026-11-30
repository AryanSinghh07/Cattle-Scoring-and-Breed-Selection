import Image from "next/image";
import cowPhoto from "../../public/images/red-sindhi.jpg";

// Real output of the v2 detector on this photo (percent of width/height; orange = "please check").
const POINTS = [
  { x: 9.2, y: 23.2, check: false },
  { x: 52.8, y: 17.2, check: false },
  { x: 52.8, y: 61.5, check: false },
  { x: 88.5, y: 85.2, check: false },
  { x: 33.6, y: 77.2, check: true },
  { x: 33.6, y: 92.8, check: false },
  { x: 36.9, y: 31.6, check: true },
  { x: 52.8, y: 53.0, check: true },
];

/** The example side photo with the detector's body points and rib box drawn on it. */
export function ExamplePhoto({ alt, priority = false, sizes, className = "" }: {
  alt: string; priority?: boolean; sizes: string; className?: string;
}) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Image src={cowPhoto} alt={alt} priority={priority} placeholder="blur" className="block h-auto w-full" sizes={sizes} />
      <div aria-hidden="true" className="absolute left-[36.9%] top-[31.6%] h-[21.4%] w-[15.9%] rounded border-2 border-dashed border-check-dot" />
      {POINTS.map((p, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow md:h-4 md:w-4 ${p.check ? "bg-check-dot" : "bg-ok"}`}
          style={{ left: `${p.x}%`, top: `${p.y}%` }}
        />
      ))}
    </div>
  );
}
