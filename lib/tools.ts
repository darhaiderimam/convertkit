export type ToolId =
  | "convert"
  | "resize"
  | "compress"
  | "image-pdf"
  | "csv-json"
  | "json-yaml"
  | "xlsx-csv"
  | "pdf-organize"
  | "pdf-edit"
  | "pdf-optimize"
  | "pdf-images"
  | "base64"
  | "md-html"
  | "xml-json"
  | "text-case"
  | "url-codec"
  | "json-tools";

export type ToolGroup = "images" | "pdf" | "data" | "text";

export type ToolMeta = {
  id: ToolId;
  label: string;
  blurb: string;
  group: ToolGroup;
};

export const GROUPS: { id: ToolGroup; label: string }[] = [
  { id: "images", label: "Images" },
  { id: "pdf", label: "PDF" },
  { id: "data", label: "Data" },
  { id: "text", label: "Text & code" },
];

export const TOOLS: ToolMeta[] = [
  { id: "convert", label: "Convert", blurb: "PNG, JPG, WebP", group: "images" },
  { id: "resize", label: "Resize", blurb: "Scale or fit a box", group: "images" },
  { id: "compress", label: "Compress", blurb: "Shrink when possible", group: "images" },
  { id: "image-pdf", label: "Image → PDF", blurb: "Pages from images", group: "images" },

  { id: "pdf-organize", label: "Organize", blurb: "Merge, split, reorder", group: "pdf" },
  { id: "pdf-edit", label: "Edit", blurb: "Watermark, signature, meta", group: "pdf" },
  { id: "pdf-optimize", label: "Optimize", blurb: "Compress, grayscale", group: "pdf" },
  { id: "pdf-images", label: "PDF → Images", blurb: "Export page images", group: "pdf" },

  { id: "csv-json", label: "CSV ↔ JSON", blurb: "Tables either way", group: "data" },
  { id: "json-yaml", label: "JSON ↔ YAML", blurb: "Config round-trip", group: "data" },
  { id: "xlsx-csv", label: "XLSX → CSV", blurb: "Sheet to CSV", group: "data" },
  { id: "xml-json", label: "XML ↔ JSON", blurb: "Markup to objects", group: "data" },

  { id: "base64", label: "Base64", blurb: "Encode text or files", group: "text" },
  { id: "md-html", label: "Markdown ↔ HTML", blurb: "Docs either way", group: "text" },
  { id: "text-case", label: "Text cases", blurb: "camel, snake, kebab…", group: "text" },
  { id: "url-codec", label: "URL encode", blurb: "Encode and decode", group: "text" },
  { id: "json-tools", label: "JSON tools", blurb: "Pretty, minify, check", group: "text" },
];

export function groupOf(id: ToolId): ToolGroup {
  return TOOLS.find((t) => t.id === id)?.group ?? "images";
}
