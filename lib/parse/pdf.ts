import { extractText, getDocumentProxy } from "unpdf";
import type { Slide } from "../types";

/** Each PDF page becomes one "slide" so citations work the same way. */
export async function parsePdf(buf: ArrayBuffer): Promise<Slide[]> {
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  const { text } = await extractText(pdf, { mergePages: false });
  return (text as string[]).map((t, i) => ({
    n: i + 1,
    text: t
      .replace(/[ \t]+/g, " ")
      // Collapse letter-spaced headings: "T H E S I S" -> "THESIS"
      .replace(/\b(?:\p{L} ){3,}\p{L}\b/gu, (m) => m.replace(/ /g, ""))
      .replace(/\n{3,}/g, "\n\n")
      .trim(),
  }));
}
