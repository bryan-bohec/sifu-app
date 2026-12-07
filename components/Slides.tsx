"use client";

import { createContext, Fragment, useCallback, useContext, useEffect, useState } from "react";
import { useSession } from "@/lib/session";
import { usePageImage } from "@/lib/pageImage";
import { Icon } from "./icons";

type Ctx = { open: (n: number) => void; exists: (n: number) => boolean };
const SlidesContext = createContext<Ctx>({ open: () => {}, exists: () => false });

/** Provides a side drawer that shows the text of a cited slide/page. */
export function SlidesProvider({ children }: { children: React.ReactNode }) {
  const { session } = useSession();
  const material = session?.material;
  const [current, setCurrent] = useState<number | null>(null);
  const slide = material?.slides.find((s) => s.n === current);
  const total = material?.slides.length ?? 0;
  const unit = material?.kind === "pdf" ? "Page" : "Slide";

  const exists = useCallback((n: number) => !!material?.slides.some((s) => s.n === n), [material]);

  useEffect(() => {
    if (current === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCurrent(null);
      if (e.key === "ArrowRight" && current < total) setCurrent(current + 1);
      if (e.key === "ArrowLeft" && current > 1) setCurrent(current - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, total]);

  return (
    <SlidesContext.Provider value={{ open: setCurrent, exists }}>
      {children}
      {current !== null && material && (
        <>
          <div className="drawer-backdrop" onClick={() => setCurrent(null)} />
          <aside className="drawer" role="dialog" aria-label={`${unit} ${current} of ${total}`}>
            <div className="drawer-head">
              <div>
                <p className="drawer-file">
                  <Icon name="slides" size={16} />
                  {material.fileName}
                </p>
                <h2 className="drawer-title">
                  {unit} {current} <span className="drawer-total">of {total}</span>
                </h2>
              </div>
              <button className="icon-btn" onClick={() => setCurrent(null)} aria-label="Close" autoFocus>
                <Icon name="x" />
              </button>
            </div>
            <div className="drawer-body">
              <SlideView key={current} n={current} text={slide?.text ?? ""} unit={unit} />
            </div>
            <div className="drawer-nav">
              <button className="btn btn-secondary btn-sm" disabled={current <= 1} onClick={() => setCurrent(current - 1)}>
                <Icon name="arrowLeft" size={16} />
                Previous
              </button>
              <button className="btn btn-secondary btn-sm" disabled={current >= total} onClick={() => setCurrent(current + 1)}>
                Next
                <Icon name="arrowRight" size={16} />
              </button>
            </div>
          </aside>
        </>
      )}
    </SlidesContext.Provider>
  );
}

/** The cited slide: a picture of the PDF page when this browser has the file, its text otherwise. */
function SlideView({ n, text, unit }: { n: number; text: string; unit: string }) {
  const { session } = useSession();
  const kind = session?.material?.kind;
  const src = usePageImage(session?.id, kind === "pdf" ? n : null);
  if (src === undefined) return <div className="slide-wait" role="status" aria-label={`Loading ${unit.toLowerCase()} ${n}`} />;
  if (src) {
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn in the browser, nothing to optimize */}
        <img className="slide-image" src={src} alt={`${unit} ${n}${text ? `: ${text.slice(0, 120)}` : ""}`} />
        {text && (
          <details className="slide-text">
            <summary>Show the text</summary>
            <p>{text}</p>
          </details>
        )}
      </>
    );
  }
  const [body, notes] = text.split("\n[Speaker notes] ");
  const [title, ...lines] = body.split("\n").filter((l) => l.trim());
  return (
    <>
      <div className="slide-card">
        {title ? <h3>{title}</h3> : <p className="muted">This {unit.toLowerCase()} has no text.</p>}
        {lines.map((l, i) => (
          <p key={i}>{l}</p>
        ))}
      </div>
      {notes && (
        <p className="slide-notes">
          <b>Speaker notes:</b> {notes}
        </p>
      )}
      {kind === "pptx" && <p className="slide-notes muted">To see your slides as pictures, upload them as a PDF.</p>}
    </>
  );
}

export function SlideChip({ n }: { n: number }) {
  const { open, exists } = useContext(SlidesContext);
  const { session } = useSession();
  if (!exists(n)) return null;
  const pdf = session?.material?.kind === "pdf";
  const unit = pdf ? "p." : "Slide";
  return (
    <button type="button" className="chip" onClick={() => open(n)} title={`Read ${pdf ? "page" : "slide"} ${n} of your material`}>
      {unit} {n}
    </button>
  );
}

export function SlideChips({ slides, max = Infinity }: { slides?: number[]; max?: number }) {
  if (!slides?.length) return null;
  const all = [...new Set(slides)];
  return (
    <>
      {all.slice(0, max).map((n) => (
        <SlideChip key={n} n={n} />
      ))}
      {all.length > max && ` and ${all.length - max} more`}
    </>
  );
}

const CITE = /\[(?:Slides?|Pages?|p\.)\s*([\d\s,–\-and&]+)\]/gi;

function parseNums(s: string): number[] {
  const out: number[] = [];
  for (const part of s.split(/,|and|&/)) {
    const range = part.split(/[–-]/).map((x) => parseInt(x.trim(), 10));
    if (range.length === 2 && range.every(Number.isFinite) && range[1] >= range[0] && range[1] - range[0] < 10) {
      for (let i = range[0]; i <= range[1]; i++) out.push(i);
    } else if (Number.isFinite(range[0])) out.push(range[0]);
  }
  return out;
}

function renderBold(text: string, key: string) {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 ? <strong key={`${key}-${i}`}>{part}</strong> : <Fragment key={`${key}-${i}`}>{part}</Fragment>,
  );
}

/** Renders agent text, turning [Slide n] citations into clickable chips. */
export function RichText({ text }: { text: string }) {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(CITE)) {
    nodes.push(...renderBold(text.slice(last, m.index), `t${i}`));
    nodes.push(<SlideChips key={`c${i}`} slides={parseNums(m[1])} />);
    last = m.index! + m[0].length;
    i++;
  }
  nodes.push(...renderBold(text.slice(last), "end"));
  return <>{nodes}</>;
}
