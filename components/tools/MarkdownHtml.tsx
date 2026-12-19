"use client";

import { useState } from "react";
import { DropZone } from "@/components/DropZone";
import { TryDemo } from "@/components/TryDemo";
import { downloadBlob } from "@/lib/download";
import { SAMPLE_MARKDOWN } from "@/lib/samples";
import { htmlToMarkdown, markdownToHtml } from "@/lib/text-tools";

type Direction = "md-html" | "html-md";

export function MarkdownHtml() {
  const [direction, setDirection] = useState<Direction>("md-html");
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
      setOutput(
        direction === "md-html" ? markdownToHtml(input) : htmlToMarkdown(input),
      );
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Convert failed.");
    }
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>Markdown ↔ HTML</h2>
        <p>Convert Markdown to HTML and HTML back to Markdown.</p>
      </header>

      <div className="tool-panel__actions-top">
        <TryDemo
          onClick={() => {
            setDirection("md-html");
            setInput(SAMPLE_MARKDOWN.trim());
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
            <option value="md-html">Markdown → HTML</option>
            <option value="html-md">HTML → Markdown</option>
          </select>
        </label>
      </div>

      <DropZone
        accept=".md,.markdown,.html,.htm,text/markdown,text/html,text/plain"
        onFiles={(files) => void onFiles(files)}
        hint="Drop a .md / .html file, or paste below"
      />

      <label>
        Input
        <textarea
          className="code-area"
          rows={9}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            direction === "md-html"
              ? "# Hello\n\nConvert **Markdown** to HTML."
              : "<h1>Hello</h1><p>Convert <strong>HTML</strong> to Markdown.</p>"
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
                type: direction === "md-html" ? "text/html" : "text/markdown",
              }),
              direction === "md-html" ? "converted.html" : "converted.md",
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
