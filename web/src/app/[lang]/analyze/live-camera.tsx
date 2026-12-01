"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CameraIcon, XIcon } from "@/components/icons";
import type { Dictionary } from "@/i18n";
import type { View } from "@/lib/api";

type T = Dictionary["analyze"];

/** Can this browser open a live camera? (secure context + getUserMedia) */
export function useCameraSupported() {
  return useSyncExternalStore(
    () => () => {},
    () => typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && window.isSecureContext,
    () => false,
  );
}

type Phase = "starting" | "live" | "captured" | "error";

/** Guide frame per view, in % of the visible picture: where the animal (and marker) should be. */
const GUIDE: Record<View, { box: [number, number, number, number]; marker?: [number, number] }> = {
  side: { box: [6, 22, 82, 58], marker: [90, 62] }, // animal side-on, marker standing beside it
  top: { box: [32, 8, 36, 84] },                    // the back seen from above, shoulders to tail
  back: { box: [24, 14, 52, 74], marker: [82, 62] }, // straight from behind, both hip bones
};

/**
 * Full-screen live viewfinder with a framing guide. Calls onCapture with a
 * JPEG file of the full camera frame, which then goes through the normal
 * photo preparation and analysis.
 */
export function LiveCamera({ view, label, t, onCapture, onClose }: {
  view: View; label: string; t: T; onCapture: (file: File) => void; onClose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [phase, setPhase] = useState<Phase>("starting");
  const [error, setError] = useState("");
  const [cameras, setCameras] = useState(1);
  const [torch, setTorch] = useState<{ supported: boolean; on: boolean }>({ supported: false, on: false });
  const [shot, setShot] = useState<{ file: File; url: string } | null>(null);
  /** Where the camera picture sits on screen (it is shown whole, so the guide matches the photo exactly). */
  const [frame, setFrame] = useState<{ left: number; top: number; width: number; height: number; portrait: boolean } | null>(null);
  const area = useRef<HTMLDivElement>(null);

  function measure() {
    const el = video.current, box = area.current;
    if (!el || !box || !el.videoWidth) return;
    const cw = box.clientWidth, ch = box.clientHeight;
    const scale = Math.min(cw / el.videoWidth, ch / el.videoHeight);
    const width = el.videoWidth * scale, height = el.videoHeight * scale;
    setFrame({ left: (cw - width) / 2, top: (ch - height) / 2, width, height, portrait: el.videoHeight > el.videoWidth });
  }

  useEffect(() => {
    const box = area.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(box);
    return () => ro.disconnect();
  }, []);
  const shutter = useRef<HTMLButtonElement>(null);

  // start (or restart) the camera; always release it when leaving
  useEffect(() => {
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } } })
      .then(async (s) => {
        if (cancelled) { s.getTracks().forEach((tr) => tr.stop()); return; }
        stream.current = s;
        const el = video.current;
        if (el) { el.srcObject = s; await el.play().catch(() => undefined); }
        const track = s.getVideoTracks()[0];
        const caps = (track?.getCapabilities?.() ?? {}) as MediaTrackCapabilities & { torch?: boolean };
        setTorch({ supported: !!caps.torch, on: false });
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        setCameras(devices.filter((d) => d.kind === "videoinput").length || 1);
        setPhase("live");
        shutter.current?.focus();
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const name = e instanceof DOMException ? e.name : "";
        setError(name === "NotAllowedError" || name === "SecurityError" ? t.cameraDenied
          : name === "NotFoundError" || name === "OverconstrainedError" ? t.cameraNone : t.cameraError);
        setPhase("error");
      });
    return () => {
      cancelled = true;
      stream.current?.getTracks().forEach((tr) => tr.stop());
      stream.current = null;
    };
  }, [facing, t]);

  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; };
  }, [onClose]);

  function capture() {
    const el = video.current;
    if (!el || !el.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = el.videoWidth;
    canvas.height = el.videoHeight;
    canvas.getContext("2d")!.drawImage(el, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `${view}-camera.jpg`, { type: "image/jpeg" });
      setShot({ file, url: URL.createObjectURL(blob) });
      setPhase("captured");
    }, "image/jpeg", 0.92);
  }

  async function toggleTorch() {
    const track = stream.current?.getVideoTracks()[0];
    if (!track) return;
    const on = !torch.on;
    try {
      await track.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] });
      setTorch({ supported: true, on });
    } catch {
      setTorch({ supported: false, on: false });
    }
  }

  const g = GUIDE[view];
  const tip = view === "side" ? t.guideSide : view === "top" ? t.guideTop : t.guideBack;
  const control = "flex min-h-12 items-center justify-center rounded-full bg-black/55 px-4 text-[15px] font-bold text-white backdrop-blur hover:bg-black/70 disabled:opacity-50";

  return (
    <div role="dialog" aria-modal="true" aria-label={t.cameraTitle.replace("{view}", label)} className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div ref={area} className="relative flex-1 overflow-hidden">
        <video ref={video} playsInline muted autoPlay aria-label={t.cameraTitle.replace("{view}", label)}
          onLoadedMetadata={measure} onResize={measure}
          className={`absolute inset-0 h-full w-full object-contain ${phase === "captured" ? "invisible" : ""} ${facing === "user" ? "-scale-x-100" : ""}`} />

        {phase === "captured" && shot && (
          // eslint-disable-next-line @next/next/no-img-element -- local preview of the shot
          <img src={shot.url} alt={t.cameraTitle.replace("{view}", label)} className="absolute inset-0 h-full w-full object-contain" />
        )}

        {phase === "live" && frame && (
          <div className="pointer-events-none absolute" style={{ left: frame.left, top: frame.top, width: frame.width, height: frame.height }}>
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <rect x={g.box[0]} y={g.box[1]} width={g.box[2]} height={g.box[3]} rx="2" fill="none" stroke="#fff" strokeOpacity="0.9"
              strokeDasharray="2.5 1.5" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 3 }} />
            {view === "side" && (
              <line x1={g.box[0]} y1={g.box[1] + g.box[3]} x2={g.box[0] + g.box[2]} y2={g.box[1] + g.box[3]} stroke="#9be89b"
                vectorEffect="non-scaling-stroke" style={{ strokeWidth: 3 }} />
            )}
            {g.marker && (
              <rect x={g.marker[0] - 3} y={g.marker[1] - 5} width="6" height="10" fill="none" stroke="#f59e0b"
                vectorEffect="non-scaling-stroke" style={{ strokeWidth: 3 }} />
            )}
          </svg>
          {g.marker && (
            <span className="absolute -translate-x-1/2 rounded bg-[#f59e0b] px-1.5 py-0.5 text-[12px] font-bold text-black"
              style={{ left: `${g.marker[0]}%`, top: `${g.marker[1] + 6}%` }}>{t.guideMarker}</span>
          )}
          </div>
        )}
        {phase === "live" && frame?.portrait && view !== "top" && (
          <p role="status" className="absolute inset-x-4 bottom-4 mx-auto max-w-sm rounded-xl bg-[#f59e0b] px-4 py-2.5 text-center text-[15px] font-bold text-black">
            {t.cameraRotate}
          </p>
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 bg-gradient-to-b from-black/70 to-transparent p-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-extrabold">{t.cameraTitle.replace("{view}", label)}</h2>
            {phase === "live" && <p className="max-w-md text-[14px] leading-snug text-white/90">{tip}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={t.cameraClose} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-black/55 hover:bg-black/70">
            <XIcon size={24} />
          </button>
        </div>

        {phase === "starting" && <p className="absolute inset-0 flex items-center justify-center text-[16px]">{t.cameraStarting}</p>}
        {phase === "error" && (
          <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="max-w-md text-[17px] font-semibold">{error}</p>
            <button type="button" onClick={onClose} className="min-h-12 rounded-control bg-white px-6 font-bold text-ink">{t.cameraClose}</button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 bg-black p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {phase === "captured" && shot ? (
          <>
            <button type="button" onClick={() => { setShot(null); setPhase("live"); }} className={control}>{t.cameraRetake}</button>
            <button type="button" onClick={() => onCapture(shot.file)}
              className="flex min-h-14 flex-1 items-center justify-center rounded-full bg-forest px-6 text-lg font-bold text-white hover:bg-forest-dark sm:flex-none">
              {t.cameraUse}
            </button>
          </>
        ) : (
          <>
            <div className="flex min-w-24 gap-2">
              {cameras > 1 && (
                <button type="button" disabled={phase !== "live"} className={control}
                  onClick={() => { setPhase("starting"); setFacing((f) => (f === "environment" ? "user" : "environment")); }}>
                  {t.cameraSwitch}
                </button>
              )}
            </div>
            <button ref={shutter} type="button" onClick={capture} disabled={phase !== "live"} aria-label={t.cameraShoot}
              className="flex h-18 w-18 items-center justify-center rounded-full border-4 border-white bg-white/20 hover:bg-white/35 disabled:opacity-40">
              <CameraIcon size={30} />
            </button>
            <div className="flex min-w-24 justify-end">
              {torch.supported && (
                <button type="button" onClick={toggleTorch} aria-pressed={torch.on} className={control}>
                  {torch.on ? t.cameraLightOff : t.cameraLightOn}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
