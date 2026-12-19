"use client";

import { formatBytes } from "@/lib/download";

export function FileChip({
  file,
  onClear,
}: {
  file: File;
  onClear?: () => void;
}) {
  return (
    <div className="file-chip">
      <div>
        <strong>{file.name}</strong>
        <span>
          {formatBytes(file.size)}
          {file.type ? ` · ${file.type}` : ""}
        </span>
      </div>
      {onClear ? (
        <button type="button" className="btn btn-ghost" onClick={onClear}>
          Clear
        </button>
      ) : null}
    </div>
  );
}
