import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import {
  csvToJson,
  jsonToCsv,
  jsonToYaml,
  parseCsv,
  xlsxToCsv,
  yamlToJson,
} from "@/lib/data";

describe("CSV ↔ JSON", () => {
  it("parses headered CSV", () => {
    const rows = parseCsv("name,email\nAda,ada@example.com\n");
    expect(rows).toEqual([{ name: "Ada", email: "ada@example.com" }]);
  });

  it("round-trips CSV to JSON to CSV", () => {
    const csv = "name,role\nAda,Engineer\n";
    const json = csvToJson(csv);
    const back = jsonToCsv(json);
    expect(parseCsv(back)).toEqual(parseCsv(csv));
  });

  it("handles quoted commas", () => {
    const rows = parseCsv('city,note\n"Austin, TX","hello, world"\n');
    expect(rows[0]).toEqual({ city: "Austin, TX", note: "hello, world" });
  });
});

describe("JSON ↔ YAML", () => {
  it("round-trips object", () => {
    const json = '{\n  "service": "convertkit",\n  "block": "B"\n}\n';
    const yml = jsonToYaml(json);
    expect(yml).toContain("service: convertkit");
    const back = yamlToJson(yml);
    expect(JSON.parse(back)).toEqual(JSON.parse(json));
  });
});

describe("XLSX → CSV", () => {
  it("exports the first sheet", () => {
    const sheet = XLSX.utils.aoa_to_sheet([
      ["name", "score"],
      ["Ada", 10],
      ["Grace", 12],
    ]);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "Scores");
    const buffer = XLSX.write(book, { type: "array", bookType: "xlsx" });
    const { csv, sheetName, sheetNames } = xlsxToCsv(buffer, 0);
    expect(sheetName).toBe("Scores");
    expect(sheetNames).toEqual(["Scores"]);
    expect(csv).toContain("name,score");
    expect(csv).toContain("Ada,10");
  });
});
