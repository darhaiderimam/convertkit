"use client";

import { useState } from "react";
import { BusyBar } from "@/components/BusyBar";
import { DropZone } from "@/components/DropZone";
import { FileChip } from "@/components/FileChip";
import { TryDemo } from "@/components/TryDemo";
import { basenameWithoutExt, downloadBlob, formatBytes } from "@/lib/download";
import {
  FORMAT_META,
  compressImage,
  smartCompressImage,
  type ImageFormat,
} from "@/lib/image";
import { makeSampleImageFile } from "@/lib/samples";

function sizeDeltaLabel(from: number, to: number): string {
  if (to < from) {
    const pct = Math.round((1 - to / from) * 100);
    return `${formatBytes(from)} → ${formatBytes(to)} (${pct}% smaller)`;
  }
  if (to > from) {
    const pct = Math.round((to / from - 1) * 100);
    return `${formatBytes(from)} → ${formatBytes(to)} (${pct}% larger)`;
  }
  return `${formatBytes(from)} → ${formatBytes(to)} (same size)`;
}

export function ImageCompress() {
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState(0.65);
  const [format, setFormat] = useState<ImageFormat>("image/jpeg");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<string | null>(null);
  const [tip, setTip] = useState<string | null>(null);

  async function runManual() {
    if (!file) return;
    setBusy(true);
    setError(null);
    setMeta(null);
    setTip(null);
    try {
      const blob = await compressImage(file, quality, format);
      setMeta(
        `${sizeDeltaLabel(file.size, blob.size)} · q${Math.round(quality * 100)}`,
      );
      if (blob.size >= file.size) {
        setTip(
          "Output is not smaller. Download skipped — lower quality, try WebP, or use Smart compress.",
        );
        return;
      }
      downloadBlob(
        blob,
        `${basenameWithoutExt(file.name)}-compressed.${FORMAT_META[format].ext}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Compress failed.");
    } finally {
      setBusy(false);
    }
  }

  async function runSmart() {
    if (!file) return;
    setBusy(true);
    setError(null);
    setMeta(null);
    setTip(null);
    try {
      const { blob, quality: used, shrunk } = await smartCompressImage(
        file,
        format,
        quality,
      );
      setMeta(
        `${sizeDeltaLabel(file.size, blob.size)} · q${Math.round(used * 100)}`,
      );
      if (!shrunk) {
        setTip(
          "Could not beat the original size (file may already be heavily compressed). Try WebP, or Resize first.",
        );
        return;
      }
      downloadBlob(
        blob,
        `${basenameWithoutExt(file.name)}-compressed.${FORMAT_META[format].ext}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Compress failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>Compress</h2>
        <p>
          Only downloads when the result is actually smaller. High quality on an
          already-compressed JPG often grows the file — that&apos;s blocked now.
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
                  setTip(null);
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
            setTip(null);
          }}
        />
      )}
      {busy ? <BusyBar label="Compressing…" /> : null}

      <div className="control-grid">
        <label>
          Quality {Math.round(quality * 100)}%
          <input
            type="range"
            min={0.2}
            max={0.9}
            step={0.05}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
          />
        </label>
        <label>
          Format
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as ImageFormat)}
          >
            <option value="image/jpeg">JPG (best for photos)</option>
            <option value="image/webp">WebP</option>
          </select>
        </label>
      </div>

      {quality >= 0.8 ? (
        <p className="hint">
          Tip: 80%+ rarely shrinks WhatsApp/camera JPGs — try ~55–70% or WebP.
        </p>
      ) : null}

      <div className="tool-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!file || busy}
          onClick={() => void runManual()}
        >
          {busy ? "Compressing…" : "Compress & download"}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!file || busy}
          onClick={() => void runSmart()}
        >
          Smart compress
        </button>
        {meta ? <span className="hint">{meta}</span> : null}
      </div>
      {tip ? <p className="hint">{tip}</p> : null}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
