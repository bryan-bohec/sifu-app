import JSZip from "jszip";
import type { Slide } from "../types";

const decode = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, "&");

/** Extract paragraph text from DrawingML (<a:p> containing <a:t> runs). */
function drawingText(xml: string): string {
  const paras: string[] = [];
  for (const p of xml.match(/<a:p[ >][\s\S]*?<\/a:p>/g) ?? []) {
    const runs = [...p.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map((m) => decode(m[1]));
    const line = runs.join("").trim();
    if (line) paras.push(line);
  }
  return paras.join("\n");
}

function rels(xml: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const m of xml.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = m[0].match(/Id="([^"]+)"/)?.[1];
    const target = m[0].match(/Target="([^"]+)"/)?.[1];
    if (id && target) map.set(id, target);
  }
  return map;
}

/** Resolve "../notesSlides/x.xml" relative to a directory inside the zip. */
function resolve(dir: string, target: string): string {
  if (target.startsWith("/")) return target.slice(1);
  const parts = dir.split("/").filter(Boolean);
  for (const seg of target.split("/")) {
    if (seg === "..") parts.pop();
    else if (seg !== ".") parts.push(seg);
  }
  return parts.join("/");
}

export async function parsePptx(buf: ArrayBuffer): Promise<Slide[]> {
  const zip = await JSZip.loadAsync(buf);

  // Presentation order: presentation.xml <p:sldId r:id> -> rels -> slide path
  let slidePaths: string[] = [];
  const pres = await zip.file("ppt/presentation.xml")?.async("string");
  const presRels = await zip.file("ppt/_rels/presentation.xml.rels")?.async("string");
  if (pres && presRels) {
    const r = rels(presRels);
    slidePaths = [...pres.matchAll(/<p:sldId\b[^>]*r:id="([^"]+)"/g)]
      .map((m) => r.get(m[1]))
      .filter((t): t is string => !!t)
      .map((t) => resolve("ppt", t));
  }
  if (!slidePaths.length) {
    slidePaths = Object.keys(zip.files)
      .filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p))
      .sort((a, b) => Number(a.match(/(\d+)\.xml$/)![1]) - Number(b.match(/(\d+)\.xml$/)![1]));
  }

  const slides: Slide[] = [];
  for (let i = 0; i < slidePaths.length; i++) {
    const path = slidePaths[i];
    const xml = await zip.file(path)?.async("string");
    if (!xml) continue;
    let text = drawingText(xml);

    // Speaker notes often carry the lecturer's explanation — valuable context.
    const relPath = path.replace(/slides\/(slide\d+\.xml)$/, "slides/_rels/$1.rels");
    const relXml = await zip.file(relPath)?.async("string");
    if (relXml) {
      const notesTarget = [...rels(relXml).values()].find((t) => t.includes("notesSlide"));
      if (notesTarget) {
        const notesXml = await zip.file(resolve("ppt/slides", notesTarget))?.async("string");
        const notes = notesXml ? drawingText(notesXml).replace(/^\d+$/gm, "").trim() : "";
        if (notes) text += `\n[Speaker notes] ${notes}`;
      }
    }
    slides.push({ n: i + 1, text: text.trim() });
  }
  return slides;
}
