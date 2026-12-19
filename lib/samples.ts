import { makeBlankPdf } from "@/lib/pdf-organize";

export const SAMPLE_CSV = `name,role,city
Ada Lovelace,Engineer,London
Grace Hopper,Admiral,New York
Alan Turing,Mathematician,Manchester
`;

export const SAMPLE_JSON = `{
  "product": "ConvertKit",
  "tools": ["images", "pdf", "data"],
  "browserOnly": true
}
`;

export const SAMPLE_MARKDOWN = `# ConvertKit

Browser **file toolbox** for quick conversions.

- Images
- PDFs
- Data

\`npm run dev\`
`;

export const SAMPLE_XML = `<?xml version="1.0"?>
<project name="ConvertKit">
  <tool kind="data">CSV</tool>
  <tool kind="pdf">Organize</tool>
</project>
`;

export const SAMPLE_TEXT = "hello convert kit demo";

export function makeSampleImageFile(
  name = "demo-gradient.png",
): Promise<File> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Canvas unavailable."));
      return;
    }
    const grad = ctx.createLinearGradient(0, 0, 960, 540);
    grad.addColorStop(0, "#101820");
    grad.addColorStop(1, "#e85d04");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = "#fffdf8";
    ctx.font = "700 48px Sora, sans-serif";
    ctx.fillText("ConvertKit", 48, 100);
    ctx.font = "400 24px IBM Plex Sans, sans-serif";
    ctx.fillText("Demo image · 960×540", 48, 150);

    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Could not build demo image."));
        return;
      }
      resolve(new File([blob], name, { type: "image/png" }));
    }, "image/png");
  });
}

export async function makeSamplePdfFile(
  pages = 3,
  name = "demo-pages.pdf",
): Promise<File> {
  const bytes = await makeBlankPdf(pages);
  const copy = new Uint8Array(bytes);
  return new File([copy.buffer], name, { type: "application/pdf" });
}
