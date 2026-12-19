"use client";

import { useState } from "react";
import { BusyBar } from "@/components/BusyBar";
import { DropZone } from "@/components/DropZone";
import { TryDemo } from "@/components/TryDemo";
import { basenameWithoutExt, downloadBlob, formatBytes } from "@/lib/download";
import { imagesToPdf, type PdfPlacement } from "@/lib/pdf";
import { makeSampleImageFile } from "@/lib/samples";

export function ImageToPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [fit, setFit] = useState<PdfPlacement>("fit");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<string | null>(null);

  function removeAt(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function run() {
    if (!files.length) return;
    setBusy(true);
    setError(null);
    setMeta(null);
    try {
      const blob = await imagesToPdf(files, fit);
      if (blob.type && !blob.type.includes("pdf")) {
        throw new Error("PDF export produced an unexpected file type.");
      }
      setMeta(`${files.length} page(s) · ${formatBytes(blob.size)}`);
      const name =
        files.length === 1
          ? `${basenameWithoutExt(files[0]!.name)}.pdf`
          : `images-${files.length}.pdf`;
      downloadBlob(blob, name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF export failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>Image → PDF</h2>
        <p>
          One image per A4 page. Wide images use landscape; tall images use
          portrait.
        </p>
      </header>

      {!files.length ? (
        <div className="tool-panel__actions-top">
          <TryDemo
            disabled={busy}
            onClick={() => {
              void makeSampleImageFile()
                .then((demo) => {
                  setFiles([demo]);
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

      <DropZone
        multiple
        onFiles={(next) => setFiles((prev) => [...prev, ...next])}
        hint="Drop one or more images"
      />
      {busy ? <BusyBar label="Building PDF…" /> : null}

      {files.length ? (
        <ul className="file-list">
          {files.map((file, i) => (
            <li key={`${file.name}-${i}`}>
              <div>
                <strong>{file.name}</strong>
                <span>{formatBytes(file.size)}</span>
              </div>
              <button type="button" className="btn btn-ghost" onClick={() => removeAt(i)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="control-grid">
        <label>
          Placement
          <select value={fit} onChange={(e) => setFit(e.target.value as PdfPlacement)}>
            <option value="fit">Fit inside page</option>
            <option value="fill-width">Prefer full width</option>
          </select>
        </label>
      </div>

      <div className="tool-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!files.length || busy}
          onClick={() => void run()}
        >
          {busy ? "Building PDF…" : `Make PDF (${files.length || 0})`}
        </button>
        {files.length ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setFiles([]);
              setMeta(null);
            }}
          >
            Clear all
          </button>
        ) : null}
        {meta ? <span className="hint">{meta}</span> : null}
      </div>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
