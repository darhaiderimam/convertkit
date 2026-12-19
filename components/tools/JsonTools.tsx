"use client";

import { useState } from "react";
import { DropZone } from "@/components/DropZone";
import { TryDemo } from "@/components/TryDemo";
import { downloadBlob } from "@/lib/download";
import { SAMPLE_JSON } from "@/lib/samples";
import { minifyJson, prettifyJson, validateJson } from "@/lib/text-tools";

export function JsonTools() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [ok, setOk] = useState<boolean | null>(null);

  async function onFiles(files: File[]) {
    const file = files[0];
    if (!file) return;
    setInput(await file.text());
    setOutput("");
    setMessage(null);
    setOk(null);
  }

  function run(kind: "pretty" | "minify" | "validate") {
    const result =
      kind === "pretty"
        ? prettifyJson(input)
        : kind === "minify"
          ? minifyJson(input)
          : validateJson(input);
    setOk(result.ok);
    setMessage(result.message);
    if (kind !== "validate") setOutput(result.output);
    else setOutput(result.ok ? input : "");
  }

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>JSON tools</h2>
        <p>Validate, prettify, or minify JSON in the browser.</p>
      </header>

      <div className="tool-panel__actions-top">
        <TryDemo
          onClick={() => {
            setInput(SAMPLE_JSON.trim());
            setOutput("");
            setMessage(null);
            setOk(null);
          }}
        />
      </div>

      <DropZone
        accept=".json,application/json,text/plain"
        onFiles={(files) => void onFiles(files)}
        hint="Drop a .json file, or paste below"
      />

      <label>
        Input
        <textarea
          className="code-area"
          rows={10}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='{ "ok": true, "block": "F" }'
        />
      </label>

      <div className="tool-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!input.trim()}
          onClick={() => run("pretty")}
        >
          Prettify
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!input.trim()}
          onClick={() => run("minify")}
        >
          Minify
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!input.trim()}
          onClick={() => run("validate")}
        >
          Validate
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!output}
          onClick={() =>
            downloadBlob(
              new Blob([output], { type: "application/json" }),
              "formatted.json",
            )
          }
        >
          Download
        </button>
      </div>

      {message ? (
        <p className={ok ? "hint" : "error"}>{message}</p>
      ) : null}

      {output ? (
        <label>
          Output
          <textarea className="code-area" rows={10} value={output} readOnly />
        </label>
      ) : null}
    </div>
  );
}
