"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  completeTerminalInput,
  createTerminalState,
  getPromptParts,
  runTerminalCommand,
  type TerminalLine,
  type TerminalState,
} from "../lib/virtual-terminal";

type TokenKind = "command" | "flag" | "string" | "reference" | "comment" | "plain";
type Token = { value: string; kind: TokenKind };
type Snippet = { label: string; language: string; lines: string[] };
type HistoryEntry = { id: number; path: string; command: string; lines: TerminalLine[] };

const snippets: Snippet[] = [
  {
    label: "READ",
    language: "jesuschrist",
    lines: ["$ jesus read John 3:16", "", "John 3:16", "For God so loved the world, that he gave", "his only begotten Son..."],
  },
  {
    label: "SEARCH",
    language: "jesuschrist",
    lines: ['$ jesus search "love one another"', "", "2 matches found", "John 13:34  A new commandment I give", "1 John 4:7  Beloved, let us love one another"],
  },
  {
    label: "TODAY",
    language: "jesuschrist",
    lines: ["$ jesus today", "", "Verse of the Day", "Thy word is a lamp unto my feet,", "and a light unto my path.", "— Psalm 119:105"],
  },
];

function tokenize(line: string): Token[] {
  if (!line) return [];
  return line.split(/(\s+)/).filter(Boolean).map((value, index) => {
    const kind: TokenKind = value.startsWith("$") || value === "jesus" ? "command"
      : value.startsWith("--") ? "flag"
        : value.startsWith('"') ? "string"
          : /^(John|Psalm|1|2|Genesis|Romans)/.test(value) ? "reference"
            : value.startsWith("—") ? "comment" : "plain";
    return { value, kind: index === 0 && value === "$" ? "command" : kind };
  });
}

