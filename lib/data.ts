import { dump as yamlDump, load as yamlLoad } from "js-yaml";
import * as XLSX from "xlsx";

export type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue };

export function parseCsv(text: string): Record<string, string>[] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);
  if (!lines.length) return [];

  const rows = lines.map(splitCsvLine);
  const headers = rows[0]!.map((h, i) => h.trim() || `column_${i + 1}`);
  const out: Record<string, string>[] = [];

  for (let r = 1; r < rows.length; r += 1) {
    const cols = rows[r]!;
    const obj: Record<string, string> = {};
    headers.forEach((header, i) => {
      obj[header] = (cols[i] ?? "").trim();
    });
    out.push(obj);
  }
  return out;
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const headers: string[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key);
        headers.push(key);
      }
    }
  }
  const lines = [headers.map(escapeCsv).join(",")];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeCsv(stringifyCell(row[h]))).join(","));
  }
  return `${lines.join("\n")}\n`;
}

export function csvToJson(text: string, pretty = true): string {
  const rows = parseCsv(text);
  return pretty ? `${JSON.stringify(rows, null, 2)}\n` : `${JSON.stringify(rows)}\n`;
}

export function jsonToCsv(text: string): string {
  const parsed = JSON.parse(text) as unknown;
  const rows = normalizeJsonRows(parsed);
  return toCsv(rows);
}

export function jsonToYaml(text: string): string {
  const parsed = JSON.parse(text) as unknown;
  return yamlDump(parsed, {
    lineWidth: 100,
    noRefs: true,
    sortKeys: false,
  });
}

export function yamlToJson(text: string, pretty = true): string {
  const parsed = yamlLoad(text) as unknown;
  if (parsed === undefined) throw new Error("YAML is empty.");
  return pretty ? `${JSON.stringify(parsed, null, 2)}\n` : `${JSON.stringify(parsed)}\n`;
}

export function xlsxToCsv(buffer: ArrayBuffer, sheetIndex = 0): {
  csv: string;
  sheetName: string;
  sheetNames: string[];
} {
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetNames = workbook.SheetNames;
  if (!sheetNames.length) throw new Error("Workbook has no sheets.");
  const idx = Math.min(Math.max(0, sheetIndex), sheetNames.length - 1);
  const sheetName = sheetNames[idx]!;
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) throw new Error(`Missing sheet: ${sheetName}`);
  const csv = XLSX.utils.sheet_to_csv(sheet);
  return { csv, sheetName, sheetNames };
}

function normalizeJsonRows(parsed: unknown): Record<string, unknown>[] {
  if (Array.isArray(parsed)) {
    if (!parsed.length) return [];
    if (parsed.every((row) => row && typeof row === "object" && !Array.isArray(row))) {
      return parsed as Record<string, unknown>[];
    }
    throw new Error("JSON array must contain objects to become CSV rows.");
  }
  if (parsed && typeof parsed === "object") {
    return [parsed as Record<string, unknown>];
  }
  throw new Error("JSON must be an object or an array of objects.");
}

function stringifyCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function escapeCsv(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  out.push(cur);
  return out;
}
