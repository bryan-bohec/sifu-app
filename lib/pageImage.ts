"use client";

import { useEffect, useState } from "react";
import { loadFile } from "./files";

const WIDTH = 1200; // pixels; sharp in the drawer on a high-density screen

type Pdf = Awaited<ReturnType<typeof import("unpdf").getDocumentProxy>>;
let doc: { id: string; pdf: Promise<Pdf | null> } | null = null;
const images = new Map<string, Promise<string | null>>();

/** Opens the session's PDF once and keeps it until another session's is asked for. */
function openPdf(id: string) {
  if (doc?.id !== id) {
    images.clear();
    doc = {
      id,
      pdf: (async () => {
        const file = await loadFile(id);
        if (!file) return null;
        const { getDocumentProxy } = await import("unpdf");
        return getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
      })().catch(() => null),
    };
  }
  return doc.pdf;
}

function pageImage(id: string, n: number) {
  const key = `${id}:${n}`;
  const pdf = openPdf(id); // clears the cache when the session changes
  if (!images.has(key)) {
    images.set(
      key,
      (async () => {
        const p = await pdf;
        if (!p || n > p.numPages) return null;
        const { renderPageAsImage } = await import("unpdf");
        return (await renderPageAsImage(p, n, { width: WIDTH, format: "jpeg", quality: 0.9, toDataURL: true })) as string;
      })().catch((e) => {
        console.error(e);
        return null;
      }),
    );
  }
  return images.get(key)!;
}

/** A picture of one PDF page: undefined while it is drawn, null when there is none. */
export function usePageImage(id: string | undefined, n: number | null): string | null | undefined {
  const [got, setGot] = useState<{ key: string; src: string | null } | null>(null);
  const key = id && n ? `${id}:${n}` : "";
  useEffect(() => {
    if (!id || !n) return;
    let live = true;
    pageImage(id, n).then((src) => live && setGot({ key: `${id}:${n}`, src }));
    return () => {
      live = false;
    };
  }, [id, n]);
  if (!key) return null;
  return got?.key === key ? got.src : undefined;
}
