"use client";

import { noTextReason } from "./check";
import type { Material } from "../types";

/** The host refuses request bodies above 4.5 MB, so the server can only help with small files. */
const SERVER_MAX_BYTES = 4 * 1024 * 1024;

/**
 * Reads the slides in the browser, so the file never has to be uploaded and can be large.
 * If this browser can't run the parser, small files are sent to the server instead.
 */
export async function readFile(file: File): Promise<Material> {
  const kind = file.name.toLowerCase().endsWith(".pdf") ? "pdf" : "pptx";
  let slides;
  try {
    const buf = await file.arrayBuffer();
    slides = kind === "pdf" ? await (await import("./pdf")).parsePdf(buf) : await (await import("./pptx")).parsePptx(buf);
  } catch (e) {
    console.error(e);
    if (file.size <= SERVER_MAX_BYTES) return readOnServer(file);
    throw new Error("This file couldn't be read. Is it a valid .pptx or .pdf?");
  }
  const reason = noTextReason(kind, slides);
  if (reason) throw new Error(reason);
  return { fileName: file.name, kind, slides };
}

async function readOnServer(file: File): Promise<Material> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/parse", { method: "POST", body: form });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || "This file couldn't be read.");
  return j as Material;
}
