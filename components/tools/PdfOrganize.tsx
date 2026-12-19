"use client";

import { useCallback, useMemo, useState } from "react";
import { BusyBar } from "@/components/BusyBar";
import { DropZone } from "@/components/DropZone";
import { FileChip } from "@/components/FileChip";
import { TryDemo } from "@/components/TryDemo";
import { basenameWithoutExt, downloadBlob, formatBytes } from "@/lib/download";
import {
  buildPdfFromPages,
  mergePdfBytes,
  nextRotation,
  splitPdfToZip,
  type OrganizePage,
} from "@/lib/pdf-organize";
import { loadPdfDocument, renderPageThumb } from "@/lib/pdf-thumbs";
import { uid } from "@/lib/ids";
import { makeSamplePdfFile } from "@/lib/samples";

type Mode = "pages" | "merge";
type ThumbPage = OrganizePage & {
  thumbUrl: string;
  selected: boolean;
};

function pdfBlob(bytes: Uint8Array): Blob {
  const copy = new Uint8Array(bytes);
  return new Blob([copy.buffer], { type: "application/pdf" });
}

type MergeItem = {
  id: string;
  file: File;
  bytes: ArrayBuffer;
  pageCount: number;
};

export function PdfOrganize() {
  const [mode, setMode] = useState<Mode>("pages");

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>PDF Organize</h2>
        <p>
          Merge files, or reorder / rotate / delete / extract / split pages with
          draggable thumbnails.
        </p>
      </header>

      <div className="control-grid">
        <label>
          Mode
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as Mode)}
          >
            <option value="pages">Edit pages</option>
            <option value="merge">Merge PDFs</option>
          </select>
        </label>
      </div>

      {mode === "pages" ? <PagesEditor /> : <MergeEditor />}
    </div>
  );
}

