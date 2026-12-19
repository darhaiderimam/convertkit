"use client";

import { useState } from "react";
import { decodeUrl, encodeUrl } from "@/lib/text-tools";

type Mode = "encode" | "decode";

export function UrlCodec() {
  const [mode, setMode] = useState<Mode>("encode");
  const [component, setComponent] = useState(true);
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);

  function run() {
    setError(null);
    try {
      setOutput(
        mode === "encode"
          ? encodeUrl(input, component)
          : decodeUrl(input, component),
      );
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "URL convert failed.");
    }
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>URL encode / decode</h2>
        <p>Percent-encode query values or whole URIs, and decode them back.</p>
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
            <option value="encode">Encode</option>
            <option value="decode">Decode</option>
          </select>
        </label>
        <label>
          Style
          <select
            value={component ? "component" : "uri"}
            onChange={(e) => setComponent(e.target.value === "component")}
          >
            <option value="component">Component (encodeURIComponent)</option>
            <option value="uri">Full URI (encodeURI)</option>
          </select>
        </label>
      </div>

      <label>
        Input
        <textarea
          className="code-area"
          rows={6}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            mode === "encode"
              ? "hello world & friends"
              : "hello%20world%20%26%20friends"
          }
        />
      </label>

      <div className="tool-actions">
        <button type="button" className="btn btn-primary" disabled={!input} onClick={run}>
          Convert
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!output}
          onClick={() => void navigator.clipboard.writeText(output)}
        >
          Copy output
        </button>
      </div>
      {error ? <p className="error">{error}</p> : null}
      {output ? (
        <label>
          Output
          <textarea className="code-area" rows={6} value={output} readOnly />
        </label>
      ) : null}
    </div>
  );
}