export function CodeMorph() {
  const [snippetIndex, setSnippetIndex] = useState(0);
  const [visibleTokens, setVisibleTokens] = useState(Number.MAX_SAFE_INTEGER);
  const [showInteractive, setShowInteractive] = useState(false);
  const [terminalState, setTerminalState] = useState<TerminalState>(() => createTerminalState());
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [showIntro, setShowIntro] = useState(true);
  const [input, setInput] = useState("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef(0);
  const snippet = snippets[snippetIndex];
  const tokenLines = useMemo(() => snippet.lines.map(tokenize), [snippet]);
  const tokenCount = tokenLines.reduce((count, line) => count + line.length, 0);
  const prompt = getPromptParts(terminalState);

  useEffect(() => {
    const cycle = window.setInterval(() => setSnippetIndex((current) => (current + 1) % snippets.length), 6200);
    return () => window.clearInterval(cycle);
  }, []);

  useEffect(() => {
    setVisibleTokens(0);
    let token = 0;
    const reveal = window.setInterval(() => {
      token += 1;
      setVisibleTokens(token);
      if (token >= tokenCount) window.clearInterval(reveal);
    }, 48);
    return () => window.clearInterval(reveal);
  }, [snippetIndex, tokenCount]);

  useEffect(() => {
    if (!showInteractive) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [showInteractive]);

  useEffect(() => {
    if (!showInteractive) return;
    const node = scrollRef.current;
    if (!node) return;
    const frame = requestAnimationFrame(() => {
      node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [entries, showInteractive]);

  function runCommand(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextCommand = input.trim();
    if (!nextCommand) return;
    const currentPrompt = getPromptParts(terminalState);
    const result = runTerminalCommand(nextCommand, terminalState, commandHistory);
    setTerminalState(result.state);
    if (result.clear) {
      setEntries([]);
      setShowIntro(false);
    } else {
      const entry: HistoryEntry = {
        id: nextIdRef.current++,
        path: currentPrompt.path,
        command: nextCommand,
        lines: result.lines,
      };
      setEntries((current) => [...current.slice(-199), entry]);
    }
    setCommandHistory((current) => [...current, nextCommand]);
    setInput("");
    setHistoryIndex(null);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowUp") {
      if (commandHistory.length === 0) return;
      event.preventDefault();
      const nextIndex = historyIndex === null ? commandHistory.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIndex);
      setInput(commandHistory[nextIndex]);
      return;
    }
    if (event.key === "ArrowDown") {
      if (historyIndex === null) return;
      event.preventDefault();
      if (historyIndex >= commandHistory.length - 1) {
        setHistoryIndex(null);
        setInput("");
      } else {
        const nextIndex = historyIndex + 1;
        setHistoryIndex(nextIndex);
        setInput(commandHistory[nextIndex]);
      }
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      setInput(completeTerminalInput(input, terminalState));
      return;
    }
    if (event.ctrlKey && event.key.toLowerCase() === "l") {
      event.preventDefault();
      setEntries([]);
      setShowIntro(false);
      return;
    }
    if (event.ctrlKey && event.key.toLowerCase() === "c") {
      event.preventDefault();
      setInput("");
      setHistoryIndex(null);
    }
  }

  let tokenOffset = 0;

  return <div className="code-morph-wrap">
    <div className="code-morph-window" aria-label="jesuschrist terminal code preview">
      <div className="code-morph-bar">
        <span className="window-dot red" /><span className="window-dot yellow" /><span className="window-dot green" />
        <span className="code-morph-title">jesuschrist — {snippet.language}</span>
        <span className="code-morph-status"><span /> LIVE</span>
      </div>
      <div className="code-morph-toolbar"><span>~/scripture</span><span>{snippet.label} · {snippetIndex + 1}/{snippets.length}</span></div>
      <pre className="code-morph-code">{tokenLines.map((line, lineIndex) => {
        const rendered = line.map((token, tokenIndex) => {
          const index = tokenOffset + tokenIndex;
          const isVisible = index < visibleTokens;
          return <span className={`code-token code-token-${token.kind}`} key={`${snippetIndex}-${lineIndex}-${tokenIndex}`} style={{ opacity: isVisible ? 1 : .18 }}>{isVisible ? token.value : token.value.replace(/\S/g, "·")}</span>;
        });
        tokenOffset += line.length;
        return <span className="code-morph-line" key={`${snippetIndex}-${lineIndex}`}><span className="code-line-number">{String(lineIndex + 1).padStart(2, "0")}</span>{rendered}{lineIndex < tokenLines.length - 1 ? "\n" : ""}</span>;
      })}</pre>
      <div className="code-morph-footer"><span><i /> morphing scripture</span><button type="button" className="code-morph-try" onClick={() => setShowInteractive((current) => !current)}>{showInteractive ? "Hide live terminal" : "Try now"} <ArrowUpRight size={13} aria-hidden="true" /></button></div>
    </div>
    {showInteractive ? <div className="code-morph-window code-morph-live" aria-label="Interactive Linux web terminal">
      <div className="code-morph-bar">
        <span className="window-dot red" /><span className="window-dot yellow" /><span className="window-dot green" />
        <span className="code-morph-title">dev@jesuschrist: {prompt.path} — linux web terminal</span>
        <span className="code-morph-status"><span /> {terminalState.installed ? "INSTALLED" : "READY"}</span>
      </div>
      <div className="code-morph-toolbar"><span>dev@jesuschrist</span><span>browser-simulated bash</span></div>
      <div className="code-morph-live-body web-terminal" onClick={() => { if (!window.getSelection()?.toString()) inputRef.current?.focus(); }}>
        <div ref={scrollRef} className="web-terminal-scroll" role="log" aria-live="polite" aria-label="Terminal output">
          {showIntro ? <div className="web-terminal-intro">
            <div className="web-terminal-line">Jesus Web Linux 6.8 LTS (tty1)</div>
            <div className="web-terminal-line is-muted">Browser-simulated Linux terminal — not a real shell.</div>
            <div className="web-terminal-line">Type <span className="web-terminal-code">help</span> for Linux commands. Start with:</div>
            <div className="web-terminal-line is-info"><span className="web-terminal-code">npm install -g jesuschrist</span></div>
          </div> : null}
          {entries.map((entry) => <div className="web-terminal-entry" key={entry.id}>
            <div className="web-terminal-command">
              <span className="web-terminal-user">{prompt.userHost}</span>:<span className="web-terminal-path">{entry.path}</span><span className="web-terminal-dollar">$</span> {entry.command}
            </div>
            {entry.lines.map((output, index) => <div key={`${entry.id}-${index}`} className={`web-terminal-line is-${output.kind}`}>{output.text || " "}</div>)}
          </div>)}
        </div>
        <form className="web-terminal-form" onSubmit={runCommand}>
          <span className="web-terminal-prompt">
            <span className="web-terminal-user">{prompt.userHost}</span>:<span className="web-terminal-path">{prompt.path}</span><span className="web-terminal-dollar">$</span>
          </span>
          <input
            ref={inputRef}
            value={input}
            onChange={(event) => { setInput(event.target.value); setHistoryIndex(null); }}
            onKeyDown={handleKeyDown}
            aria-label="Linux terminal command"
            placeholder="npm install -g jesuschrist"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </form>
      </div>
    </div> : null}
  </div>;
}
