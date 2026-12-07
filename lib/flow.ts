// Where the student is, how far they have got, and what they can go back to (pure helpers).
import type { Msg, Session, Stage } from "./types";

const ORDER: Stage[] = ["upload", "analyze", "topics", "brainstorm", "position", "debate", "followup", "quiz", "summary", "done"];
const rank = (s: Stage) => ORDER.indexOf(s);

/** The further of two stages, so revisiting an earlier page never undoes progress. */
export const furthest = (a: Stage, b: Stage): Stage => (rank(a) >= rank(b) ? a : b);

/** True once the student has moved on from this page. */
export const isPast = (stage: Stage, page: Stage) => rank(stage) > rank(page);

type Page = { stage: Stage; route: string; step: string; name: string };
const PAGES: Page[] = [
  { stage: "topics", route: "/topics", step: "Prepare", name: "questions" },
  { stage: "brainstorm", route: "/brainstorm", step: "Prepare", name: "brainstorm" },
  { stage: "position", route: "/position", step: "Prepare", name: "side choice" },
  { stage: "debate", route: "/debate", step: "Debate", name: "debate" },
  { stage: "followup", route: "/followup", step: "Debate", name: "follow-up questions" },
  { stage: "quiz", route: "/quiz", step: "Quiz", name: "quiz" },
  { stage: "summary", route: "/summary", step: "Reflect", name: "feedback" },
];

export const pageOf = (route: string) => PAGES.find((p) => p.route === route);
export const previousPage = (route: string): Page | undefined => PAGES[PAGES.findIndex((p) => p.route === route) - 1];

/** The furthest page reached, when the student is looking at an earlier one. */
export function aheadOf(route: string, stage: Stage): Page | undefined {
  const here = pageOf(route);
  const there = [...PAGES].reverse().find((p) => rank(p.stage) <= rank(stage));
  return here && there && rank(there.stage) > rank(here.stage) ? there : undefined;
}

export type Step = { label: string; state: "done" | "current" | "open" | "todo"; href?: string };

/** The progress bar: every step the student has reached is a link, except the one on screen. */
export function progress(route: string, stage: Stage): Step[] {
  const here = pageOf(route)?.step ?? PAGES[0].step;
  return [...new Set(PAGES.map((p) => p.step))].map((label) => {
    const pages = PAGES.filter((p) => p.step === label);
    const reached = rank(pages[0].stage) <= rank(stage);
    if (label === here) return { label, state: "current" };
    if (!reached) return { label, state: "todo" };
    const finished = rank(pages.at(-1)!.stage) < rank(stage);
    return { label, state: finished ? "done" : "open", href: pages[0].route };
  });
}

/** Drops replies that were cut off or failed before the page was (re)opened; the page asks for them again. */
export function settle<T extends Pick<Session, "brainstorm" | "debate" | "followup">>(s: T): T {
  const kept = (ms: Msg[]) => ms.filter((m) => !m.pending && !m.error);
  return { ...s, brainstorm: kept(s.brainstorm), debate: kept(s.debate), followup: kept(s.followup) };
}
