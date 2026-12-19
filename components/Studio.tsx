"use client";

import { useMemo, useState } from "react";
import { ImageCompress } from "@/components/tools/ImageCompress";
import { ImageConvert } from "@/components/tools/ImageConvert";
import { ImageResize } from "@/components/tools/ImageResize";
import { ImageToPdf } from "@/components/tools/ImageToPdf";
import { CsvJson } from "@/components/tools/CsvJson";
import { JsonYaml } from "@/components/tools/JsonYaml";
import { XlsxCsv } from "@/components/tools/XlsxCsv";
import { PdfOrganize } from "@/components/tools/PdfOrganize";
import { PdfEdit } from "@/components/tools/PdfEdit";
import { PdfOptimize } from "@/components/tools/PdfOptimize";
import { PdfToImages } from "@/components/tools/PdfToImages";
import { Base64Tool } from "@/components/tools/Base64Tool";
import { MarkdownHtml } from "@/components/tools/MarkdownHtml";
import { XmlJson } from "@/components/tools/XmlJson";
import { TextCaseTool } from "@/components/tools/TextCase";
import { UrlCodec } from "@/components/tools/UrlCodec";
import { JsonTools } from "@/components/tools/JsonTools";
import { GROUPS, TOOLS, groupOf, type ToolGroup, type ToolId } from "@/lib/tools";

export function Studio() {
  const [active, setActive] = useState<ToolId>("convert");
  const [openGroup, setOpenGroup] = useState<ToolGroup>(groupOf("convert"));

  const activeMeta = useMemo(
    () => TOOLS.find((t) => t.id === active) ?? TOOLS[0]!,
    [active],
  );

  const mobileTools = useMemo(
    () => TOOLS.filter((t) => t.group === openGroup),
    [openGroup],
  );

  function selectTool(id: ToolId) {
    setActive(id);
    setOpenGroup(groupOf(id));
  }

  return (
    <div className="studio">
      <div className="mobile-tools">
        <label className="mobile-tools__group">
          <span>Category</span>
          <select
            value={openGroup}
            onChange={(e) => {
              const next = e.target.value as ToolGroup;
              setOpenGroup(next);
              const first = TOOLS.find((t) => t.group === next);
              if (first) setActive(first.id);
            }}
          >
            {GROUPS.map((group) => (
              <option key={group.id} value={group.id}>
                {group.label}
              </option>
            ))}
          </select>
        </label>
        <div className="mobile-chips">
          {mobileTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              className={active === tool.id ? "active" : ""}
              onClick={() => selectTool(tool.id)}
            >
              {tool.label}
            </button>
          ))}
        </div>
      </div>

      <aside className="tool-rail">
        <p className="tool-rail__title">Tools</p>
        {GROUPS.map((group) => {
          const tools = TOOLS.filter((t) => t.group === group.id);
          const open = openGroup === group.id;
          return (
            <div
              key={group.id}
              className={`rail-group ${open ? "rail-group--open" : ""}`}
            >
              <button
                type="button"
                className="rail-group__toggle"
                aria-expanded={open}
                onClick={() => setOpenGroup(group.id)}
              >
                <span>{group.label}</span>
                <span className="rail-group__count">{tools.length}</span>
              </button>
              {open ? (
                <nav className="rail-group__nav">
                  {tools.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      className={active === tool.id ? "active" : ""}
                      onClick={() => selectTool(tool.id)}
                    >
                      {tool.label}
                    </button>
                  ))}
                </nav>
              ) : null}
            </div>
          );
        })}
      </aside>

      <section className="studio-main">
        <p className="studio-active-blurb">{activeMeta.blurb}</p>
        {active === "convert" ? <ImageConvert /> : null}
        {active === "resize" ? <ImageResize /> : null}
        {active === "compress" ? <ImageCompress /> : null}
        {active === "image-pdf" ? <ImageToPdf /> : null}
        {active === "csv-json" ? <CsvJson /> : null}
        {active === "json-yaml" ? <JsonYaml /> : null}
        {active === "xlsx-csv" ? <XlsxCsv /> : null}
        {active === "pdf-organize" ? <PdfOrganize /> : null}
        {active === "pdf-edit" ? <PdfEdit /> : null}
        {active === "pdf-optimize" ? <PdfOptimize /> : null}
        {active === "pdf-images" ? <PdfToImages /> : null}
        {active === "base64" ? <Base64Tool /> : null}
        {active === "md-html" ? <MarkdownHtml /> : null}
        {active === "xml-json" ? <XmlJson /> : null}
        {active === "text-case" ? <TextCaseTool /> : null}
        {active === "url-codec" ? <UrlCodec /> : null}
        {active === "json-tools" ? <JsonTools /> : null}
      </section>
    </div>
  );
}
