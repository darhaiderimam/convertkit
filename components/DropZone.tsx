"use client";

import { useCallback, useState } from "react";

type Props = {
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  hint?: string;
};

export function DropZone({
  accept = "image/*",
  multiple = false,
  onFiles,
  hint = "Drop images here, or click to browse",
}: Props) {
  const [over, setOver] = useState(false);

  const take = useCallback(
    (list: FileList | null) => {
      if (!list?.length) return;
      const files = Array.from(list);
      onFiles(multiple ? files : [files[0]!]);
    },
    [multiple, onFiles],
  );

  return (
    <label
      className={`dropzone ${over ? "dropzone--over" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer.files);
      }}
    >
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        hidden
        onChange={(e) => {
          take(e.target.files);
          e.target.value = "";
        }}
      />
      <span className="dropzone__mark">Drop</span>
      <span className="dropzone__hint">{hint}</span>
    </label>
  );
}
