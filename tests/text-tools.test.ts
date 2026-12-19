import { describe, expect, it } from "vitest";
import {
  base64ToText,
  convertCase,
  decodeUrl,
  encodeUrl,
  htmlToMarkdown,
  markdownToHtml,
  minifyJson,
  prettifyJson,
  textToBase64,
  validateJson,
  xmlToJson,
} from "@/lib/text-tools";

describe("text cases", () => {
  it("converts common styles", () => {
    expect(convertCase("hello world", "camel")).toBe("helloWorld");
    expect(convertCase("hello world", "snake")).toBe("hello_world");
    expect(convertCase("hello world", "kebab")).toBe("hello-world");
    expect(convertCase("hello_world", "pascal")).toBe("HelloWorld");
  });
});

describe("url codec", () => {
  it("round-trips component encoding", () => {
    const raw = "a b&c";
    expect(decodeUrl(encodeUrl(raw))).toBe(raw);
  });
});

describe("base64 text", () => {
  it("round-trips unicode text", () => {
    const raw = "ConvertKit · extras";
    expect(base64ToText(textToBase64(raw))).toBe(raw);
  });
});

describe("markdown/html", () => {
  it("renders markdown heading", () => {
    expect(markdownToHtml("# Hi")).toContain("<h1");
  });

  it("turns simple html into markdown", () => {
    expect(htmlToMarkdown("<h1>Hi</h1>")).toContain("Hi");
  });
});

describe("xml/json", () => {
  it("parses xml attributes", () => {
    const json = xmlToJson('<note type="memo"><to>Ada</to></note>');
    expect(json).toContain("Ada");
    expect(json).toContain("@_type");
  });
});

describe("json tools", () => {
  it("prettifies and minifies", () => {
    const pretty = prettifyJson('{"a":1}');
    expect(pretty.ok).toBe(true);
    expect(pretty.output).toContain("\n");
    const mini = minifyJson(pretty.output);
    expect(mini.ok).toBe(true);
    expect(mini.output).toBe('{"a":1}');
  });

  it("validates invalid json", () => {
    const result = validateJson("{bad");
    expect(result.ok).toBe(false);
  });
});
