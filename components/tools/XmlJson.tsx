"use client";

import { useState } from "react";
import { DropZone } from "@/components/DropZone";
import { TryDemo } from "@/components/TryDemo";
import { downloadBlob } from "@/lib/download";
import { SAMPLE_JSON, SAMPLE_XML } from "@/lib/samples";
import { jsonToXml, xmlToJson } from "@/lib/text-tools";

type Direction = "xml-json" | "json-xml";

export function XmlJson() {
  const [direction, setDirection] = useState<Direction>("xml-json");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onFiles(files: File[]) {
    const file = files[0];
    if (!file) return;
    setInput(await file.text());
    setOutput("");
    setError(null);
  }

  function run() {
    setError(null);
    try {
      setOutput(direction === "xml-json" ? xmlToJson(input) : jsonToXml(input));
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Convert failed.");
    }
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>XML ↔ JSON</h2>
        <p>Parse XML into JSON objects, or build XML from JSON.</p>
      </header>

      <div className="tool-panel__actions-top">
        <TryDemo
          onClick={() => {
            setInput(direction === "xml-json" ? SAMPLE_XML.trim() : SAMPLE_JSON.trim());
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
            <option value="xml-json">XML → JSON</option>
            <option value="json-xml">JSON → XML</option>
          </select>
        </label>
      </div>

      <DropZone
        accept=".xml,.json,application/xml,application/json,text/plain"
        onFiles={(files) => void onFiles(files)}
        hint="Drop XML/JSON, or paste below"
      />

      <label>
        Input
        <textarea
          className="code-area"
          rows={9}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            direction === "xml-json"
              ? '<note type="memo">\n  <to>Ada</to>\n</note>'
              : '{\n  "note": {\n    "@_type": "memo",\n    "to": "Ada"\n  }\n}'
          }
        />
      </label>

      <div className="tool-actions">
        <button type="button" className="btn btn-primary" disabled={!input.trim()} onClick={run}>
          Convert
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!output}
          onClick={() =>
            downloadBlob(
              new Blob([output], {
                type: direction === "xml-json" ? "application/json" : "application/xml",
              }),
              direction === "xml-json" ? "converted.json" : "converted.xml",
            )
          }
        >
          Download
        </button>
      </div>
      {error ? <p className="error">{error}</p> : null}
      {output ? (
        <label>
          Output
          <textarea className="code-area" rows={9} value={output} readOnly />
        </label>
      ) : null}
    </div>
  );
}
