"use client";

import { useState } from "react";
import { DropZone } from "@/components/DropZone";
import { downloadBlob } from "@/lib/download";
import {
  base64ToBlob,
  base64ToText,
  fileToBase64,
  textToBase64,
} from "@/lib/text-tools";

type Mode = "text-b64" | "b64-text" | "file-b64" | "b64-file";

export function Base64Tool() {
  const [mode, setMode] = useState<Mode>("text-b64");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [mime, setMime] = useState("application/octet-stream");

  async function onFile(files: File[]) {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      const b64 = await fileToBase64(file);
      setInput("");
      setOutput(b64);
      setMime(file.type || "application/octet-stream");
      setMode("file-b64");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read file.");
    }
  }

  function run() {
    setError(null);
    try {
      if (mode === "text-b64") {
        setOutput(textToBase64(input));
      } else if (mode === "b64-text") {
        setOutput(base64ToText(input));
      } else if (mode === "b64-file") {
        const blob = base64ToBlob(input, mime);
        downloadBlob(blob, "decoded.bin");
        setOutput(`Downloaded ${blob.size} bytes as decoded.bin`);
      } else {
        setError("Drop a file to encode, or switch mode.");
      }
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Base64 failed.");
    }
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>Base64</h2>
        <p>Encode/decode text, or turn files into Base64 and back.</p>
      </header>

      <div className="control-grid">
        <label>
          Mode
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value as Mode);
              setOutput("");
              setError(null);
            }}
          >
            <option value="text-b64">Text → Base64</option>
            <option value="b64-text">Base64 → Text</option>
            <option value="file-b64">File → Base64</option>
            <option value="b64-file">Base64 → File</option>
          </select>
        </label>
        {mode === "b64-file" ? (
          <label>
            MIME type
            <input value={mime} onChange={(e) => setMime(e.target.value)} />
          </label>
        ) : null}
      </div>

      {mode === "file-b64" ? (
        <DropZone
          accept="*/*"
          onFiles={(files) => void onFile(files)}
          hint="Drop any file to encode"
        />
      ) : (
        <label>
          Input
          <textarea
            className="code-area"
            rows={8}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={mode.startsWith("b64") ? "Paste Base64…" : "Paste text…"}
          />
        </label>
      )}

      <div className="tool-actions">
        {mode !== "file-b64" ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={!input.trim()}
            onClick={run}
          >
            Convert
          </button>
        ) : null}
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!output || mode === "b64-file"}
          onClick={() => void navigator.clipboard.writeText(output)}
        >
          Copy output
        </button>
      </div>

      {error ? <p className="error">{error}</p> : null}
      {output && mode !== "b64-file" ? (
        <label>
          Output
          <textarea className="code-area" rows={8} value={output} readOnly />
        </label>
      ) : null}
    </div>
  );
}
