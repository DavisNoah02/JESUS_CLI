import kjvData from "../../data/kjv.json";

type KJVBook = { book: string; chapters: { chapter: string; verses: { verse: string; text: string }[] }[] };

export type TerminalLineKind = "plain" | "muted" | "error" | "success" | "accent" | "info";
export type TerminalLine = { text: string; kind: TerminalLineKind };

export type TerminalState = {
  cwd: string;
  installed: boolean;
  config: { translation: string; theme: string };
  fs: Record<string, { type: "dir" | "file"; content?: string }>;
};

export type TerminalResult = {
  lines: TerminalLine[];
  state: TerminalState;
  clear?: boolean;
};

const bible = kjvData as KJVBook[];
const bookNames = bible.map((book) => book.book);
const version = "0.1.1";
const homeDir = "/home/dev";

const aliases: Record<string, string> = {
  psalm: "Psalms", ps: "Psalms", jn: "John", joh: "John", john: "John",
  rev: "Revelation", genesis: "Genesis", gen: "Genesis", mt: "Matthew", matt: "Matthew",
  mk: "Mark", lk: "Luke", rom: "Romans", ex: "Exodus", exo: "Exodus", deut: "Deuteronomy",
  prov: "Proverbs", isa: "Isaiah", jer: "Jeremiah", ezek: "Ezekiel", cor: "1 Corinthians",
};

const translations: Record<string, string> = {
  KJV: "King James Version", WEB: "World English Bible", ASV: "American Standard Version",
  YLT: "Young's Literal Translation", NKJV: "New King James Version", NASB: "New American Standard Bible",
  ESV: "English Standard Version", NIV: "New International Version", NLT: "New Living Translation",
  TNIV: "Today's New International Version", ERV: "English Revised Version", AMP: "Amplified Bible",
  MSG: "The Message", CJB: "Christian Journals Bible", NET: "New English Translation",
  CUV: "Chinese Union Version", GNT: "Greek New Testament",
};

const themes = ["Slate", "Midnight", "Forest", "Ember"];
const commandNames = ["read", "search", "random", "today", "books", "config", "start"];

export const LINUX_COMMANDS = [
  "help", "clear", "pwd", "ls", "cd", "cat", "echo", "touch", "mkdir", "rm", "cp", "mv",
  "grep", "head", "tail", "wc", "tree", "which", "history", "man", "whoami", "id", "hostname",
  "date", "uname", "uptime", "env", "node", "npm", "npx", "apt", "apt-get", "neofetch",
  "jesus", "jesuschrist", "sudo", "exit",
];

const initialFiles: Record<string, { type: "dir" | "file"; content?: string }> = {
  "/": { type: "dir" },
  "/home": { type: "dir" },
  "/home/dev": { type: "dir" },
  "/home/dev/scripture": { type: "dir" },
  "/home/dev/scripture/README.md": {
    type: "file",
    content: "# jesuschrist\n\nA fast, keyboard-first Bible CLI for reading and searching Scripture from your terminal.\n\nInstall: npm install -g jesuschrist\nRead:    jesuschrist read \"John 3:16\"\nSearch:  jesuschrist search \"faith\"",
  },
  "/home/dev/scripture/psalm-23.txt": {
    type: "file",
    content: "The LORD is my shepherd; I shall not want.\nHe maketh me to lie down in green pastures: he leadeth me beside the still waters.\nHe restoreth my soul: he leadeth me in the paths of righteousness for his name's sake.",
  },
  "/home/dev/scripture/notes.txt": {
    type: "file",
    content: "Try: jesuschrist --help\nTry: jesuschrist read \"Psalm 23:1-6\"\nTry: jesuschrist search faith --limit 3",
  },
  "/home/dev/.profile": { type: "file", content: "export EDITOR=nano\nexport LANG=en_US.UTF-8" },
  "/etc": { type: "dir" },
  "/etc/os-release": {
    type: "file",
    content: "NAME=\"Jesus Web Linux\"\nVERSION=\"6.8 LTS\"\nID=web-linux\nPRETTY_NAME=\"Jesus Web Linux 6.8 LTS\"",
  },
  "/usr": { type: "dir" },
  "/usr/bin": { type: "dir" },
  "/tmp": { type: "dir" },
};

export function createTerminalState(): TerminalState {
  return {
    cwd: "/home/dev/scripture",
    installed: false,
    config: { translation: "KJV", theme: "Slate" },
    fs: { ...initialFiles },
  };
}

export function displayPath(cwd: string): string {
  if (cwd === homeDir) return "~";
  if (cwd.startsWith(`${homeDir}/`)) return `~${cwd.slice(homeDir.length)}`;
  return cwd;
}

