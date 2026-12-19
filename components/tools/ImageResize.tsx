"use client";

import { useEffect, useMemo, useState } from "react";
import { BusyBar } from "@/components/BusyBar";
import { DropZone } from "@/components/DropZone";
import { FileChip } from "@/components/FileChip";
import { TryDemo } from "@/components/TryDemo";
import { basenameWithoutExt, downloadBlob, formatBytes } from "@/lib/download";
import {
  FORMAT_META,
  RESIZE_MAX,
  RESIZE_MIN,
  clampResizeDim,
  loadImageFromFile,
  resizeImage,
  targetSize,
  type ImageFormat,
  type ResizeMode,
} from "@/lib/image";
import { makeSampleImageFile } from "@/lib/samples";

export function ImageResize() {
  const [file, setFile] = useState<File | null>(null);
  const [srcSize, setSrcSize] = useState<{ w: number; h: number } | null>(null);
  const [mode, setMode] = useState<ResizeMode>("width");
  const [maxW, setMaxW] = useState(1280);
  const [maxH, setMaxH] = useState(1280);
  const [format, setFormat] = useState<ImageFormat>("image/jpeg");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!file) {
      setSrcSize(null);
      return;
    }
    void loadImageFromFile(file)
      .then((img) => {
        if (!cancelled) {
          setSrcSize({ w: img.naturalWidth, h: img.naturalHeight });
        }
      })
      .catch(() => {
        if (!cancelled) setSrcSize(null);
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  const preview = useMemo(() => {
    if (!srcSize) return null;
    return targetSize(srcSize.w, srcSize.h, mode, maxW, maxH);
  }, [srcSize, mode, maxW, maxH]);

  function setWidth(raw: string) {
    const n = Number(raw);
    if (raw === "" || Number.isNaN(n)) return;
    setMaxW(clampResizeDim(n));
  }

  function setHeight(raw: string) {
    const n = Number(raw);
    if (raw === "" || Number.isNaN(n)) return;
    setMaxH(clampResizeDim(n));
  }

  async function run() {
    if (!file) return;
    const w = clampResizeDim(maxW);
    const h = clampResizeDim(maxH);
    setMaxW(w);
    setMaxH(h);
    setBusy(true);
    setError(null);
    setMeta(null);
    try {
      const { blob, width, height, srcW, srcH } = await resizeImage(
        file,
        w,
        h,
        format,
        0.92,
        mode,
      );
      setSrcSize({ w: srcW, h: srcH });
      setMeta(
        `${srcW}×${srcH} → ${width}×${height} · ${formatBytes(blob.size)}`,
      );
      downloadBlob(
        blob,
        `${basenameWithoutExt(file.name)}-${width}x${height}.${FORMAT_META[format].ext}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Resize failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>Resize</h2>
        <p>
          Pick a mode: scale to a target width, height, or fit inside a max box.
          Aspect ratio stays locked.
        </p>
      </header>

      {!file ? (
        <div className="tool-panel__actions-top">
          <TryDemo
            disabled={busy}
            onClick={() => {
              void makeSampleImageFile()
                .then((demo) => {
                  setFile(demo);
                  setMeta(null);
                  setError(null);
                })
                .catch((err) =>
                  setError(err instanceof Error ? err.message : "Demo failed."),
                );
            }}
          />
        </div>
      ) : null}

      {!file ? (
        <DropZone onFiles={(files) => setFile(files[0] ?? null)} />
      ) : (
        <FileChip
          file={file}
          onClear={() => {
            setFile(null);
            setMeta(null);
            setSrcSize(null);
          }}
        />
      )}
      {busy ? <BusyBar label="Resizing…" /> : null}

      {srcSize && preview ? (
        <p className="hint size-preview">
          Original <strong>{srcSize.w}×{srcSize.h}</strong>
          {" → "}
          Output <strong>{preview.width}×{preview.height}</strong>
          {preview.width === srcSize.w && preview.height === srcSize.h
            ? " (unchanged — already within limits for this mode)"
            : null}
        </p>
      ) : null}

      <div className="control-grid">
        <label>
          Mode
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as ResizeMode)}
          >
            <option value="width">Scale to width</option>
            <option value="height">Scale to height</option>
            <option value="fit">Fit inside max box</option>
          </select>
        </label>
        {mode !== "height" ? (
          <label>
            {mode === "fit" ? "Max width" : "Target width"} ({RESIZE_MIN}–{RESIZE_MAX} px)
            <input
              type="number"
              min={RESIZE_MIN}
              max={RESIZE_MAX}
              step={1}
              value={maxW}
              onChange={(e) => setWidth(e.target.value)}
              onBlur={() => setMaxW((v) => clampResizeDim(v))}
            />
          </label>
        ) : null}
        {mode !== "width" ? (
          <label>
            {mode === "fit" ? "Max height" : "Target height"} ({RESIZE_MIN}–{RESIZE_MAX} px)
            <input
              type="number"
              min={RESIZE_MIN}
              max={RESIZE_MAX}
              step={1}
              value={maxH}
              onChange={(e) => setHeight(e.target.value)}
              onBlur={() => setMaxH((v) => clampResizeDim(v))}
            />
          </label>
        ) : null}
        <label>
          Output format
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as ImageFormat)}
          >
            {(Object.keys(FORMAT_META) as ImageFormat[]).map((id) => (
              <option key={id} value={id}>
                {FORMAT_META[id].label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="tool-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!file || busy}
          onClick={() => void run()}
        >
          {busy ? "Resizing…" : "Resize & download"}
        </button>
        {meta ? <span className="hint">{meta}</span> : null}
      </div>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
