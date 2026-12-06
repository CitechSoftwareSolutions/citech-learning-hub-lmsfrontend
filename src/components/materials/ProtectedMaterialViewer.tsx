"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Minus, Plus, X } from "lucide-react";
import { API_ORIGIN, getAuthToken } from "@/services/api";
import { useAuth } from "@/context/AuthContext";

import { withBasePath } from "@/lib/basePath";
interface Props {
  /** API path of the file, e.g. /api/students/materials/12/view */
  viewPath: string;
  title: string;
  kind: "PDF" | "IMAGE";
  onClose: () => void;
}

/**
 * Opens a PDF or image inside the LMS. Pages are drawn onto canvases (there is no file link,
 * download button, print button or right-click menu), with the student's name over each page.
 * It stops casual saving; nobody can stop a screenshot, so the watermark shows whose it was.
 */
export function ProtectedMaterialViewer({ viewPath, title, kind, onClose }: Props) {
  const { user } = useAuth();
  const pagesRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageCount, setPageCount] = useState(0);
  const [zoom, setZoom] = useState(1);
  const watermark = [user?.fullName, user?.student?.studentCode].filter(Boolean).join(" · ");

  // Keyboard save / print shortcuts do nothing while the viewer is open
  useEffect(() => {
    const block = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ["s", "p"].includes(e.key.toLowerCase())) e.preventDefault();
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", block);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", block);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    const container = pagesRef.current;
    if (!container) return;
    container.innerHTML = "";
    setLoading(true);
    setError(null);

    const drawWatermark = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      if (!watermark) return;
      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = "#1e3a8a";
      ctx.font = `${Math.max(14, Math.round(w / 32))}px sans-serif`;
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-Math.PI / 6);
      const step = Math.max(140, Math.round(h / 5));
      for (let y = -h; y < h; y += step) ctx.fillText(watermark, -ctx.measureText(watermark).width / 2, y);
      ctx.restore();
    };

    const addCanvas = (w: number, h: number) => {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${Math.round((w / window.devicePixelRatio) * zoom)}px`;
      canvas.style.maxWidth = "100%";
      canvas.className = "mx-auto block rounded-md bg-white shadow-md";
      container.appendChild(canvas);
      return canvas;
    };

    (async () => {
      try {
        const res = await fetch(`${API_ORIGIN}${viewPath}`, { headers: { Authorization: `Bearer ${getAuthToken() ?? ""}` } });
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.message || "This material could not be opened.");
        }
        const bytes = new Uint8Array(await res.arrayBuffer());
        if (cancelled) return;

        if (kind === "IMAGE") {
          const url = URL.createObjectURL(new Blob([bytes]));
          const img = new Image();
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error("The image could not be shown."));
            img.src = url;
          });
          URL.revokeObjectURL(url);
          if (cancelled) return;
          const canvas = addCanvas(img.naturalWidth, img.naturalHeight);
          canvas.style.width = `${Math.min(img.naturalWidth, 1100) * zoom}px`;
          const ctx = canvas.getContext("2d")!;
          ctx.drawImage(img, 0, 0);
          drawWatermark(ctx, canvas.width, canvas.height);
          setPageCount(1);
        } else {
          const pdfjs = await import("pdfjs-dist");
          pdfjs.GlobalWorkerOptions.workerSrc = withBasePath("/pdf.worker.min.mjs");
          const doc = await pdfjs.getDocument({ data: bytes }).promise;
          if (cancelled) return;
          setPageCount(doc.numPages);
          const ratio = window.devicePixelRatio || 1;
          for (let n = 1; n <= doc.numPages; n++) {
            if (cancelled) return;
            const page = await doc.getPage(n);
            const base = page.getViewport({ scale: 1 });
            const scale = (Math.min(900, container.clientWidth - 16) / base.width) * ratio;
            const viewport = page.getViewport({ scale });
            const canvas = addCanvas(Math.floor(viewport.width), Math.floor(viewport.height));
            const ctx = canvas.getContext("2d")!;
            await page.render({ canvasContext: ctx, viewport }).promise;
            drawWatermark(ctx, canvas.width, canvas.height);
            if (n === 1) setLoading(false);
          }
          doc.destroy();
        }
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "This material could not be opened.");
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [viewPath, kind, watermark, zoom]);

  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex flex-col bg-slate-900 select-none"
      onContextMenu={(e) => e.preventDefault()}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3 text-white">
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</p>
        {pageCount > 0 && <span className="text-xs text-white/60">{pageCount} page{pageCount === 1 ? "" : "s"}</span>}
        <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))} className="rounded-lg p-1.5 hover:bg-white/10">
          <Minus className="h-4 w-4" />
        </button>
        <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2, z + 0.2))} className="rounded-lg p-1.5 hover:bg-white/10">
          <Plus className="h-4 w-4" />
        </button>
        <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1.5 hover:bg-white/10">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="flex-1 overflow-auto p-4">
        {loading && (
          <p className="flex items-center justify-center gap-2 py-10 text-sm text-white/70">
            <Loader2 className="h-4 w-4 animate-spin" /> Opening…
          </p>
        )}
        {error && <p className="mx-auto max-w-md rounded-lg bg-rose-50 p-4 text-center text-sm text-rose-700">{error}</p>}
        <div ref={pagesRef} className="space-y-4" />
      </div>
    </div>,
    document.body
  );
}
