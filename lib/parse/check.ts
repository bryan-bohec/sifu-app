import type { Slide } from "../types";

/** Why a parsed file can't be used, in words for the student; null when it is fine. */
export function noTextReason(kind: "pptx" | "pdf", slides: Slide[]): string | null {
  const chars = slides.reduce((n, s) => n + s.text.length, 0);
  if (slides.length && chars >= 80) return null;
  return kind === "pdf"
    ? "We couldn't find any text in this PDF. It may be a scanned document; try exporting the slides as .pptx or a text-based PDF."
    : "We couldn't find any text in these slides. Make sure the slides contain text, not only images.";
}
