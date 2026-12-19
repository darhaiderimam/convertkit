"use client";

import { useState } from "react";
import { BusyBar } from "@/components/BusyBar";
import { DropZone } from "@/components/DropZone";
import { FileChip } from "@/components/FileChip";
import { TryDemo } from "@/components/TryDemo";
import { basenameWithoutExt, downloadBlob, formatBytes } from "@/lib/download";
import {
  applyPageNumbers,
  applySignatureImage,
  applyWatermark,
  cropMarginsPercent,
  readPdfMeta,
  writePdfMeta,
  type PageNumberPosition,
  type PdfMeta,
  type SignaturePosition,
} from "@/lib/pdf-edit";
import { makeSamplePdfFile } from "@/lib/samples";

type Tab = "watermark" | "numbers" | "signature" | "metadata" | "crop";

function pdfBlob(bytes: Uint8Array): Blob {
  const copy = new Uint8Array(bytes);
  return new Blob([copy.buffer], { type: "application/pdf" });
}

export function PdfEdit() {
  const [tab, setTab] = useState<Tab>("watermark");
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [meta, setMeta] = useState<PdfMeta | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState("Working…");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const [watermark, setWatermark] = useState("CONFIDENTIAL");
  const [opacity, setOpacity] = useState(0.22);
  const [numberPos, setNumberPos] = useState<PageNumberPosition>("bottom-center");
  const [numberPrefix, setNumberPrefix] = useState("");
  const [sigFile, setSigFile] = useState<File | null>(null);
  const [sigPos, setSigPos] = useState<SignaturePosition>("bottom-right");
  const [sigLastOnly, setSigLastOnly] = useState(true);
  const [cropPct, setCropPct] = useState(5);
  const [metaForm, setMetaForm] = useState({
    title: "",
    author: "",
    subject: "",
    keywords: "",
    creator: "",
  });

  async function loadPdf(next: File) {
    setBusy(true);
    setBusyLabel("Reading PDF…");
    setError(null);
    setStatus(null);
    try {
      const buf = await next.arrayBuffer();
      const info = await readPdfMeta(buf);
      setFile(next);
      setBytes(buf.slice(0));
      setMeta(info);
      setMetaForm({
        title: info.title,
        author: info.author,
        subject: info.subject,
        keywords: info.keywords,
        creator: info.creator,
      });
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
    setMeta(null);
    setSigFile(null);
    setStatus(null);
    setError(null);
  }

  async function runAndDownload(
    label: string,
    work: () => Promise<Uint8Array>,
    suffix: string,
  ) {
    if (!bytes || !file) return;
    setBusy(true);
    setBusyLabel(`${label}…`);
    setError(null);
    setStatus(null);
    try {
      const out = await work();
      const name = `${basenameWithoutExt(file.name)}-${suffix}.pdf`;
      downloadBlob(pdfBlob(out), name);
      const nextBytes = Uint8Array.from(out).buffer;
      setBytes(nextBytes);
      const info = await readPdfMeta(nextBytes);
      setMeta(info);
      setStatus(`${label} · ${info.pageCount} page(s) · ${formatBytes(out.byteLength)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : `${label} failed.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>PDF Edit</h2>
        <p>
          Watermark, page numbers, signature image, metadata, and margin crop —
          all in the browser.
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
          hint={busy ? "Reading PDF…" : "Drop a PDF to edit"}
        />
      ) : (
        <FileChip file={file} onClear={clear} />
      )}

      {busy ? <BusyBar label={busyLabel} /> : null}

      {meta && !busy ? (
        <p className="hint">
          Loaded {meta.pageCount} page(s)
          {meta.title ? ` · “${meta.title}”` : ""}
        </p>
      ) : null}

      <div className="edit-tabs">
        {(
          [
            ["watermark", "Watermark"],
            ["numbers", "Page numbers"],
            ["signature", "Signature"],
            ["metadata", "Metadata"],
            ["crop", "Crop"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
            disabled={!file}
          >
            {label}
          </button>
        ))}
      </div>

      {file && tab === "watermark" ? (
        <div className="edit-section">
          <div className="control-grid">
            <label className="span-2">
              Watermark text
              <input
                value={watermark}
                onChange={(e) => setWatermark(e.target.value)}
                placeholder="CONFIDENTIAL"
              />
            </label>
            <label>
              Opacity {Math.round(opacity * 100)}%
              <input
                type="range"
                min={0.08}
                max={0.5}
                step={0.02}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
              />
            </label>
          </div>
          <div className="tool-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || !watermark.trim()}
              onClick={() =>
                void runAndDownload(
                  "Watermark applied",
                  () => applyWatermark(bytes!, watermark, { opacity }),
                  "watermark",
                )
              }
            >
              Apply watermark
            </button>
          </div>
        </div>
      ) : null}

      {file && tab === "numbers" ? (
        <div className="edit-section">
          <div className="control-grid">
            <label>
              Position
              <select
                value={numberPos}
                onChange={(e) =>
                  setNumberPos(e.target.value as PageNumberPosition)
                }
              >
                <option value="bottom-center">Bottom center</option>
                <option value="bottom-right">Bottom right</option>
                <option value="top-right">Top right</option>
              </select>
            </label>
            <label>
              Prefix (optional)
              <input
                value={numberPrefix}
                onChange={(e) => setNumberPrefix(e.target.value)}
                placeholder="Page "
              />
            </label>
          </div>
          <div className="tool-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() =>
                void runAndDownload(
                  "Page numbers added",
                  () => applyPageNumbers(bytes!, numberPos, numberPrefix),
                  "numbered",
                )
              }
            >
              Add page numbers
            </button>
          </div>
        </div>
      ) : null}

      {file && tab === "signature" ? (
        <div className="edit-section">
          <DropZone
            accept="image/png,image/jpeg,.png,.jpg,.jpeg"
            onFiles={(files) => setSigFile(files[0] ?? null)}
            hint="Drop a PNG/JPG signature image"
          />
          {sigFile ? (
            <FileChip file={sigFile} onClear={() => setSigFile(null)} />
          ) : null}
          <div className="control-grid">
            <label>
              Position
              <select
                value={sigPos}
                onChange={(e) =>
                  setSigPos(e.target.value as SignaturePosition)
                }
              >
                <option value="bottom-right">Bottom right</option>
                <option value="bottom-left">Bottom left</option>
                <option value="center">Center</option>
              </select>
            </label>
            <label>
              Pages
              <select
                value={sigLastOnly ? "last" : "all"}
                onChange={(e) => setSigLastOnly(e.target.value === "last")}
              >
                <option value="last">Last page only</option>
                <option value="all">All pages</option>
              </select>
            </label>
          </div>
          <div className="tool-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || !sigFile}
              onClick={() =>
                void runAndDownload(
                  "Signature applied",
                  async () => {
                    const img = await sigFile!.arrayBuffer();
                    return applySignatureImage(bytes!, img, sigFile!.type || "image/png", {
                      position: sigPos,
                      lastPageOnly: sigLastOnly,
                    });
                  },
                  "signed",
                )
              }
            >
              Apply signature
            </button>
          </div>
        </div>
      ) : null}

      {file && tab === "metadata" ? (
        <div className="edit-section">
          <div className="control-grid">
            <label>
              Title
              <input
                value={metaForm.title}
                onChange={(e) =>
                  setMetaForm((m) => ({ ...m, title: e.target.value }))
                }
              />
            </label>
            <label>
              Author
              <input
                value={metaForm.author}
                onChange={(e) =>
                  setMetaForm((m) => ({ ...m, author: e.target.value }))
                }
              />
            </label>
            <label>
              Subject
              <input
                value={metaForm.subject}
                onChange={(e) =>
                  setMetaForm((m) => ({ ...m, subject: e.target.value }))
                }
              />
            </label>
            <label>
              Creator
              <input
                value={metaForm.creator}
                onChange={(e) =>
                  setMetaForm((m) => ({ ...m, creator: e.target.value }))
                }
              />
            </label>
            <label className="span-2">
              Keywords (comma-separated)
              <input
                value={metaForm.keywords}
                onChange={(e) =>
                  setMetaForm((m) => ({ ...m, keywords: e.target.value }))
                }
              />
            </label>
          </div>
          <div className="tool-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() =>
                void runAndDownload(
                  "Metadata saved",
                  () => writePdfMeta(bytes!, metaForm),
                  "meta",
                )
              }
            >
              Save metadata
            </button>
          </div>
        </div>
      ) : null}

      {file && tab === "crop" ? (
        <div className="edit-section">
          <div className="control-grid">
            <label>
              Margin crop {cropPct}% each side
              <input
                type="range"
                min={1}
                max={25}
                step={1}
                value={cropPct}
                onChange={(e) => setCropPct(Number(e.target.value))}
              />
            </label>
          </div>
          <p className="hint">
            Trims the same percentage from every edge on all pages. Keep it
            modest — aggressive crops can clip content.
          </p>
          <div className="tool-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() =>
                void runAndDownload(
                  "Crop applied",
                  () => cropMarginsPercent(bytes!, cropPct),
                  "cropped",
                )
              }
            >
              Apply crop
            </button>
          </div>
        </div>
      ) : null}

      {status ? <p className="hint">{status}</p> : null}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
