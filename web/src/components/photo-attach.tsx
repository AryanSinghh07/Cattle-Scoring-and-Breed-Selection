"use client";

import { useEffect, useRef, useState } from "react";
import { CameraIcon } from "@/components/icons";
import type { Dictionary } from "@/i18n";
import { preparePhoto, type PreparedPhoto } from "@/lib/photos";
import { MAX_PHOTOS, PHOTO_TYPES, photoUrls } from "@/lib/tickets";

type T = Dictionary["tickets"];

/** "Add photos" for a help question or reply: camera or gallery, up to 3, shrunk on the phone (#99). */
export function PhotoPicker({ t, photos, onChange, disabled = false }: {
  t: T; photos: PreparedPhoto[]; onChange: (p: PreparedPhoto[]) => void; disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    setBusy(true);
    const room = MAX_PHOTOS - photos.length;
    const picked = [...files].slice(0, room);
    const ready: PreparedPhoto[] = [];
    for (const f of picked) {
      const p = await preparePhoto(f);
      if ((PHOTO_TYPES as readonly string[]).includes(p.blob.type)) ready.push(p);
      else { URL.revokeObjectURL(p.url); setError(t.photoType); }
    }
    if (files.length > room) setError(t.photoLimit.replace("{n}", String(MAX_PHOTOS)));
    onChange([...photos, ...ready]);
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  function remove(i: number) {
    URL.revokeObjectURL(photos[i].url);
    onChange(photos.filter((_, j) => j !== i));
    setError(null);
  }

  return (
    <div className="flex flex-col gap-2">
      {photos.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label={t.photos}>
          {photos.map((p, i) => (
            <li key={p.url} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- a local preview (blob: URL) */}
              <img src={p.url} alt={t.photoAlt.replace("{n}", String(i + 1))} className="h-20 w-20 rounded-xl border-2 border-line object-cover" />
              <button type="button" onClick={() => remove(i)} disabled={disabled} aria-label={t.removePhoto.replace("{n}", String(i + 1))}
                className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-ink text-[16px] font-bold text-white shadow">×</button>
            </li>
          ))}
        </ul>
      )}
      {photos.length < MAX_PHOTOS && (
        <button type="button" onClick={() => input.current?.click()} disabled={disabled || busy}
          className="flex min-h-12 items-center gap-2 self-start rounded-control border-2 border-line bg-surface px-4 font-bold hover:border-forest disabled:opacity-60">
          <CameraIcon size={20} /> {busy ? t.photoPreparing : t.addPhotos}
          <span className="text-[13px] font-semibold text-muted">{photos.length}/{MAX_PHOTOS}</span>
        </button>
      )}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => add(e.target.files)} data-testid="photo-input" />
      {error && <p role="alert" className="text-[14px] font-semibold text-thin">{error}</p>}
    </div>
  );
}

/** The photos of a message, as thumbnails that open full size. Links are signed and expire after an hour. */
export function MessagePhotos({ paths, t, align = "start" }: { paths: string[]; t: T; align?: "start" | "end" }) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const key = paths.join("|");
  useEffect(() => {
    if (!key) return;
    photoUrls(key.split("|")).then(setUrls, () => setUrls({}));
  }, [key]);
  if (paths.length === 0) return null;
  return (
    <ul className={`flex flex-wrap gap-2 ${align === "end" ? "justify-end" : ""}`} aria-label={t.photos}>
      {paths.map((p, i) => (
        <li key={p}>
          {urls[p] ? (
            <a href={urls[p]} target="_blank" rel="noopener noreferrer" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element -- private signed URL */}
              <img src={urls[p]} alt={t.photoAlt.replace("{n}", String(i + 1))} className="h-28 w-28 rounded-xl border-2 border-line object-cover hover:border-forest" />
            </a>
          ) : (
            <span className="block h-28 w-28 animate-pulse rounded-xl bg-[#e9e2d4]" aria-hidden />
          )}
        </li>
      ))}
    </ul>
  );
}
