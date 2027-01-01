"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, MessageSquareText, Send, X } from "lucide-react";
import { findAnswer, SUGGESTED_QUESTIONS } from "../lib/quick-answers";

type ChatMessage = {
  question: string;
  answer: string;
  source: string;
  title: string;
  command?: string;
  suggestions?: string[];
};

const PREVIEW_MS = 1700;
const INACTIVITY_MS = 10000;

export function QuickAnswers() {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previewTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const visible = open || preview;

  function clearPreviewTimer() {
    if (previewTimerRef.current !== null) {
      window.clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
  }

  function clearHideTimer() {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }

  function scheduleHide() {
    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null;
      setOpen(false);
    }, INACTIVITY_MS);
  }

  function close() {
    clearPreviewTimer();
    clearHideTimer();
    setPreview(false);
    setOpen(false);
  }

  function openPanel() {
    clearPreviewTimer();
    clearHideTimer();
    setPreview(false);
    setOpen(true);
  }

  function handlePointerEnter() {
    if (open) return;
    clearPreviewTimer();
    setPreview(true);
    previewTimerRef.current = window.setTimeout(() => {
      previewTimerRef.current = null;
      setPreview(false);
    }, PREVIEW_MS);
  }

  function handlePointerLeave() {
    clearPreviewTimer();
    if (!open) setPreview(false);
  }

  useEffect(() => () => {
    clearPreviewTimer();
    clearHideTimer();
  }, []);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    scheduleHide();
    return clearHideTimer;
  }, [open]);

  useEffect(() => {
    if (!open && !preview) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        clearPreviewTimer();
        clearHideTimer();
        setPreview(false);
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, preview]);

  useEffect(() => {
    if (!open && !preview) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      clearPreviewTimer();
      clearHideTimer();
      setPreview(false);
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, preview]);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const frame = requestAnimationFrame(() => {
      body.scrollTo({ top: body.scrollHeight, behavior: "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [messages, open]);

  function ask(question: string) {
    if (!open) {
      setPreview(false);
      setOpen(true);
    }
    scheduleHide();
    const result = findAnswer(question);
    setMessages((current) => [...current, {
      question,
      answer: result.answer,
      source: result.source,
      title: result.title,
      command: result.command,
      suggestions: result.suggestions,
    }]);
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = inputRef.current?.value.trim();
    if (!question) return;
    ask(question);
    event.currentTarget.reset();
  }

  async function copyCommand(command: string, index: number) {
    scheduleHide();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(command);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = command;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand("copy");
        textarea.remove();
        if (!copied) throw new Error("Clipboard copy failed");
      }
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex((current) => (current === index ? null : current)), 1400);
    } catch {
      setCopiedIndex(null);
    }
  }

  return <div ref={rootRef} className="quick-answers" onPointerEnter={handlePointerEnter} onPointerLeave={handlePointerLeave}>
    <AnimatePresence>
      {visible && <motion.div
        ref={panelRef}
        className={`quick-answers-panel${preview && !open ? " is-preview" : ""}`}
        role="dialog"
        aria-label="Quick answers chat"
        initial={{ opacity: 0, y: 14, scale: .97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: .98 }}
        transition={{ duration: .18 }}
        onPointerDown={() => { if (open) scheduleHide(); }}
        onPointerMove={() => { if (open) scheduleHide(); }}
        onKeyDown={() => { if (open) scheduleHide(); }}
        onClickCapture={() => { if (!open) openPanel(); }}
      >
        <div className="quick-answers-header"><div><span className="quick-answers-status" /><strong>Quick answers</strong><small>Grounded in project docs</small></div><button type="button" aria-label="Close quick answers" onClick={close}><X size={17} /></button></div>
        <div ref={bodyRef} className="quick-answers-body" aria-live="polite">
          <p className="quick-answers-intro">Hi! What would you like to know?</p>
          <div className="quick-answers-suggestions">{SUGGESTED_QUESTIONS.map((question) => <button type="button" key={question} onClick={() => ask(question)}>{question}</button>)}</div>
          {messages.map((message, index) => <div className="quick-answers-exchange" key={`${message.question}-${index}`}>
            <p className="quick-answers-question">{message.question}</p>
            <div className="quick-answers-reply">
              <p>{message.answer}</p>
              {message.command ? <div className="quick-answers-command"><code>{message.command}</code><button type="button" aria-label={copiedIndex === index ? "Command copied" : "Copy command"} onClick={() => copyCommand(message.command as string, index)}>{copiedIndex === index ? <Check size={14} /> : <Copy size={14} />}</button></div> : null}
              <span className="quick-answers-source">{message.source}</span>
              {message.suggestions?.length ? <div className="quick-answers-fallback">{message.suggestions.map((suggestion) => <button type="button" key={suggestion} onClick={() => ask(suggestion)}>{suggestion}</button>)}</div> : null}
            </div>
          </div>)}
        </div>
        <form className="quick-answers-form" onSubmit={submit}><input ref={inputRef} aria-label="Ask a question" placeholder="Ask about the CLI…" /><button type="submit" aria-label="Send question"><Send size={16} /></button></form>
      </motion.div>}
    </AnimatePresence>
    <button className="quick-answers-launcher" type="button" aria-expanded={open} aria-haspopup="dialog" onClick={() => (open ? close() : openPanel())}><MessageSquareText size={17} /><span>Quick answers</span></button>
  </div>;
}
