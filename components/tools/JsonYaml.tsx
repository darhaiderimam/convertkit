"use client";

import { useState } from "react";
import { DropZone } from "@/components/DropZone";
import { TryDemo } from "@/components/TryDemo";
import { downloadBlob } from "@/lib/download";
import { jsonToYaml, yamlToJson } from "@/lib/data";
import { SAMPLE_JSON } from "@/lib/samples";

type Direction = "json-yaml" | "yaml-json";

export function JsonYaml() {
  const [direction, setDirection] = useState<Direction>("json-yaml");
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
      const next =
        direction === "json-yaml" ? jsonToYaml(input) : yamlToJson(input);
      setOutput(next);
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Conversion failed.");
    }
  }

  function download() {
    if (!output) return;
    const type =
      direction === "json-yaml"
        ? "text/yaml;charset=utf-8"
        : "application/json";
    const name = direction === "json-yaml" ? "converted.yaml" : "converted.json";
    downloadBlob(new Blob([output], { type }), name);
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>JSON ↔ YAML</h2>
        <p>Round-trip structured data between JSON and YAML in the browser.</p>
      </header>

      <div className="tool-panel__actions-top">
        <TryDemo
          onClick={() => {
            setDirection("json-yaml");
            setInput(SAMPLE_JSON.trim());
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
            <option value="json-yaml">JSON → YAML</option>
            <option value="yaml-json">YAML → JSON</option>
          </select>
        </label>
      </div>

      <DropZone
        accept={
          direction === "json-yaml"
            ? ".json,application/json,text/plain"
            : ".yml,.yaml,text/yaml,text/plain"
        }
        onFiles={(files) => void onFiles(files)}
        hint="Drop a file, or paste below"
      />

      <label>
        Input
        <textarea
          className="code-area"
          rows={10}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            direction === "json-yaml"
              ? '{\n  "service": "convertkit",\n  "block": "B"\n}'
              : "service: convertkit\nblock: B\n"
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
