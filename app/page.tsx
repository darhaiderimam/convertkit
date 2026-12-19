import { Studio } from "@/components/Studio";

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <h1 className="brand-hero">ConvertKit</h1>
        <p className="lede">
          Convert images, PDFs, and data in your browser. Pick a tool, drop a
          file, download the result — nothing is uploaded.
        </p>
      </section>
      <Studio />
    </>
  );
}
