"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { ArrowUp, X } from "lucide-react";
import { anek } from "@/components/kinetic/font";
import { Dots } from "@/components/kinetic/layout";
import { repo } from "@/lib/db";
import { buildDataContext, type PuckDataContext } from "@/lib/puck/context-builder";
import "./puck.css";

const PUCK_IMG = "/puck.jpg";
const MEMORY_KEY = "puck_memory_docs";
const MEMORY_MAX = 12; // keep last 12 weeks

interface MemoryDoc {
  weekStart:   string;
  content:     string;
  generatedAt: string;
}

interface Message {
  role:    "user" | "assistant";
  content: string;
}

function getThisWeekStart(): string {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay());
  return d.toISOString().split("T")[0];
}

function loadMemoryDocs(): MemoryDoc[] {
  try {
    return JSON.parse(localStorage.getItem(MEMORY_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function saveMemoryDocs(docs: MemoryDoc[]) {
  localStorage.setItem(MEMORY_KEY, JSON.stringify(docs.slice(-MEMORY_MAX)));
}

function formatMemoryDocs(docs: MemoryDoc[]): string {
  if (!docs.length) return "";
  return docs
    .slice(-8)
    .map(d => `[Week of ${d.weekStart}]\n${d.content}`)
    .join("\n\n");
}

export function PuckWidget() {
  const [open,        setOpen]        = useState(false);
  const [messages,    setMessages]    = useState<Message[]>([]);
  const [input,       setInput]       = useState("");
  const [loading,     setLoading]     = useState(false);
  const [dataLoaded,  setDataLoaded]  = useState(false);
  const [imgError,    setImgError]    = useState(false);
  const [dataFailed,  setDataFailed]  = useState(false);

  const dataCtxRef    = useRef<string>("");
  const memoryDocsRef = useRef<MemoryDoc[]>([]);
  const bottomRef     = useRef<HTMLDivElement>(null);
  const inputRef      = useRef<HTMLInputElement>(null);

  // Load all dashboard data once
  const loadData = useCallback(async () => {
    if (dataLoaded) return;
    setDataFailed(false);
    try {
      const [
        entries, problems, movies, tvShows, books,
        clients, projects, tasks, timeLogs, habits, shipLogs,
      ] = await Promise.all([
        repo.listJournalEntries(),
        repo.listProblemLogs(),
        repo.listMovies(),
        repo.listTvShows(),
        repo.listBooks(),
        repo.listClients(),
        repo.listProjects(),
        repo.listTasks(),
        repo.listTimeLogs(),
        repo.listJournalHabits(),
        repo.listShipLogs(),
      ]);

      const ctx: PuckDataContext = {
        entries, problems, movies, tvShows, books,
        clients, projects, tasks, timeLogs, habits, shipLogs,
      };
      dataCtxRef.current = buildDataContext(ctx);
      setDataLoaded(true);

      // Check if memory doc is stale (older than 7 days or missing for this week)
      const docs = loadMemoryDocs();
      memoryDocsRef.current = docs;
      const weekStart = getThisWeekStart();
      const hasThisWeek = docs.some(d => d.weekStart === weekStart);

      if (!hasThisWeek && dataCtxRef.current) {
        generateMemoryDoc(weekStart, dataCtxRef.current, docs);
      }
    } catch (err) {
      console.error("[Puck] failed to load data:", err);
      setDataFailed(true);
    }
  }, [dataLoaded]);

  async function generateMemoryDoc(weekStart: string, dataContext: string, existingDocs: MemoryDoc[]) {
    try {
      const res = await fetch("/api/puck/memory", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ dataContext, weekStart }),
      });
      if (!res.ok) return;
      const { doc } = await res.json();
      if (!doc) return;
      const newDoc: MemoryDoc = { weekStart, content: doc, generatedAt: new Date().toISOString() };
      const updated = [...existingDocs.filter(d => d.weekStart !== weekStart), newDoc];
      memoryDocsRef.current = updated;
      saveMemoryDocs(updated);
    } catch {
      // silent fail — memory is bonus, not critical
    }
  }

  // Open panel
  function handleOpen() {
    setOpen(true);
    loadData();
    if (messages.length === 0) {
      setMessages([{
        role:    "assistant",
        content: "Hmph! You finally showed up. I've been sitting on your shoulder this whole time, y'know. What do you want, big dummy? I'm ready to dig through all your data — movies, habits, journal, work... ask me anything!",
      }]);
    }
    setTimeout(() => inputRef.current?.focus(), 100);
  }

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Escape closes the panel
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open]);

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: Message = { role: "user", content: text };
    const history = messages.filter(m => m.role !== "assistant" || messages.indexOf(m) > 0);
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/puck/chat", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message:    text,
          history:    history.slice(-10),
          dataContext: dataCtxRef.current,
          memoryDocs: formatMemoryDocs(memoryDocsRef.current),
        }),
      });

      if (!res.ok) {
        const err = await res.text();
        setMessages(prev => [...prev, { role: "assistant", content: `Waaah! Something broke! "${err}" — this is SO not my fault.` }]);
        return;
      }

      const { reply } = await res.json();
      setMessages(prev => [...prev, { role: "assistant", content: reply ?? "..." }]);
    } catch {
      setMessages(prev => [...prev, { role: "assistant", content: "Eeeek! Connection died. That's not on me, I swear. Try again?" }]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }

  const face = (
    <span className="pk-face" aria-hidden>
      {imgError ? "P" : <Image src={PUCK_IMG} alt="" width={96} height={96} onError={() => setImgError(true)} />}
    </span>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className={`pk ${anek.className}`}>
        <AnimatePresence>
          {open && (
            <motion.section className="pk-panel" role="dialog" aria-label="Chat with Puck"
              initial={{ opacity: 0, scale: 0.4, rotate: 8 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.16 } }}
              transition={{ type: "spring", stiffness: 330, damping: 24 }}>
              <header className="pk-head">
                {face}
                <div>
                  <h2>Puck</h2>
                  <p>{dataFailed ? "Couldn't read your data" : dataLoaded ? "Has read your dashboard" : "Reading your dashboard"}</p>
                </div>
                <button type="button" className="pk-x" onClick={() => setOpen(false)} aria-label="Close chat"><X size={20} aria-hidden /></button>
              </header>
              <div className="pk-log" role="log" aria-live="polite">
                {messages.map((msg, i) => (
                  <motion.div key={i} className="pk-msg" data-mine={msg.role === "user"}
                    initial={{ opacity: 0, scale: 0.6, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 340, damping: 22 }}>
                    {msg.content}
                  </motion.div>
                ))}
                {loading && <div className="pk-msg"><span className="kx-wait">Thinking <Dots /></span></div>}
                <div ref={bottomRef} />
              </div>
              <form className="pk-form" onSubmit={(e) => { e.preventDefault(); sendMessage(); }}>
                <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} aria-label="Message for Puck" placeholder="Ask Puck anything" />
                <button type="submit" disabled={loading || !input.trim()} aria-label="Send"><ArrowUp size={22} strokeWidth={2.6} aria-hidden /></button>
              </form>
            </motion.section>
          )}
        </AnimatePresence>
        <button type="button" className="pk-open" onClick={open ? () => setOpen(false) : handleOpen} aria-label="Chat with Puck" aria-expanded={open}>{face}</button>
      </div>
    </MotionConfig>
  );
}
