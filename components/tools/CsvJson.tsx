"use client";

import { useState } from "react";
import { DropZone } from "@/components/DropZone";
import { TryDemo } from "@/components/TryDemo";
import { downloadBlob } from "@/lib/download";
import { csvToJson, jsonToCsv } from "@/lib/data";
import { SAMPLE_CSV, SAMPLE_JSON } from "@/lib/samples";

type Direction = "csv-json" | "json-csv";

export function CsvJson() {
  const [direction, setDirection] = useState<Direction>("csv-json");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onFiles(files: File[]) {
    const file = files[0];
    if (!file) return;
    const text = await file.text();
    setInput(text);
    setOutput("");
    setError(null);
  }

  function run() {
    setError(null);
    try {
      if (direction === "csv-json") {
        const next = csvToJson(input);
        setOutput(next);
      } else {
        const next = jsonToCsv(input);
        setOutput(next);
      }
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Conversion failed.");
    }
  }

  function download() {
    if (!output) return;
    const type =
      direction === "csv-json" ? "application/json" : "text/csv;charset=utf-8";
    const name = direction === "csv-json" ? "converted.json" : "converted.csv";
    downloadBlob(new Blob([output], { type }), name);
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>CSV ↔ JSON</h2>
        <p>Paste or drop a file, convert both ways. CSV needs a header row.</p>
      </header>

      <div className="tool-panel__actions-top">
        <TryDemo
          onClick={() => {
            setInput(direction === "csv-json" ? SAMPLE_CSV : SAMPLE_JSON);
            setOutput("");
            setError(null);
          }}
        />
      </div>

      <div className="control-grid">
        <label>
          Direction
          <select
            value={direction}
            onChange={(e) => {
              setDirection(e.target.value as Direction);
              setOutput("");
              setError(null);
            }}
          >
            <option value="csv-json">CSV → JSON</option>
            <option value="json-csv">JSON → CSV</option>
          </select>
        </label>
      </div>

      <DropZone
        accept={direction === "csv-json" ? ".csv,text/csv,text/plain" : ".json,application/json,text/plain"}
        onFiles={(files) => void onFiles(files)}
        hint={
          direction === "csv-json"
            ? "Drop a .csv file, or paste below"
            : "Drop a .json file (array of objects), or paste below"
        }
      />

      <label>
        Input
        <textarea
          className="code-area"
          rows={10}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            direction === "csv-json"
              ? "name,email\nAda,ada@example.com"
              : '[\n  { "name": "Ada", "email": "ada@example.com" }\n]'
          }
        />
      </label>

      <div className="tool-actions">
        <button type="button" className="btn btn-primary" disabled={!input.trim()} onClick={run}>
          Convert
        </button>
        <button type="button" className="btn btn-ghost" disabled={!output} onClick={download}>
          Download
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setInput("");
            setOutput("");
            setError(null);
          }}
        >
          Clear
        </button>
      </div>

      {error ? <p className="error">{error}</p> : null}

      {output ? (
        <label>
          Output
          <textarea className="code-area" rows={10} value={output} readOnly />
        </label>
      ) : null}
    </div>
  );
}
