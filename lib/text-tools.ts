import { marked } from "marked";
import TurndownService from "turndown";
import { XMLParser, XMLBuilder } from "fast-xml-parser";

export type TextCase =
  | "lower"
  | "upper"
  | "title"
  | "camel"
  | "pascal"
  | "snake"
  | "kebab"
  | "constant";

const turndown = new TurndownService({
  headingStyle: "atx",
  codeBlockStyle: "fenced",
});

export function markdownToHtml(md: string): string {
  return marked.parse(md, { async: false }) as string;
}

export function htmlToMarkdown(html: string): string {
  return turndown.turndown(html);
}

export function xmlToJson(xml: string, pretty = true): string {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
  });
  const parsed = parser.parse(xml);
  return pretty ? `${JSON.stringify(parsed, null, 2)}\n` : `${JSON.stringify(parsed)}\n`;
}

export function jsonToXml(jsonText: string): string {
  const parsed = JSON.parse(jsonText) as unknown;
  const builder = new XMLBuilder({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
    format: true,
    indentBy: "  ",
  });
  const body = builder.build(parsed);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${body}`;
}

export function convertCase(input: string, mode: TextCase): string {
  if (mode === "lower") return input.toLowerCase();
  if (mode === "upper") return input.toUpperCase();
  if (mode === "title") {
    return input
      .toLowerCase()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }

  const words = splitWords(input);
  if (!words.length) return "";

  if (mode === "snake") return words.map((w) => w.toLowerCase()).join("_");
  if (mode === "kebab") return words.map((w) => w.toLowerCase()).join("-");
  if (mode === "constant") return words.map((w) => w.toUpperCase()).join("_");
  if (mode === "pascal") return words.map(cap).join("");
  // camel
  return words
    .map((w, i) => (i === 0 ? w.toLowerCase() : cap(w)))
    .join("");
}

export function encodeUrl(text: string, component = true): string {
  return component ? encodeURIComponent(text) : encodeURI(text);
}

export function decodeUrl(text: string, component = true): string {
  return component ? decodeURIComponent(text) : decodeURI(text);
}

export type JsonToolResult =
  | { ok: true; output: string; message: string }
  | { ok: false; output: string; message: string };

export function prettifyJson(text: string): JsonToolResult {
  try {
    const parsed = JSON.parse(text) as unknown;
    return {
      ok: true,
      output: `${JSON.stringify(parsed, null, 2)}\n`,
      message: "Valid JSON · prettified",
    };
  } catch (err) {
    return {
      ok: false,
      output: "",
      message: err instanceof Error ? err.message : "Invalid JSON",
    };
  }
}

export function minifyJson(text: string): JsonToolResult {
  try {
    const parsed = JSON.parse(text) as unknown;
    return {
      ok: true,
      output: JSON.stringify(parsed),
      message: "Valid JSON · minified",
    };
  } catch (err) {
    return {
      ok: false,
      output: "",
      message: err instanceof Error ? err.message : "Invalid JSON",
    };
  }
}

export function validateJson(text: string): JsonToolResult {
  try {
    JSON.parse(text);
    return { ok: true, output: text, message: "Valid JSON" };
  } catch (err) {
    return {
      ok: false,
      output: text,
      message: err instanceof Error ? err.message : "Invalid JSON",
    };
  }
}

export function textToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

export function base64ToText(b64: string): string {
  const cleaned = b64.replace(/\s+/g, "");
  const binary = atob(cleaned);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export async function fileToBase64(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

export function base64ToBlob(b64: string, mime = "application/octet-stream"): Blob {
  const cleaned = b64.replace(/^data:[^;]+;base64,/, "").replace(/\s+/g, "");
  const binary = atob(cleaned);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: mime });
}

function splitWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_\-.]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function cap(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}
