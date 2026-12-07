import type { Slide } from "./types";

const FULL_DECK_CHARS = 30_000;
const OVERVIEW_CHARS = 60_000;
const MAX_SLIDE_CHARS = 2_500;
const STOP = new Set(
  "the a an and or of to in on for is are was were be been it this that with as by at from but not can do does did have has had what which who how why when where your you our we they their its into than then also more most such so if about would could should".split(
    " ",
  ),
);

const tokens = (s: string) =>
  s
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 2 && !STOP.has(w));

/**
 * Pick the slides an agent should see. Small decks are sent whole; large ones
 * are ranked by keyword overlap with the query, always keeping `pinned` slides.
 */
export function selectSlides(slides: Slide[], query: string, pinned: number[] = [], k = 12): Slide[] {
  const total = slides.reduce((n, s) => n + s.text.length, 0);
  if (total <= FULL_DECK_CHARS) return slides;

  const q = new Set(tokens(query));
  const scored = slides.map((s) => {
    const t = tokens(s.text);
    const hits = t.filter((w) => q.has(w)).length;
    return { s, score: hits / Math.sqrt(t.length + 1) + (pinned.includes(s.n) ? 100 : 0) };
  });
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((x) => x.s)
    .sort((a, b) => a.n - b.n);
}

/**
 * Every slide, for a reader that has to judge what the whole deck is about. When the deck is too
 * long, the longest slides are trimmed (to one common length) and the short ones stay whole.
 */
export function overviewSlides(slides: Slide[], budget = OVERVIEW_CHARS): Slide[] {
  const fits = (cap: number) => slides.reduce((n, s) => n + Math.min(s.text.length, cap), 0) <= budget;
  const longest = Math.max(0, ...slides.map((s) => s.text.length));
  if (fits(longest)) return slides;
  let [lo, hi] = [0, longest];
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (fits(mid)) lo = mid;
    else hi = mid - 1;
  }
  return slides.map((s) => ({ ...s, text: s.text.slice(0, lo) }));
}

export function formatSlides(slides: Slide[]): string {
  return slides
    .filter((s) => s.text)
    .map((s) => `[Slide ${s.n}]\n${s.text.slice(0, MAX_SLIDE_CHARS)}`)
    .join("\n\n");
}
