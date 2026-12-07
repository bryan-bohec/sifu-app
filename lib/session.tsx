"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { deleteFile } from "./files";
import { settle } from "./flow";
import type { AgentContext, Session, Stage } from "./types";

const STORE_KEY = "sifu.sessions.v1";
const CURRENT_KEY = "sifu.current.v1";
const MAX_SAVED = 20;

type Store = Record<string, Session>;

function readStore(): Store {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || "{}") as Store;
  } catch {
    return {};
  }
}

function writeStore(store: Store) {
  try {
    const kept = Object.values(store)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, MAX_SAVED);
    localStorage.setItem(STORE_KEY, JSON.stringify(Object.fromEntries(kept.map((s) => [s.id, s]))));
  } catch {
    /* storage full or blocked — the session still works in memory */
  }
}

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function emptySession(demo: boolean): Session {
  const now = Date.now();
  return {
    id: newId(),
    createdAt: now,
    updatedAt: now,
    demo,
    stage: "upload",
    brainstorm: [],
    debate: [],
    debateStep: 0,
    followup: [],
    followupStep: 0,
  };
}

type Ctx = {
  ready: boolean;
  session: Session | null;
  history: Session[];
  start: (s: Session) => void;
  update: (fn: (s: Session) => Session) => void;
  resume: (id: string) => Session | null;
  remove: (id: string) => void;
};

const SessionContext = createContext<Ctx | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [history, setHistory] = useState<Session[]>([]);
  const sessionRef = useRef<Session | null>(null);

  const refreshHistory = () =>
    setHistory(
      Object.values(readStore())
        .filter((s) => s.topic)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    );

  useEffect(() => {
    const store = readStore();
    let current: string | null = null;
    try {
      current = localStorage.getItem(CURRENT_KEY);
    } catch {}
    if (current && store[current]) {
      sessionRef.current = settle(store[current]);
      setSession(sessionRef.current);
    }
    refreshHistory();
    setReady(true);
  }, []);

  const persist = (s: Session) => {
    const store = readStore();
    store[s.id] = s;
    writeStore(store);
    try {
      localStorage.setItem(CURRENT_KEY, s.id);
    } catch {}
  };

  const start = useCallback((s: Session) => {
    sessionRef.current = s;
    setSession(s);
    persist(s);
    refreshHistory();
  }, []);

  /** Functional update against the latest state; safe to call from async callbacks. */
  const update = useCallback((fn: (s: Session) => Session) => {
    const prev = sessionRef.current;
    if (!prev) return;
    const next = { ...fn(prev), updatedAt: Date.now() };
    sessionRef.current = next;
    setSession(next);
    persist(next);
    if (next.stage !== prev.stage) refreshHistory();
  }, []);

  const resume = useCallback((id: string) => {
    const saved = readStore()[id];
    if (!saved) return null;
    const s = settle(saved);
    sessionRef.current = s;
    setSession(s);
    try {
      localStorage.setItem(CURRENT_KEY, id);
    } catch {}
    return s;
  }, []);

  const remove = useCallback((id: string) => {
    const store = readStore();
    delete store[id];
    deleteFile(id);
    writeStore(store);
    refreshHistory();
  }, []);

  const value = useMemo(
    () => ({ ready, session, history, start, update, resume, remove }),
    [ready, session, history, start, update, resume, remove],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}

export function agentContext(s: Session): AgentContext {
  return {
    slides: s.material?.slides ?? [],
    course: s.course,
    subjectType: s.subjectType,
    topic: s.topic && { question: s.topic.question, slides: s.topic.slides, positions: s.topic.positions },
    position: s.position,
    opponents: s.opponents,
    reason: s.reason,
  };
}

export const STAGE_ROUTE: Record<Stage, string> = {
  upload: "/",
  analyze: "/analyze",
  topics: "/topics",
  brainstorm: "/brainstorm",
  position: "/position",
  debate: "/debate",
  followup: "/followup",
  quiz: "/quiz",
  summary: "/summary",
  done: "/summary",
};
