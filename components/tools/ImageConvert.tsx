"use client";

import { useState } from "react";
import { BusyBar } from "@/components/BusyBar";
import { DropZone } from "@/components/DropZone";
import { FileChip } from "@/components/FileChip";
import { TryDemo } from "@/components/TryDemo";
import { basenameWithoutExt, downloadBlob, formatBytes } from "@/lib/download";
import {
  FORMAT_META,
  convertImage,
  type ImageFormat,
} from "@/lib/image";
import { makeSampleImageFile } from "@/lib/samples";

export function ImageConvert() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<ImageFormat>("image/webp");
  const [quality, setQuality] = useState(0.9);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Blob | null>(null);

  async function run() {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const blob = await convertImage(file, format, quality);
      // Guard when the browser reports a MIME (some engines leave type empty).
      if (blob.type && blob.type !== format) {
        throw new Error(
          `Browser returned ${blob.type} instead of ${FORMAT_META[format].label}.`,
        );
      }
      setResult(blob);
      downloadBlob(
        blob,
        `${basenameWithoutExt(file.name)}.${FORMAT_META[format].ext}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Convert failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>Convert</h2>
        <p>Change image format without leaving the browser.</p>
      </header>

      {!file ? (
        <div className="tool-panel__actions-top">
          <TryDemo
            disabled={busy}
            onClick={() => {
              void makeSampleImageFile()
                .then((demo) => {
                  setFile(demo);
                  setResult(null);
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
        <FileChip file={file} onClear={() => { setFile(null); setResult(null); }} />
      )}
      {busy ? <BusyBar label="Converting…" /> : null}

      <div className="control-grid">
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
        {format !== "image/png" ? (
          <label>
            Quality {Math.round(quality * 100)}%
            <input
              type="range"
              min={0.4}
              max={1}
              step={0.05}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
            />
          </label>
        ) : null}
      </div>

      <div className="tool-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!file || busy}
          onClick={() => void run()}
        >
          {busy ? "Converting…" : "Convert & download"}
        </button>
        {result ? (
          <span className="hint">
            Output {FORMAT_META[format].label} · {formatBytes(result.size)}
            {result.type ? ` · ${result.type}` : ""}
          </span>
        ) : null}
      </div>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
