import Image from "next/image";

/** The Gopalan AI cow-head logo (decorative: the app name is always shown beside it). */
export function Logo({ size = 40, className = "" }: { size?: number; className?: string }) {
  return <Image src="/brand/gopalan-logo.png" alt="" width={size} height={size} priority className={className} />;
}