function PagesEditor() {
  const [file, setFile] = useState<File | null>(null);
  const [sourceBytes, setSourceBytes] = useState<ArrayBuffer | null>(null);
  const [pages, setPages] = useState<ThumbPage[]>([]);
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState("Working…");
  const [error, setError] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [meta, setMeta] = useState<string | null>(null);

  const selectedCount = useMemo(
    () => pages.filter((p) => p.selected).length,
    [pages],
  );

  const clear = useCallback(() => {
    setFile(null);
    setSourceBytes(null);
    setPages([]);
    setError(null);
    setMeta(null);
  }, []);

  async function loadFile(next: File) {
    setBusy(true);
    setBusyLabel("Loading pages…");
    setError(null);
    setMeta(null);
    try {
      const bytes = await next.arrayBuffer();
      const doc = await loadPdfDocument(bytes);
      const thumbs: ThumbPage[] = [];
      for (let i = 1; i <= doc.numPages; i += 1) {
        const thumbUrl = await renderPageThumb(doc, i);
        thumbs.push({
          id: uid("pg"),
          sourceIndex: i - 1,
          rotation: 0,
          thumbUrl,
          selected: false,
        });
      }
      await doc.destroy();
      setFile(next);
      setSourceBytes(bytes.slice(0));
      setPages(thumbs);
    } catch (err) {
      clear();
      setError(err instanceof Error ? err.message : "Could not read PDF.");
    } finally {
      setBusy(false);
    }
  }

  function toggleSelect(id: string) {
    setPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p)),
    );
  }

  function selectAll(on: boolean) {
    setPages((prev) => prev.map((p) => ({ ...p, selected: on })));
  }

  function rotateSelected() {
    setPages((prev) =>
      prev.map((p) =>
        p.selected ? { ...p, rotation: nextRotation(p.rotation) } : p,
      ),
    );
  }

  function rotateOne(id: string) {
    setPages((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, rotation: nextRotation(p.rotation) } : p,
      ),
    );
  }

  function deleteOne(id: string) {
    setPages((prev) => prev.filter((p) => p.id !== id));
  }

  function deleteSelected() {
    if (!selectedCount) return;
    setPages((prev) => prev.filter((p) => !p.selected));
  }

  function onDragStart(id: string) {
    setDragId(id);
  }

  function onDrop(targetId: string) {
    if (!dragId || dragId === targetId) {
      setDragId(null);
      return;
    }
    setPages((prev) => {
      const from = prev.findIndex((p) => p.id === dragId);
      const to = prev.findIndex((p) => p.id === targetId);
      if (from < 0 || to < 0) return prev;
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item!);
      return next;
    });
    setDragId(null);
  }

  async function exportPdf(which: "all" | "selected") {
    if (!sourceBytes || !file) return;
    const list =
      which === "selected" ? pages.filter((p) => p.selected) : pages;
    if (!list.length) {
      setError(which === "selected" ? "Select pages first." : "No pages left.");
      return;
    }
    setBusy(true);
    setBusyLabel(which === "selected" ? "Extracting…" : "Building PDF…");
    setError(null);
    try {
      const bytes = await buildPdfFromPages(sourceBytes, list);
      const name =
        which === "selected"
          ? `${basenameWithoutExt(file.name)}-extract.pdf`
          : `${basenameWithoutExt(file.name)}-organized.pdf`;
      downloadBlob(pdfBlob(bytes), name);
      setMeta(`${list.length} page(s) · ${formatBytes(bytes.byteLength)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  }

  async function splitAll() {
    if (!sourceBytes || !file || !pages.length) return;
    setBusy(true);
    setBusyLabel("Splitting into ZIP…");
    setError(null);
    try {
      const zip = await splitPdfToZip(
        sourceBytes,
        pages,
        basenameWithoutExt(file.name),
      );
      downloadBlob(zip, `${basenameWithoutExt(file.name)}-split.zip`);
      setMeta(`Split ${pages.length} files · ${formatBytes(zip.size)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Split failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {!file ? (
        <div className="tool-panel__actions-top">
          <TryDemo
            disabled={busy}
            onClick={() => {
              void makeSamplePdfFile(3)
                .then((demo) => loadFile(demo))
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
            if (next) void loadFile(next);
          }}
          hint={busy ? "Reading PDF…" : "Drop a PDF to edit pages"}
        />
      ) : (
        <FileChip file={file} onClear={clear} />
      )}

      {busy ? (
        <BusyBar
          label={busyLabel}
          detail="Thumbnails and exports run fully in your browser."
        />
      ) : null}

      {pages.length ? (
        <div className="pdf-workspace">
          <div className="pdf-toolbar">
            <div className="pdf-toolbar__row">
              <span className="pdf-toolbar__count">
                {pages.length} pages
                {selectedCount ? ` · ${selectedCount} selected` : ""}
              </span>
              <button type="button" className="btn btn-ghost" onClick={() => selectAll(true)}>
                Select all
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => selectAll(false)}>
                Clear
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={!selectedCount}
                onClick={rotateSelected}
              >
                Rotate 90°
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={!selectedCount}
                onClick={deleteSelected}
              >
                Delete
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={busy || !pages.length}
                onClick={() => void exportPdf("all")}
              >
                Download PDF
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy || !selectedCount}
                onClick={() => void exportPdf("selected")}
              >
                Extract
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy || !pages.length}
                onClick={() => void splitAll()}
              >
                Split ZIP
              </button>
            </div>
            {meta ? <p className="hint pdf-toolbar__hint">{meta}</p> : null}
          </div>

          <div className="pdf-thumbs-scroll">
            <div className="pdf-thumbs">
              {pages.map((page, index) => (
                <div
                  key={page.id}
                  className={`pdf-thumb ${page.selected ? "pdf-thumb--selected" : ""} ${dragId === page.id ? "pdf-thumb--dragging" : ""}`}
                  draggable
                  onDragStart={() => onDragStart(page.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => onDrop(page.id)}
                >
                  <button
                    type="button"
                    className="pdf-thumb__hit"
                    onClick={() => toggleSelect(page.id)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={page.thumbUrl}
                      alt={`Page ${index + 1}`}
                      style={{ transform: `rotate(${page.rotation}deg)` }}
                    />
                  </button>
                  <div className="pdf-thumb__meta">
                    <span>#{index + 1}</span>
                    {page.rotation ? (
                      <span>{page.rotation}°</span>
                    ) : (
                      <span>p{page.sourceIndex + 1}</span>
                    )}
                  </div>
                  <div className="pdf-thumb__actions">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        rotateOne(page.id);
                      }}
                    >
                      Rotate
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteOne(page.id);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {error ? <p className="error">{error}</p> : null}
    </>
  );
}

function MergeEditor() {
  const [items, setItems] = useState<MergeItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState("Working…");
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  async function addFiles(files: File[]) {
    setBusy(true);
    setBusyLabel("Reading PDFs…");
    setError(null);
    try {
      const next: MergeItem[] = [];
      for (const file of files) {
        const bytes = await file.arrayBuffer();
        const doc = await loadPdfDocument(bytes);
        next.push({
          id: uid("pdf"),
          file,
          bytes: bytes.slice(0),
          pageCount: doc.numPages,
        });
        await doc.destroy();
      }
      setItems((prev) => [...prev, ...next]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read PDF.");
    } finally {
      setBusy(false);
    }
  }

  function remove(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  function onDrop(targetId: string) {
    if (!dragId || dragId === targetId) {
      setDragId(null);
      return;
    }
    setItems((prev) => {
      const from = prev.findIndex((p) => p.id === dragId);
      const to = prev.findIndex((p) => p.id === targetId);
      if (from < 0 || to < 0) return prev;
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item!);
      return next;
    });
    setDragId(null);
  }

  async function merge() {
    if (items.length < 2) {
      setError("Add at least two PDFs.");
      return;
    }
    setBusy(true);
    setBusyLabel("Merging…");
    setError(null);
    try {
      const bytes = await mergePdfBytes(items.map((item) => item.bytes));
      downloadBlob(pdfBlob(bytes), "merged.pdf");
      setMeta(
        `${items.length} files → ${formatBytes(bytes.byteLength)}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Merge failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {!items.length ? (
        <div className="tool-panel__actions-top">
          <TryDemo
            disabled={busy}
            label="Try demo (2 PDFs)"
            onClick={() => {
              void Promise.all([makeSamplePdfFile(2, "demo-a.pdf"), makeSamplePdfFile(3, "demo-b.pdf")])
                .then((demos) => addFiles(demos))
                .catch((err) =>
                  setError(err instanceof Error ? err.message : "Demo failed."),
                );
            }}
          />
        </div>
      ) : null}

      <DropZone
        accept="application/pdf,.pdf"
        multiple
        onFiles={(files) => void addFiles(files)}
        hint="Drop two or more PDFs to merge"
      />
      {busy ? <BusyBar label={busyLabel} /> : null}

      {items.length ? (
        <ul className="file-list merge-list">
          {items.map((item, index) => (
            <li
              key={item.id}
              draggable
              onDragStart={() => setDragId(item.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onDrop(item.id)}
              className={dragId === item.id ? "merge-list__dragging" : ""}
            >
              <div>
                <strong>
                  {index + 1}. {item.file.name}
                </strong>
                <span>
                  {item.pageCount} page(s) · {formatBytes(item.file.size)}
                </span>
              </div>
              <button type="button" className="btn btn-ghost" onClick={() => remove(item.id)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="tool-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || items.length < 2}
          onClick={() => void merge()}
        >
          {busy ? "Working…" : "Merge & download"}
        </button>
        {items.length ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setItems([]);
              setMeta(null);
              setError(null);
            }}
          >
            Clear
          </button>
        ) : null}
        {meta ? <span className="hint">{meta}</span> : null}
      </div>
      {items.length >= 2 ? (
        <p className="hint">Drag rows to change merge order.</p>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
    </>
  );
}