export function getPromptParts(state: TerminalState) {
  return { userHost: "dev@jesuschrist", path: displayPath(state.cwd) };
}

function cloneState(state: TerminalState): TerminalState {
  return {
    ...state,
    config: { ...state.config },
    fs: { ...state.fs },
  };
}

function normalizePath(input: string, cwd: string): string {
  let raw = input.trim();
  if (!raw || raw === "~") return homeDir;
  if (raw.startsWith("~/")) raw = `${homeDir}/${raw.slice(2)}`;
  else if (!raw.startsWith("/")) raw = cwd === "/" ? `/${raw}` : `${cwd}/${raw}`;
  const parts: string[] = [];
  for (const part of raw.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      parts.pop();
      continue;
    }
    parts.push(part);
  }
  return `/${parts.join("/")}`;
}

function parentPath(filePath: string): string {
  if (filePath === "/") return "/";
  const index = filePath.lastIndexOf("/");
  return index <= 0 ? "/" : filePath.slice(0, index);
}

function baseName(filePath: string): string {
  if (filePath === "/") return "/";
  return filePath.slice(filePath.lastIndexOf("/") + 1);
}

export function parseCommandLine(input: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let quote: '"' | "'" | null = null;
  let escaping = false;

  for (const char of input) {
    if (escaping) {
      current += char;
      escaping = false;
      continue;
    }
    if (char === "\\" && quote !== "'") {
      escaping = true;
      continue;
    }
    if (quote) {
      if (char === quote) quote = null;
      else current += char;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (/\s/.test(char)) {
      if (current) {
        tokens.push(current);
        current = "";
      }
      continue;
    }
    current += char;
  }
  if (current) tokens.push(current);
  return tokens;
}

function line(text: string, kind: TerminalLineKind = "plain"): TerminalLine {
  return { text, kind };
}

function lines(values: string[], kind: TerminalLineKind = "plain"): TerminalLine[] {
  return values.map((value) => line(value, kind));
}

function childEntries(state: TerminalState, dir: string, includeHidden: boolean) {
  const prefix = dir === "/" ? "/" : `${dir}/`;
  return Object.keys(state.fs)
    .filter((entry) => entry !== dir && entry.startsWith(prefix) && !entry.slice(prefix.length).includes("/"))
    .map((entry) => ({ path: entry, name: baseName(entry), ...state.fs[entry] }))
    .filter((entry) => includeHidden || !entry.name.startsWith("."))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function resolveFile(state: TerminalState, target: string): { path: string; file: { type: "dir" | "file"; content?: string } } | null {
  const path = normalizePath(target, state.cwd);
  const file = state.fs[path];
  return file ? { path, file } : null;
}

function hasFlag(args: string[], ...flags: string[]) {
  return args.some((arg) => flags.includes(arg));
}

function readTextFile(state: TerminalState, target: string): { path: string; content: string } | null {
  const resolved = resolveFile(state, target);
  if (!resolved || resolved.file.type !== "file") return null;
  return { path: resolved.path, content: resolved.file.content ?? "" };
}

function helpLines(): TerminalLine[] {
  return [
    line("Linux terminal commands", "accent"),
    line("  ls [dir]        list directory contents       cd [dir]     change directory"),
    line("  pwd             print working directory      cat <file>   display file contents"),
    line("  echo <text>     print text                   touch <file> create an empty file"),
    line("  mkdir <dir>     create a directory           rm <file>    remove a file"),
    line("  grep <pat> <f>  search a file                head/tail    read file edges"),
    line("  wc <file>       count lines                  tree         show directory tree"),
    line("  node -v         show Node.js version         npm -v       show npm version"),
    line("  npm install -g jesuschrist                   install the Bible CLI globally"),
    line("  jesuschrist <command> [options]              run the installed Bible CLI"),
    line("  which <cmd>     locate a command             history      show command history"),
    line("  uname -a        system information           uptime       system uptime"),
    line("  whoami / id / hostname / date / env          neofetch     system summary"),
    line("  clear / Ctrl+L  clear the terminal           exit         end the session"),
    line("", "muted"),
    line("Start here: npm install -g jesuschrist", "info"),
    line("Bible CLI:  jesuschrist --help", "muted"),
  ];
}

function usageLines(): TerminalLine[] {
  return [
    line("Usage: jesuschrist <command> [<reference>]", "accent"),
    line("Commands: start, read <reference>, search <query>, random, today, books, config <action>", "plain"),
    line("Options: -t, --translation <CODE>, --theme <NAME>, -n, --limit <N>, --offset <N>, --json", "muted"),
    line("", "muted"),
    line("Examples:", "info"),
    line('  jesuschrist read "John 3:16"', "plain"),
    line('  jesuschrist --translation WEB read "John 3:16"', "plain"),
    line('  jesuschrist search faith --limit 5', "plain"),
    line("  jesuschrist config set theme Midnight", "plain"),
  ];
}

function findBook(value: string): string | null {
  const wanted = value.toLowerCase().replace(/[.']/g, "").replace(/\s+/g, " ").trim();
  const normalized = aliases[wanted] ?? wanted;
  return bookNames.find((name) => name.toLowerCase() === normalized.toLowerCase()) ?? null;
}

function findReference(value: string) {
  const match = value.trim().match(/^(.+?)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/);
  if (!match) return null;
  const book = findBook(match[1]);
  if (!book) return null;
  return {
    book,
    chapter: Number(match[2]),
    verse: match[3] ? Number(match[3]) : null,
    end: match[4] ? Number(match[4]) : null,
  };
}

function randomVerse() {
  const book = bible[Math.floor(Math.random() * bible.length)];
  const chapter = book.chapters[Math.floor(Math.random() * book.chapters.length)];
  const verse = chapter.verses[Math.floor(Math.random() * chapter.verses.length)];
  return { book: book.book, chapter: Number(chapter.chapter), verse: Number(verse.verse), text: verse.text };
}

function runJesusCommand(args: string[], state: TerminalState): TerminalLine[] {
  let translation = state.config.translation;
  let theme = state.config.theme;
  let limit: number | undefined;
  let offset = 0;
  let json = false;
  let help = false;
  let showVersion = false;
  const positionals: string[] = [];

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--help" || arg === "-h") help = true;
    else if (arg === "--version" || arg === "-v") showVersion = true;
    else if (arg === "-t" || arg === "--translation") translation = (args[++index] ?? "").toUpperCase();
    else if (arg.startsWith("--translation=")) translation = arg.slice("--translation=".length).toUpperCase();
    else if (arg === "--theme") theme = args[++index] ?? theme;
    else if (arg === "-n" || arg === "--limit") limit = Number(args[++index]);
    else if (arg === "--offset") offset = Number(args[++index]);
    else if (arg === "--json") json = true;
    else if (arg === "--tui" || arg === "--no-tui" || arg === "--no-color" || arg === "--debug") continue;
    else if (arg === "--") positionals.push(...args.slice(index + 1)), index = args.length;
    else positionals.push(arg);
  }

  if (showVersion) return [line(`jesuschrist ${version}`)];
  if (help || positionals.length === 0) return usageLines();

  if (!translations[translation]) {
    return [
      line(`Unknown translation: ${translation}. Supported translations: ${Object.keys(translations).join(", ")}`, "error"),
    ];
  }
  if (!themes.some((name) => name.toLowerCase() === theme.toLowerCase())) {
    return [line(`Unknown theme: ${theme}. Available themes: ${themes.join(", ")}`, "error")];
  }

  const command = positionals[0];
  const rest = positionals.slice(1);

  if (!commandNames.includes(command)) {
    return [line(`Unknown command: ${command}`, "error"), line("Run jesuschrist --help to see available commands.", "muted")];
  }

  if (command === "start") {
    return [
      line("The TUI requires an interactive terminal.", "muted"),
      line('Use `jesuschrist read "John 3:16"` for plain output.', "muted"),
    ];
  }

  if (command === "config") {
    const [action, key, ...valueParts] = rest;
    const value = valueParts.join(" ");
    if (!action) return [line("Usage: jesuschrist config <list|get|set> [key] [value]", "error")];
    if (action === "list") {
      if (json) {
        return [line(JSON.stringify({ schemaVersion: 1, type: "config", data: { settings: state.config } }, null, 2))];
      }
      return [line(`translation = ${state.config.translation}`), line(`theme = ${state.config.theme}`)];
    }
    if (action === "get") {
      if (key !== "translation" && key !== "theme") {
        return [line(`Unknown setting: ${key ?? ""}. Valid settings: translation, theme`, "error")];
      }
      return [line(String(state.config[key]))];
    }
    if (action === "set") {
      if (key === "translation") {
        const next = value.trim().toUpperCase();
        if (!translations[next]) return [line(`Unknown translation: ${value}. Supported translations: ${Object.keys(translations).join(", ")}`, "error")];
        state.config.translation = next;
        return [line(`translation = ${next}`, "success")];
      }
      if (key === "theme") {
        const next = themes.find((name) => name.toLowerCase() === value.trim().toLowerCase());
        if (!next) return [line(`Unknown theme: ${value}. Available themes: ${themes.join(", ")}`, "error")];
        state.config.theme = next;
        return [line(`theme = ${next}`, "success")];
      }
      return [line(`Unknown setting: ${key ?? ""}. Valid settings: translation, theme`, "error")];
    }
    return [line(`Unknown config action: ${action}. Valid actions: list, get, set`, "error")];
  }

  if (command === "books") {
    if (json) {
      const books = bible.map((book, index) => ({
        number: index + 1,
        name: book.book,
        chapters: book.chapters.length,
      }));
      return [line(JSON.stringify({ schemaVersion: 1, type: "books", data: { books } }, null, 2))];
    }
    return [
      line("66 books available", "info"),
      ...lines(bookNames.map((name, index) => `${String(index + 1).padStart(2, " ")}. ${name} (${bible[index].chapters.length} chapters)`)),
    ];
  }

  if (command === "today") {
    const book = bible[18];
    const chapter = book.chapters.find((entry) => Number(entry.chapter) === 119) ?? book.chapters[0];
    const verse = chapter.verses.find((entry) => Number(entry.verse) === 105) ?? chapter.verses[0];
    if (json) {
      return [line(JSON.stringify({ schemaVersion: 1, type: "today", data: { translation, verses: [{ book: book.book, chapter: Number(chapter.chapter), verse: Number(verse.verse), text: verse.text }] } }, null, 2))];
    }
    return [line(`${book.book} ${chapter.chapter}:${verse.verse} - ${verse.text} (${translation})`)];
  }

  if (command === "random") {
    const verse = randomVerse();
    if (json) {
      return [line(JSON.stringify({ schemaVersion: 1, type: "random", data: { translation, verses: [verse] } }, null, 2))];
    }
    return [line(`${verse.book} ${verse.chapter}:${verse.verse} - ${verse.text} (${translation})`)];
  }

  if (command === "search") {
    const query = rest.join(" ").trim();
    if (!query) return [line("Usage: jesuschrist search <query>", "error"), line('Example: jesuschrist search "faith"', "muted")];
    const pageSize = Number.isFinite(limit) && (limit as number) > 0 ? Number(limit) : 50;
    const start = Number.isFinite(offset) && offset > 0 ? offset : 0;
    const matches: Array<{ book: string; chapter: number; verse: number; text: string }> = [];
    for (const book of bible) {
      for (const chapter of book.chapters) {
        for (const verse of chapter.verses) {
          if (verse.text.toLowerCase().includes(query.toLowerCase())) {
            matches.push({ book: book.book, chapter: Number(chapter.chapter), verse: Number(verse.verse), text: verse.text });
          }
        }
      }
    }
    const page = matches.slice(start, start + pageSize);
    if (json) {
      return [line(JSON.stringify({ schemaVersion: 1, type: "search", data: { query, translation, limit: pageSize, offset: start, total: matches.length, source: "bundled", verses: page } }, null, 2))];
    }
    if (matches.length === 0) return [line(`No results for "${query}"`, "muted")];
    return [
      line(`${matches.length} matches for "${query}" (${translation})`, "info"),
      ...lines(page.map((verse) => `${verse.book} ${verse.chapter}:${verse.verse} - ${verse.text}`)),
    ];
  }

  const reference = findReference(rest.join(" "));
  if (!reference) {
    return [line("Usage: jesuschrist read <reference>", "error"), line('Example: jesuschrist read "John 3:16"', "muted")];
  }
  const book = bible.find((entry) => entry.book === reference.book);
  if (!book) return [line(`Unknown book: ${reference.book}`, "error")];
  const chapter = book.chapters.find((entry) => Number(entry.chapter) === reference.chapter);
  if (!chapter) return [line(`${reference.book} has no chapter ${reference.chapter}`, "error")];
  const selected = chapter.verses.filter((verse) => reference.verse === null || (Number(verse.verse) >= reference.verse && Number(verse.verse) <= (reference.end ?? reference.verse)));
  const resultVerses = selected.map((verse) => ({ book: reference.book, chapter: reference.chapter, verse: Number(verse.verse), text: verse.text }));
  if (json) {
    return [line(JSON.stringify({ schemaVersion: 1, type: "read", data: { reference: { book: reference.book, chapter: reference.chapter, verseStart: reference.verse, verseEnd: reference.end }, translation, verses: resultVerses } }, null, 2))];
  }
  if (resultVerses.length === 0) return [line(`${reference.book} ${reference.chapter} has no matching verse`, "error")];
  return lines(resultVerses.map((verse) => `${verse.book} ${verse.chapter}:${verse.verse} - ${verse.text} (${translation})`));
}

function installPackage(state: TerminalState, args: string[]): TerminalLine[] {
  const isInstall = args[0] === "install" || args[0] === "i" || args[0] === "add";
  const isUninstall = args[0] === "uninstall" || args[0] === "remove" || args[0] === "rm";
  const packageName = args.find((arg) => !arg.startsWith("-") && !["install", "i", "add", "uninstall", "remove", "rm", "global"].includes(arg));
  const global = hasFlag(args, "-g", "--global");

  if (args.includes("-v") || args.includes("--version")) return [line("10.9.2")];
  if (args[0] === "list" || args[0] === "ls") {
    return state.installed
      ? [line("/usr/local/lib"), line("└── jesuschrist@0.1.1")]
      : [line("/usr/local/lib"), line("└── (empty)")];
  }
  if (isUninstall && packageName === "jesuschrist") {
    state.installed = false;
    return [line("removed 1 package in 0.4s", "success")];
  }
  if (isInstall && packageName === "jesuschrist") {
    if (!global) return [line("npm error: use --global (-g) to install the CLI globally", "error")];
    state.installed = true;
    return [
      line("npm warn deprecated node-gyp@9.4.0: please upgrade", "muted"),
      line("added 1 package in 1.2s", "success"),
      line("found 0 vulnerabilities", "muted"),
      line("jesuschrist@0.1.1 installed globally — run `jesuschrist --help`", "success"),
    ];
  }
  if (isInstall) {
    if (!packageName) return [line("up to date, audited 1 package in 0.5s", "muted")];
    return [line(`npm error 404 Not Found - GET https://registry.npmjs.org/${packageName}`, "error"), line(`npm error 404 '${packageName}' is not in this registry.`, "error")];
  }
  if (args[0] === "help") return [line("npm <command>"), line("  install -g <package>   install a package globally"), line("  uninstall -g <package> remove a global package"), line("  list -g                list global packages")];
  return [line("npm <command> [options]", "muted"), line("Try: npm install -g jesuschrist", "info")];
}

function isJesusToken(token: string) {
  return token === "jesus" || token === "jesuschrist";
}

export function runTerminalCommand(rawInput: string, currentState: TerminalState, commandHistory: string[]): TerminalResult {
  const input = rawInput.trim();
  const state = cloneState(currentState);
  if (!input) return { lines: [], state };

  let tokens = parseCommandLine(input);
  if (tokens.length === 0) return { lines: [], state };

  if (tokens[0] === "sudo") {
    tokens = tokens.slice(1);
    if (tokens.length === 0) return { lines: [line("usage: sudo command", "error")], state };
  }

  const command = tokens[0];
  const args = tokens.slice(1);

  if (command === "clear") return { lines: [], state, clear: true };

  if (command === "help") return { lines: helpLines(), state };

  if (command === "pwd") return { lines: [line(state.cwd)], state };

  if (command === "cd") {
    const target = args.find((arg) => !arg.startsWith("-")) ?? "~";
    const path = normalizePath(target, state.cwd);
    const entry = state.fs[path];
    if (!entry) return { lines: [line(`cd: ${target}: No such file or directory`, "error")], state };
    if (entry.type !== "dir") return { lines: [line(`cd: ${target}: Not a directory`, "error")], state };
    state.cwd = path;
    return { lines: [], state };
  }

  if (command === "ls") {
    const flags = args.filter((arg) => arg.startsWith("-"));
    const targetArg = args.find((arg) => !arg.startsWith("-")) ?? ".";
    const target = normalizePath(targetArg, state.cwd);
    const entry = state.fs[target];
    if (!entry) return { lines: [line(`ls: cannot access '${targetArg}': No such file or directory`, "error")], state };
    const includeHidden = flags.some((flag) => flag.includes("a"));
    const longFormat = flags.some((flag) => flag.includes("l"));
    if (entry.type === "file") return { lines: [line(baseName(target))], state };
    const entries = childEntries(state, target, includeHidden);
    if (entries.length === 0) return { lines: [], state };
    if (longFormat) {
      return {
        lines: entries.map((item) => line(`${item.type === "dir" ? "drwxr-xr-x" : "-rw-r--r--"} 1 dev dev ${item.type === "dir" ? "4096" : String(item.content?.length ?? 0).padStart(4, " ")} ${item.name}${item.type === "dir" ? "/" : ""}`)),
        state,
      };
    }
    return { lines: [line(entries.map((item) => `${item.name}${item.type === "dir" ? "/" : ""}`).join("  "))], state };
  }

  if (command === "tree") {
    const start = normalizePath(args.find((arg) => !arg.startsWith("-")) ?? ".", state.cwd);
    if (state.fs[start]?.type !== "dir") return { lines: [line(`tree: ${start}: Not a directory`, "error")], state };
    const output: string[] = [start];
    const walk = (dir: string, prefix: string) => {
      const entries = childEntries(state, dir, false);
      entries.forEach((entry, index) => {
        const last = index === entries.length - 1;
        output.push(`${prefix}${last ? "└── " : "├── "}${entry.name}${entry.type === "dir" ? "/" : ""}`);
        if (entry.type === "dir") walk(entry.path, `${prefix}${last ? "    " : "│   "}`);
      });
    };
    walk(start, "");
    return { lines: lines(output), state };
  }

  if (command === "cat") {
    if (args.length === 0) return { lines: [line("cat: missing file operand", "error")], state };
    const output: TerminalLine[] = [];
    for (const target of args.filter((arg) => !arg.startsWith("-"))) {
      const resolved = resolveFile(state, target);
      if (!resolved) output.push(line(`cat: ${target}: No such file or directory`, "error"));
      else if (resolved.file.type === "dir") output.push(line(`cat: ${target}: Is a directory`, "error"));
      else output.push(...lines((resolved.file.content ?? "").split("\n")));
    }
    return { lines: output, state };
  }

  if (command === "echo") {
    const redirectIndex = args.findIndex((arg) => arg === ">" || arg === ">>" || arg.startsWith(">"));
    if (redirectIndex >= 0) {
      const operator = args[redirectIndex];
      const append = operator === ">>" || operator.startsWith(">>");
      const target = operator === ">" || operator === ">>" ? args[redirectIndex + 1] : operator.replace(/^>>?/, "");
      if (!target) return { lines: [line("echo: missing redirection target", "error")], state };
      const path = normalizePath(target, state.cwd);
      if (!state.fs[parentPath(path)]) return { lines: [line(`echo: ${target}: No such file or directory`, "error")], state };
      const text = args.slice(0, redirectIndex).join(" ");
      const existing = append ? state.fs[path]?.content ?? "" : "";
      const separator = append && existing.endsWith("\n") ? "" : append && existing ? "\n" : "";
      state.fs[path] = { type: "file", content: `${existing}${separator}${text}` };
      return { lines: [], state };
    }
    return { lines: [line(args.join(" "))], state };
  }

  if (command === "touch") {
    if (args.length === 0) return { lines: [line("touch: missing file operand", "error")], state };
    for (const target of args) {
      const path = normalizePath(target, state.cwd);
      if (!state.fs[parentPath(path)]) return { lines: [line(`touch: cannot touch '${target}': No such file or directory`, "error")], state };
      if (!state.fs[path]) state.fs[path] = { type: "file", content: "" };
    }
    return { lines: [], state };
  }

  if (command === "mkdir") {
    const recursive = hasFlag(args, "-p");
    const targets = args.filter((arg) => !arg.startsWith("-"));
    if (targets.length === 0) return { lines: [line("mkdir: missing operand", "error")], state };
    for (const target of targets) {
      const path = normalizePath(target, state.cwd);
      if (recursive) {
        const parts = path.split("/").filter(Boolean);
        let current = "";
        for (const part of parts) {
          current += `/${part}`;
          if (!state.fs[current]) state.fs[current] = { type: "dir" };
        }
      } else {
        if (!state.fs[parentPath(path)]) return { lines: [line(`mkdir: cannot create directory '${target}': No such file or directory`, "error")], state };
        if (state.fs[path]) return { lines: [line(`mkdir: cannot create directory '${target}': File exists`, "error")], state };
        state.fs[path] = { type: "dir" };
      }
    }
    return { lines: [], state };
  }

  if (command === "rm") {
    const recursive = args.some((arg) => /^-[a-z]*r/i.test(arg));
    const targets = args.filter((arg) => !arg.startsWith("-"));
    if (targets.length === 0) return { lines: [line("rm: missing operand", "error")], state };
    for (const target of targets) {
      const path = normalizePath(target, state.cwd);
      const entry = state.fs[path];
      if (!entry) {
        return { lines: [line(`rm: cannot remove '${target}': No such file or directory`, "error")], state };
      }
      if (entry.type === "dir") {
        if (!recursive) return { lines: [line(`rm: cannot remove '${target}': Is a directory`, "error")], state };
        const prefix = path === "/" ? "/" : `${path}/`;
        for (const key of Object.keys(state.fs)) {
          if (key === path || key.startsWith(prefix)) delete state.fs[key];
        }
      } else {
        delete state.fs[path];
      }
    }
    return { lines: [], state };
  }

  if (command === "cp" || command === "mv") {
    const [source, destination] = args.filter((arg) => !arg.startsWith("-"));
    if (!source || !destination) return { lines: [line(`${command}: missing operand`, "error")], state };
    const sourcePath = normalizePath(source, state.cwd);
    const sourceEntry = state.fs[sourcePath];
    if (!sourceEntry) return { lines: [line(`${command}: cannot stat '${source}': No such file or directory`, "error")], state };
    let destPath = normalizePath(destination, state.cwd);
    if (state.fs[destPath]?.type === "dir") destPath = `${destPath === "/" ? "" : destPath}/${baseName(sourcePath)}`;
    if (sourceEntry.type === "dir") return { lines: [line(`${command}: cannot copy directory '${source}'`, "error")], state };
    state.fs[destPath] = { ...sourceEntry };
    if (command === "mv") delete state.fs[sourcePath];
    return { lines: [], state };
  }

  if (command === "grep") {
    const ignoreCase = hasFlag(args, "-i");
    const rest = args.filter((arg) => !arg.startsWith("-"));
    const pattern = rest[0];
    const files = rest.slice(1);
    if (!pattern) return { lines: [line("usage: grep [-i] <pattern> <file...>", "error")], state };
    const output: TerminalLine[] = [];
    for (const target of files) {
      const file = readTextFile(state, target);
      if (!file) {
        output.push(line(`grep: ${target}: No such file or directory`, "error"));
        continue;
      }
      const matchLines = file.content.split("\n").filter((entry) => ignoreCase ? entry.toLowerCase().includes(pattern.toLowerCase()) : entry.includes(pattern));
      matchLines.forEach((entry, index) => output.push(line(`${files.length > 1 ? `${target}:` : ""}${index + 1}:${entry}`)));
    }
    return { lines: output, state };
  }

  if (command === "head" || command === "tail") {
    const countIndex = args.findIndex((arg) => arg === "-n");
    const count = countIndex >= 0 ? Number(args[countIndex + 1]) || 10 : 10;
    const target = args.find((arg) => !arg.startsWith("-") && arg !== String(count));
    if (!target) return { lines: [line(`${command}: missing file operand`, "error")], state };
    const file = readTextFile(state, target);
    if (!file) return { lines: [line(`${command}: ${target}: No such file or directory`, "error")], state };
    const contentLines = file.content.split("\n");
    const selected = command === "head" ? contentLines.slice(0, count) : contentLines.slice(-count);
    return { lines: lines(selected), state };
  }

  if (command === "wc") {
    const target = args.find((arg) => !arg.startsWith("-"));
    if (!target) return { lines: [line("wc: missing file operand", "error")], state };
    const file = readTextFile(state, target);
    if (!file) return { lines: [line(`wc: ${target}: No such file or directory`, "error")], state };
    return { lines: [line(`${file.content.split("\n").length} ${target}`)], state };
  }

  if (command === "which") {
    const target = args[0];
    if (!target) return { lines: [line("which: missing command", "error")], state };
    if (isJesusToken(target) && state.installed) return { lines: [line(`/usr/local/bin/${target}`)], state };
    if (target === "node") return { lines: [line("/usr/bin/node")], state };
    if (target === "npm" || target === "npx") return { lines: [line(`/usr/bin/${target}`)], state };
    if (LINUX_COMMANDS.includes(target)) return { lines: [line(`/usr/bin/${target}`)], state };
    return { lines: [line(`which: no ${target} in (/usr/local/bin:/usr/bin:/bin)`, "error")], state };
  }

  if (command === "history") {
    return { lines: commandHistory.map((entry, index) => line(`${String(index + 1).padStart(4, " ")}  ${entry}`)), state };
  }

  if (command === "man") {
    const target = args[0];
    if (!target) return { lines: [line("What manual page do you want? Try: man ls", "muted")], state };
    if (isJesusToken(target)) return { lines: usageLines(), state };
    if (LINUX_COMMANDS.includes(target)) {
      return {
        lines: [
          line(`${target.toUpperCase()}(1)`, "accent"),
          line(`NAME: ${target} — Linux web terminal command`),
          line(`USE:  type \`${target}\` in this terminal and press Enter`),
          line("NOTE: this is a browser-simulated Linux environment for the jesuschrist demo."),
        ],
        state,
      };
    }
    return { lines: [line(`No manual entry for ${target}`, "error")], state };
  }

  if (command === "whoami") return { lines: [line("dev")], state };
  if (command === "id") return { lines: [line("uid=1000(dev) gid=1000(dev) groups=1000(dev)")], state };
  if (command === "hostname") return { lines: [line("jesuschrist")], state };
  if (command === "date") return { lines: [line(new Date().toString())], state };
  if (command === "uname") {
    if (args.includes("-a")) return { lines: [line("Linux jesuschrist 6.8.0-web #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux")], state };
    if (args.includes("-r")) return { lines: [line("6.8.0-web")], state };
    if (args.includes("-m")) return { lines: [line("x86_64")], state };
    return { lines: [line("Linux")], state };
  }
  if (command === "uptime") return { lines: [line(" 10:24:16 up 2 days,  4:12,  1 user,  load average: 0.08, 0.04, 0.01")], state };
  if (command === "env") {
    return {
      lines: [
        line("USER=dev"),
        line(`HOME=${homeDir}`),
        line(`PWD=${state.cwd}`),
        line("LANG=en_US.UTF-8"),
        line("TERM=xterm-256color"),
        line("SHELL=/usr/bin/web-terminal"),
      ],
      state,
    };
  }
  if (command === "node") {
    if (args.includes("-v") || args.includes("--version")) return { lines: [line("v22.14.0")], state };
    return { lines: [line("Welcome to Node.js v22.14.0.", "muted")], state };
  }
  if (command === "npm") return { lines: installPackage(state, args), state };
  if (command === "apt" || command === "apt-get") {
    const action = args[0];
    if (action === "update") {
      return { lines: [line("Hit:1 https://deb.web-linux.local stable InRelease", "muted"), line("Reading package lists... Done", "success")], state };
    }
    if (action === "upgrade" || action === "update") return { lines: [line("0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.", "success")], state };
    return { lines: [line("E: Invalid operation or package not available in this web demo.", "error")], state };
  }
  if (command === "neofetch") {
    return {
      lines: [
        line("        ██╗███████╗███████╗██╗   ██╗███████╗", "accent"),
        line("        ██║██╔════╝██╔════╝██║   ██║██╔════╝", "accent"),
        line("        ██║█████╗  ███████╗██║   ██║███████╗", "accent"),
        line("    ██  ██║██╔══╝  ╚════██║██║   ██║╚════██║", "accent"),
        line("    ╚█████╔╝███████╗███████║╚██████╔╝███████║", "accent"),
        line("     ╚════╝ ╚══════╝╚══════╝ ╚═════╝ ╚══════╝", "accent"),
        line(""),
        line("dev@jesuschrist", "success"),
        line("----------------"),
        line("OS: Jesus Web Linux 6.8 LTS x86_64"),
        line("Host: Browser Virtual Terminal"),
        line("Kernel: 6.8.0-web"),
        line("Terminal: xterm-256color"),
        line(`Packages: ${state.installed ? "jesuschrist@0.1.1" : "none installed yet"}`),
        line("Theme: " + state.config.theme),
      ],
      state,
    };
  }
  if (command === "exit") return { lines: [line("Session closed. Refresh the page to start a new terminal session.", "muted")], state };

  if (command === "npx" && isJesusToken(args[0])) {
    const packageArgs = args.slice(1);
    if (!state.installed) {
      return {
        lines: [
          line("npm warn exec The following package was not found and will be installed: jesuschrist@0.1.1", "muted"),
          ...runJesusCommand(packageArgs, state),
        ],
        state,
      };
    }
    return { lines: runJesusCommand(packageArgs, state), state };
  }

  if (isJesusToken(command)) {
    if (!state.installed) {
      return {
        lines: [
          line(`command not found: ${command}`, "error"),
          line("Install it first: npm install -g jesuschrist", "info"),
        ],
        state,
      };
    }
    return { lines: runJesusCommand(args, state), state };
  }

  return {
    lines: [
      line(`${command}: command not found`, "error"),
      line("Type `help` to see available Linux terminal commands.", "muted"),
    ],
    state,
  };
}

export function completeTerminalInput(input: string, state: TerminalState): string { 
  const endsWithSpace = /\s$/.test(input);
  const tokens = parseCommandLine(input);
  const current = endsWithSpace ? "" : tokens[tokens.length - 1] ?? "";
  const baseTokens = endsWithSpace ? tokens : tokens.slice(0, -1);
  const availableCommands = [...new Set([...LINUX_COMMANDS])].sort();

  if (baseTokens.length === 0 && !input.includes(" ")) {
    const matches = availableCommands.filter((command) => command.startsWith(current));
    if (matches.length === 1) return `${matches[0]} `;
    return input;
  }

  const command = baseTokens[0];
  if (["cd", "ls", "cat", "rm", "touch", "mkdir", "head", "tail", "wc", "grep", "cp", "mv"].includes(command)) {
    const prefixIndex = current.lastIndexOf("/");
    const rawDir = prefixIndex >= 0 ? current.slice(0, prefixIndex + 1) || "/" : "";
    const partial = prefixIndex >= 0 ? current.slice(prefixIndex + 1) : current;
    const dir = normalizePath(rawDir || ".", state.cwd);
    if (state.fs[dir]?.type === "dir") {
      const matches = childEntries(state, dir, partial.startsWith("."))
        .filter((entry) => entry.name.startsWith(partial))
        .map((entry) => `${rawDir}${entry.name}${entry.type === "dir" ? "/" : ""}`);
      if (matches.length === 1) {
        const completed = matches[0];
        return `${baseTokens.join(" ")} ${completed}`;
      }
    }
  }
  return input;
}
