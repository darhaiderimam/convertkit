"use client";

import { useState } from "react";
import { BusyBar } from "@/components/BusyBar";
import { DropZone } from "@/components/DropZone";
import { FileChip } from "@/components/FileChip";
import { TryDemo } from "@/components/TryDemo";
import { basenameWithoutExt, downloadBlob, formatBytes } from "@/lib/download";
import { FORMAT_META, type ImageFormat } from "@/lib/image";
import { pdfPagesToImages, pdfPagesToZip } from "@/lib/pdf-to-images";
import { makeSamplePdfFile } from "@/lib/samples";

export function PdfToImages() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [format, setFormat] = useState<ImageFormat>("image/png");
  const [scale, setScale] = useState(1.5);
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState("Working…");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function load(next: File) {
    setBusy(true);
    setBusyLabel("Reading PDF…");
    setError(null);
    setStatus(null);
    try {
      const buf = await next.arrayBuffer();
      setFile(next);
      setBytes(buf.slice(0));
    } catch (err) {
      setFile(null);
      setBytes(null);
      setError(err instanceof Error ? err.message : "Could not read PDF.");
    } finally {
      setBusy(false);
    }
  }

  async function exportZip() {
    if (!file || !bytes) return;
    setBusy(true);
    setBusyLabel("Rendering pages…");
    setError(null);
    try {
      const zip = await pdfPagesToZip(bytes, {
        format,
        scale,
        baseName: basenameWithoutExt(file.name),
      });
      downloadBlob(zip, `${basenameWithoutExt(file.name)}-pages.zip`);
      setStatus(`ZIP · ${formatBytes(zip.size)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  }

  async function exportFirst() {
    if (!file || !bytes) return;
    setBusy(true);
    setBusyLabel("Rendering page 1…");
    setError(null);
    try {
      const pages = await pdfPagesToImages(bytes, { format, scale });
      const first = pages[0];
      if (!first) throw new Error("PDF has no pages.");
      downloadBlob(first.blob, `${basenameWithoutExt(file.name)}-${first.filename}`);
      setStatus(`Page 1 of ${pages.length} · ${formatBytes(first.blob.size)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>PDF → Images</h2>
        <p>Render each page to PNG, JPG, or WebP. Download page 1 or a full ZIP.</p>
      </header>

      {!file ? (
        <div className="tool-panel__actions-top">
          <TryDemo
            disabled={busy}
            onClick={() => {
              void makeSamplePdfFile(2)
                .then((demo) => load(demo))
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
            if (next) void load(next);
          }}
          hint={busy ? "Reading…" : "Drop a PDF"}
        />
      ) : (
        <FileChip
          file={file}
          onClear={() => {
            setFile(null);
            setBytes(null);
            setStatus(null);
            setError(null);
          }}
        />
      )}
      {busy ? (
        <BusyBar
          label={busyLabel}
          detail="Page renders stay on your device."
        />
      ) : null}

      <div className="control-grid">
        <label>
          Format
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
        <label>
          Scale {scale.toFixed(2)}×
          <input
            type="range"
            min={0.75}
            max={2.5}
            step={0.25}
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="tool-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!file || busy}
          onClick={() => void exportZip()}
        >
          {busy ? "Working…" : "Download all (.zip)"}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!file || busy}
          onClick={() => void exportFirst()}
        >
          Download page 1
        </button>
        {status ? <span className="hint">{status}</span> : null}
      </div>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
