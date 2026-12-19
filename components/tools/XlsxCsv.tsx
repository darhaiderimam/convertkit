"use client";

import { useMemo, useState } from "react";
import { DropZone } from "@/components/DropZone";
import { FileChip } from "@/components/FileChip";
import { basenameWithoutExt, downloadBlob, formatBytes } from "@/lib/download";
import { xlsxToCsv } from "@/lib/data";

export function XlsxCsv() {
  const [file, setFile] = useState<File | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [csv, setCsv] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const preview = useMemo(() => {
    if (!csv) return "";
    return csv.split(/\r?\n/).slice(0, 12).join("\n");
  }, [csv]);

  async function load(fileNext: File, index = 0) {
    setBusy(true);
    setError(null);
    setCsv("");
    try {
      const buffer = await fileNext.arrayBuffer();
      const result = xlsxToCsv(buffer, index);
      setFile(fileNext);
      setSheetNames(result.sheetNames);
      setSheetIndex(
        Math.min(index, Math.max(0, result.sheetNames.length - 1)),
      );
      setCsv(result.csv);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read workbook.");
      setSheetNames([]);
      setCsv("");
    } finally {
      setBusy(false);
    }
  }

  async function onSheetChange(index: number) {
    if (!file) return;
    setSheetIndex(index);
    await load(file, index);
  }

  function download() {
    if (!csv || !file) return;
    downloadBlob(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
      `${basenameWithoutExt(file.name)}.csv`,
    );
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>XLSX → CSV</h2>
        <p>Pick a sheet from an Excel workbook and export it as CSV.</p>
      </header>

      {!file ? (
        <DropZone
          accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          onFiles={(files) => {
            const next = files[0];
            if (next) void load(next, 0);
          }}
          hint="Drop an .xlsx / .xls file"
        />
      ) : (
        <FileChip
          file={file}
          onClear={() => {
            setFile(null);
            setSheetNames([]);
            setSheetIndex(0);
            setCsv("");
            setError(null);
          }}
        />
      )}

      {sheetNames.length ? (
        <div className="control-grid">
          <label>
            Sheet
            <select
              value={sheetIndex}
              onChange={(e) => void onSheetChange(Number(e.target.value))}
              disabled={busy}
            >
              {sheetNames.map((name, i) => (
                <option key={`${name}-${i}`} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}

      <div className="tool-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!csv || busy}
          onClick={download}
        >
          {busy ? "Reading…" : "Download CSV"}
        </button>
        {csv ? (
          <span className="hint">
            {formatBytes(new Blob([csv]).size)} · preview first rows below
          </span>
        ) : null}
      </div>

      {error ? <p className="error">{error}</p> : null}

      {preview ? (
        <label>
          Preview
          <textarea className="code-area" rows={10} value={preview} readOnly />
        </label>
      ) : null}
    </div>
  );
}
