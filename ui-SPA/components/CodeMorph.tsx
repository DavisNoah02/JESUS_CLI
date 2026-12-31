"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import kjvData from "../../data/kjv.json";

type TokenKind = "command" | "flag" | "string" | "reference" | "comment" | "plain";
type Token = { value: string; kind: TokenKind };
type Snippet = { label: string; language: string; lines: string[] };
type KJVBook = { book: string; chapters: { chapter: string; verses: { verse: string; text: string }[] }[] };
type TerminalEntry = { command: string; output: string[] };

const bible = kjvData as KJVBook[];
const bookNames = bible.map((book) => book.book);
const aliases: Record<string, string> = { psalm: "Psalms", ps: "Psalms", jn: "John", joh: "John", rev: "Revelation", gen: "Genesis", mt: "Matthew", mk: "Mark", lk: "Luke", rom: "Romans" };
const commandNames = ["read", "search", "random", "today", "books", "config", "start"];

function findBook(value: string) {
  const wanted = value.toLowerCase().replace(/[.']/g, "").replace(/\s+/g, " ").trim();
  return bookNames.find((name) => name.toLowerCase() === (aliases[wanted] ?? wanted).toLowerCase()) ?? null;
}

function findReference(value: string) {
  const match = value.trim().match(/^(.+?)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/);
  if (!match) return null;
  const book = findBook(match[1]);
  if (!book) return null;
  return { book, chapter: Number(match[2]), verse: match[3] ? Number(match[3]) : null, end: match[4] ? Number(match[4]) : null };
}

function runBibleCommand(raw: string): string[] {
  const parts = raw.match(/(?:[^\s"]+|"[^"]*")+/g)?.map((part) => part.replace(/^"|"$/g, "")) ?? [];
  const executable = parts[0] === "npx" ? parts[1] : parts[0];
  const commandIndex = executable === "jesus" || executable === "jesuschrist" ? 1 : 0;
  const command = parts[commandIndex];
  const args = parts.slice(commandIndex + 1);
  if (!command) return ["Usage: jesuschrist <command> [<reference>]", "Try: jesus read John 3:16"];
  if (command === "--help" || command === "help") return ["Commands: read, search, random, today, books, config, start", "Use: jesus read \"John 3:16\""];
  if (command === "--version" || command === "version") return ["jesuschrist 0.1.1"];
  if (!commandNames.includes(command)) return [`Unknown command: ${command}`, "Run jesus --help to see available commands."];
  if (command === "start") return ["The TUI requires an interactive terminal.", "Use `jesus read <reference>` for plain output."];
  if (command === "books") return ["66 books available", ...bookNames.map((name, index) => `${String(index + 1).padStart(2, " ")}. ${name}`)];
  if (command === "config") {
    if (args[0] === "get" && args[1] === "theme") return ["Slate"];
    if (args[0] === "get" && args[1] === "translation") return ["KJV"];
    if (args[0] === "set" && args[1] && args[2]) return [`${args[1]} = ${args.slice(2).join(" ")}`];
    return ["translation = KJV", "theme = Slate"];
  }
  if (command === "today") return ["Psalm 119:105 - Thy word is a lamp unto my feet, and a light unto my path. (KJV)"];
  if (command === "random") {
    const randomBook = bible[Math.floor(Math.random() * bible.length)];
    const randomChapter = randomBook.chapters[Math.floor(Math.random() * randomBook.chapters.length)];
    const randomVerse = randomChapter.verses[Math.floor(Math.random() * randomChapter.verses.length)];
    return [`${randomBook.book} ${randomChapter.chapter}:${randomVerse.verse} - ${randomVerse.text} (KJV)`];
  }
  if (command === "search") {
    const query = args.join(" ").toLowerCase();
    if (!query) return ["Usage: jesuschrist search <query>"];
    const results: string[] = [];
    for (const book of bible) for (const chapter of book.chapters) for (const verse of chapter.verses) {
      if (verse.text.toLowerCase().includes(query)) results.push(`${book.book} ${chapter.chapter}:${verse.verse} - ${verse.text}`);
      if (results.length === 3) break;
      }
    return results.length ? results : [`No results for "${args.join(" ")}"`];
  }
  const reference = findReference(args.join(" "));
  if (!reference) return [`Usage: jesuschrist read <reference>`, `Example: jesus read "John 3:16"`];
  const book = bible.find((entry) => entry.book === reference.book);
  const chapter = book?.chapters.find((entry) => Number(entry.chapter) === reference.chapter);
  if (!chapter) return [`${reference.book} has no chapter ${reference.chapter}`];
  const verses = chapter.verses.filter((verse) => reference.verse === null || (Number(verse.verse) >= reference.verse && Number(verse.verse) <= (reference.end ?? reference.verse)));
  return verses.length ? verses.map((verse) => `${reference.book} ${chapter.chapter}:${verse.verse} - ${verse.text} (KJV)`) : [`${reference.book} ${chapter.chapter} has no matching verse`];
}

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
  const [command, setCommand] = useState("");
  const [history, setHistory] = useState<TerminalEntry[]>([]);
  const snippet = snippets[snippetIndex];
  const tokenLines = useMemo(() => snippet.lines.map(tokenize), [snippet]);
  const tokenCount = tokenLines.reduce((count, line) => count + line.length, 0);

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

  let tokenOffset = 0;
  function runCommand(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextCommand = command.trim();
    if (!nextCommand) return;
    setHistory((current) => [...current.slice(-3), { command: nextCommand, output: runBibleCommand(nextCommand) }]);
    setCommand("");
  }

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
    {showInteractive ? <div className="code-morph-window code-morph-live" aria-label="Interactive jesuschrist terminal">
      <div className="code-morph-bar"><span className="window-dot red" /><span className="window-dot yellow" /><span className="window-dot green" /><span className="code-morph-title">jesuschrist — live terminal</span><span className="code-morph-status"><span /> READY</span></div>
      <div className="code-morph-toolbar"><span>~/scripture</span><span>interactive mode</span></div>
      <div className="code-morph-live-body">
        <div className="code-morph-live-copy">Type a command and explore the Bible CLI.</div>
        <div className="code-morph-history">{history.length === 0 ? <span className="code-morph-hint">Type `jesus --help` to see commands.</span> : history.map((item, index) => <div className="code-morph-entry" key={`${item.command}-${index}`}><span className="code-token-command">$ {item.command}</span>{item.output.map((line, lineIndex) => <div className="code-morph-result" key={`${line}-${lineIndex}`}>{line}</div>)}</div>)}</div>
        <form className="code-morph-input" onSubmit={runCommand}><span>$</span><input value={command} onChange={(event) => setCommand(event.target.value)} aria-label="Type a Bible CLI command" placeholder="jesus read John 3:16" autoComplete="off" /><button type="submit">Run</button></form>
      </div>
    </div> : null}
  </div>;
}
