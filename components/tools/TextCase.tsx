"use client";

import { useMemo, useState } from "react";
import { TryDemo } from "@/components/TryDemo";
import { SAMPLE_TEXT } from "@/lib/samples";
import { convertCase, type TextCase as CaseMode } from "@/lib/text-tools";

const MODES: { id: CaseMode; label: string }[] = [
  { id: "lower", label: "lower case" },
  { id: "upper", label: "UPPER CASE" },
  { id: "title", label: "Title Case" },
  { id: "camel", label: "camelCase" },
  { id: "pascal", label: "PascalCase" },
  { id: "snake", label: "snake_case" },
  { id: "kebab", label: "kebab-case" },
  { id: "constant", label: "CONSTANT_CASE" },
];

export function TextCaseTool() {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<CaseMode>("camel");

  const output = useMemo(
    () => (input ? convertCase(input, mode) : ""),
    [input, mode],
  );

  return (
    <div className="tool-panel">
      <header className="tool-panel__head">
        <h2>Text cases</h2>
        <p>Live convert between common identifier and title styles.</p>
      </header>

      <div className="tool-panel__actions-top">
        <TryDemo onClick={() => setInput(SAMPLE_TEXT)} />
      </div>

      <div className="control-grid">
        <label>
          Case
          <select value={mode} onChange={(e) => setMode(e.target.value as CaseMode)}>
            {MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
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
          placeholder="hello world example"
        />
      </label>

      <div className="tool-actions">
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!output}
          onClick={() => void navigator.clipboard.writeText(output)}
        >
          Copy output
        </button>
      </div>

      <label>
        Output
        <textarea className="code-area" rows={4} value={output} readOnly />
      </label>
    </div>
  );
}
