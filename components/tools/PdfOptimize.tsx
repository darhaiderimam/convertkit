"use client";

import { useState } from "react";
import { BusyBar } from "@/components/BusyBar";
import { DropZone } from "@/components/DropZone";
import { FileChip } from "@/components/FileChip";
import { TryDemo } from "@/components/TryDemo";
import { basenameWithoutExt, downloadBlob, formatBytes } from "@/lib/download";
import { optimizePdf } from "@/lib/pdf-optimize";
import { readPdfMeta } from "@/lib/pdf-edit";
import { makeSamplePdfFile } from "@/lib/samples";

function pdfBlob(bytes: Uint8Array): Blob {
  const copy = new Uint8Array(bytes);
  return new Blob([copy.buffer], { type: "application/pdf" });
}

export function PdfOptimize() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [quality, setQuality] = useState(0.55);
  const [scale, setScale] = useState(1.25);
  const [grayscale, setGrayscale] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function loadPdf(next: File) {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const buf = await next.arrayBuffer();
      const meta = await readPdfMeta(buf);
      setFile(next);
      setBytes(buf.slice(0));
      setPageCount(meta.pageCount);
    } catch (err) {
      clear();
      setError(err instanceof Error ? err.message : "Could not read PDF.");
    } finally {
      setBusy(false);
    }
  }

  function clear() {
    setFile(null);
    setBytes(null);
    setPageCount(0);
    setStatus(null);
    setError(null);
  }

  async function run() {
    if (!file || !bytes) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const before = bytes.byteLength;
      const result = await optimizePdf(bytes, {
        quality,
        scale,
        grayscale,
      });
      const after = result.data.byteLength;
      const delta =
        after < before
          ? `${Math.round((1 - after / before) * 100)}% smaller`
          : after > before
            ? `${Math.round((after / before - 1) * 100)}% larger`
            : "same size";

      downloadBlob(
        pdfBlob(result.data),
        `${basenameWithoutExt(file.name)}-${grayscale ? "gray" : "optimized"}.pdf`,
      );

      setStatus(
        `${result.note} · ${result.pageCount} page(s) · ${formatBytes(before)} → ${formatBytes(after)} (${delta})`,
      );

      if (after >= before) {
        setError(
          "Output is not smaller. Try lower quality (40–55%) or lower render scale. Text-only PDFs may not shrink much when rasterized.",
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Optimize failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>PDF Optimize</h2>
        <p>
          Rasterize pages to JPEG to shrink image-heavy PDFs. Optional grayscale.
          Vector/text-only files may not get smaller — we show the real before/after.
        </p>
      </header>

      {!file ? (
        <div className="tool-panel__actions-top">
          <TryDemo
            disabled={busy}
            onClick={() => {
              void makeSamplePdfFile(2)
                .then((demo) => loadPdf(demo))
                .catch((err) =>
                  setError(err instanceof Error ? err.message : "Demo failed."),
                );
            }}
          />
        </div>
      ) : null}

      {!file ? (
        <DropZone
          accept="application/pdf,.pdf"
          onFiles={(files) => {
            const next = files[0];
            if (next) void loadPdf(next);
          }}
          hint={busy ? "Reading PDF…" : "Drop a PDF to optimize"}
        />
      ) : (
        <FileChip file={file} onClear={clear} />
      )}

      {busy ? (
        <BusyBar
          label={file ? "Optimizing pages…" : "Loading demo…"}
          detail="Large PDFs can take a bit — pages are rasterized in your browser."
        />
      ) : null}

      {file && !busy ? (
        <p className="hint">
          {pageCount} page(s) · {formatBytes(file.size)}
        </p>
      ) : null}

      <div className="control-grid">
        <label>
          JPEG quality {Math.round(quality * 100)}%
          <input
            type="range"
            min={0.25}
            max={0.85}
            step={0.05}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
            disabled={!file || busy}
          />
        </label>
        <label>
          Render scale {scale.toFixed(2)}×
          <input
            type="range"
            min={0.75}
            max={2}
            step={0.25}
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            disabled={!file || busy}
          />
        </label>
        <label>
          Color
          <select
            value={grayscale ? "gray" : "color"}
            onChange={(e) => setGrayscale(e.target.value === "gray")}
            disabled={!file || busy}
          >
            <option value="color">Keep color</option>
            <option value="gray">Grayscale</option>
          </select>
        </label>
      </div>

      <p className="hint">
        Lower quality + scale shrinks more. Higher scale keeps sharper text but
        larger files. Big PDFs can take a minute.
      </p>

      <div className="tool-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!file || busy}
          onClick={() => void run()}
        >
          {busy ? "Optimizing…" : "Optimize & download"}
        </button>
        {status ? <span className="hint">{status}</span> : null}
      </div>

      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
