"use client";

// Keeps the student's PDFs in this browser (IndexedDB), so cited pages can be shown as pictures.
// Nothing is uploaded. Every call fails quietly: without the file, the page's text is shown instead.
const STORE = "files";
const KEEP = 6;

type Saved = { id: string; at: number; file: Blob };

const done = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

async function store(mode: IDBTransactionMode) {
  const open = indexedDB.open("sifu", 1);
  open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: "id" });
  return (await done(open)).transaction(STORE, mode).objectStore(STORE);
}

export async function saveFile(id: string, file: Blob) {
  try {
    await done((await store("readwrite")).put({ id, at: Date.now(), file } satisfies Saved));
    const all: Saved[] = await done((await store("readonly")).getAll());
    for (const old of all.sort((a, b) => b.at - a.at).slice(KEEP)) await deleteFile(old.id);
  } catch {}
}

export async function loadFile(id: string): Promise<Blob | null> {
  try {
    return ((await done((await store("readonly")).get(id))) as Saved | undefined)?.file ?? null;
  } catch {
    return null;
  }
}

export async function deleteFile(id: string) {
  try {
    await done((await store("readwrite")).delete(id));
  } catch {}
}
