import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const uiDir = path.resolve(scriptDir, "..");
const rootDir = path.resolve(uiDir, "..");

const { TRANSLATIONS, DEFAULT_TRANSLATION, listTranslations } = await import(
  pathToFileURL(path.join(rootDir, "src/api/translations.js")).href
);
const { THEME_NAMES, DEFAULT_THEME } = await import(
  pathToFileURL(path.join(rootDir, "src/theme.js")).href
);

const chunks = [];
const usedIds = new Map();

const KEYWORDS = [
  "install", "npm", "node", "offline", "online", "network", "cache", "cached", "translation",
  "translations", "version", "versions", "theme", "themes", "command", "commands", "flag",
  "flags", "option", "options", "search", "read", "random", "today", "books", "config",
  "start", "tui", "keyboard", "shortcut", "shortcuts", "key", "keys", "json", "schema",
  "api", "bolls", "verse", "verses", "bible", "scripture", "limit", "offset", "alias",
  "aliases", "color", "colors", "testing", "build", "release", "errors", "error", "package",
];

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "section";
}

function uniqueId(base) {
  const count = usedIds.get(base) ?? 0;
  usedIds.set(base, count + 1);
  return count === 0 ? base : `${base}-${count + 1}`;
}

function unique(values) {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

function tokenizeSimple(value) {
  return (String(value).toLowerCase().match(/[a-z0-9-]+/g) ?? []).filter((word) => word.length > 1);
}

function deriveTags(title, source, text, extra = []) {
  const haystack = `${title} ${source} ${text}`.toLowerCase();
  const keywords = KEYWORDS.filter((keyword) => haystack.includes(keyword));
  const titleWords = tokenizeSimple(`${title} ${source}`);
  return unique([...extra.map((tag) => tag.toLowerCase()), ...titleWords, ...keywords]).slice(0, 32);
}

function addChunk({ id, title, source, text, tags = [], command }) {
  const cleanText = String(text).replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!cleanText) return;
  const finalTitle = title.trim();
  const chunk = {
    id: uniqueId(slugify(id ?? `${source}-${finalTitle}`)),
    title: finalTitle,
    source,
    text: cleanText,
    tags: deriveTags(finalTitle, source, cleanText, tags),
  };
  if (command) chunk.command = command;
  chunks.push(chunk);
}

function cleanInline(value) {
  return value
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .trim();
}

function markdownToText(lines) {
  const output = [];
  let inFence = false;

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (!inFence && /^\s*\|.*\|\s*$/.test(line)) {
      const cells = line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
      if (cells.every((cell) => /^:?-{2,}:?$/.test(cell))) continue;
      output.push(cells.filter(Boolean).join(" — "));
      continue;
    }
    if (!inFence && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(line)) continue;
    let next = line
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/^\s*>\s?/, "")
      .replace(/^\s*[-*+]\s+/, "• ")
      .replace(/^\s*#{1,6}\s+/, "")
      .replace(/^\s*---+\s*$/, "");
    if (!inFence) next = cleanInline(next);
    output.push(next);
  }

  return output
    .map((line) => line.replace(/\s+$/, ""))
    .join("\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function chunkParagraphs(text, maxLength = 950) {
  const blocks = text.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  const parts = [];
  let current = "";

  function pushCurrent() {
    if (current.trim()) parts.push(current.trim());
    current = "";
  }

  function addBlock(block) {
    if (block.length <= maxLength) {
      if (current && current.length + block.length + 2 > maxLength) pushCurrent();
      current = current ? `${current}\n\n${block}` : block;
      return;
    }
    pushCurrent();
    const sentences = block.match(/[^.!?\n]+[.!?]*/g) ?? [block];
    let piece = "";
    for (const sentence of sentences) {
      const next = sentence.trim();
      if (!next) continue;
      if (next.length > maxLength) {
        if (piece) pushCurrent();
        const words = next.split(/\s+/);
        let segment = "";
        for (const word of words) {
          if (segment && segment.length + word.length + 1 > maxLength) {
            parts.push(segment);
            segment = word;
          } else {
            segment = segment ? `${segment} ${word}` : word;
          }
        }
        if (segment) parts.push(segment);
        continue;
      }
      if (piece && piece.length + next.length + 1 > maxLength) {
        parts.push(piece);
        piece = next;
      } else {
        piece = piece ? `${piece} ${next}` : next;
      }
    }
    if (piece) parts.push(piece);
  }

  for (const block of blocks) addBlock(block);
  pushCurrent();
  return parts;
}

function extractCommand(source) {
  const matches = [...source.matchAll(/```[^\n]*\n([\s\S]*?)```/g)];
  for (const match of matches) {
    for (const line of match[1].split("\n")) {
      const candidate = line.replace(/^\s*\$\s*/, "").trim();
      if (/^(?:jesuschrist|jesus)\s+(?:(?:-t|--translation)\s+\S+\s+)?(?:read|search|random|today|books|config|start|--help|--version)\b/.test(candidate)) {
        return candidate;
      }
    }
  }
  return undefined;
}

function sourceLabel(fileName) {
  if (fileName.toLowerCase() === "readme.md") return "README";
  const name = fileName.replace(/\.md$/i, "").split(/[_-]+/).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
  return `Docs · ${name}`;
}

function markdownChunks(markdown, source, baseId) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const sections = [];
  let current = { title: source, lines: [] };
  let inFence = false;

  for (const line of lines) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    const heading = !inFence ? line.match(/^#{1,3}\s+(.+?)\s*#*$/) : null;
    if (heading) {
      if (current.lines.some((entry) => entry.trim())) sections.push(current);
      current = { title: cleanInline(heading[1]), lines: [] };
    } else {
      current.lines.push(line);
    }
  }
  if (current.lines.some((entry) => entry.trim())) sections.push(current);

  for (const section of sections) {
    const raw = section.lines.join("\n");
    const text = markdownToText(section.lines);
    if (!text || text.length < 24) continue;
    const parts = chunkParagraphs(text);
    const command = extractCommand(raw);
    parts.forEach((part, index) => {
      addChunk({
        id: `${baseId}-${slugify(section.title)}${index > 0 ? `-${index + 1}` : ""}`,
        title: index > 0 ? `${section.title} (continued)` : section.title,
        source,
        text: part,
        tags: section.title.toLowerCase().split(/\s+/),
        command: index === 0 ? command : undefined,
      });
    });
  }
}

function extractCommandUsage(source) {
  const usages = [...source.matchAll(/[`"']Usage:\s*([^`\n]+)/g)]
    .map((match) => match[1]
      .replace(/\$\{SETTINGS\.join\(", "\)\}/g, "translation, theme")
      .replace(/\$\{THEME_NAMES\.join\(", "\)\}/g, THEME_NAMES.join(", "))
      .replace(/\$\{[^}]+\}/g, "")
      .replace(/\s*\(keys:\s*\)/g, "")
      .replace(/["'`]+$/, "")
      .trim())
    .filter((value) => value.startsWith("jesuschrist"));
  return [...new Set(usages)];
}

const rootPackage = JSON.parse(await readFile(path.join(rootDir, "package.json"), "utf8"));
const readme = await readFile(path.join(rootDir, "README.md"), "utf8");
const cliSource = await readFile(path.join(rootDir, "src/cli.js"), "utf8");
const landingSource = await readFile(path.join(uiDir, "components/LandingPage.tsx"), "utf8");

addChunk({
  id: "project-overview",
  title: "What is jesuschrist?",
  source: "README",
  text: "jesuschrist is a fast, keyboard-first Bible CLI and terminal interface for developers. It lets you read passages, search Scripture, navigate chapters, manage translations and themes, and stay focused from the terminal. It is built with Node.js, ships with the complete KJV bundled for offline use, and includes an interactive TUI alongside scriptable commands.",
  tags: ["what", "about", "overview", "cli", "bible", "scripture", "terminal", "developer", "use"],
});

addChunk({
  id: "package-version",
  title: "Current package version and requirements",
  source: "Package",
  text: `jesuschrist CLI is currently version ${rootPackage.version}. ${rootPackage.description} It requires Node.js ${rootPackage.engines?.node ?? ">=22"} and is distributed as the npm package ${rootPackage.name}. The installed command aliases are jesus and jesuschrist.`,
  tags: ["current", "latest", "version", "release", "package", "node", "requirement", "requirements", "engine", "engines"],
});

addChunk({
  id: "installation",
  title: "Install jesuschrist",
  source: "README",
  text: "Install jesuschrist globally with npm: npm install -g jesuschrist. That installs both the jesuschrist command and the shorter jesus alias. You can also run it without installing using npx jesuschrist, or use pnpm add -g jesuschrist or yarn global add jesuschrist. Node.js 22 or newer is required. From a local checkout, run npm install and npm link.",
  command: "npm install -g jesuschrist",
  tags: ["install", "installation", "setup", "npm", "pnpm", "yarn", "npx", "global", "node"],
});

addChunk({
  id: "offline-use",
  title: "Offline use",
  source: "README",
  text: "Yes, jesuschrist works offline. The complete KJV Bible is bundled with the CLI, so reads, searches, random verses, and the verse of the day work without an internet connection. Other translations are fetched from the Bolls.life API and cached on disk for later offline reuse.",
  tags: ["offline", "internet", "network", "bundled", "kjv", "cache", "cached"],
});

const translations = listTranslations();
addChunk({
  id: "translations-overview",
  title: "Supported translations and Bible versions",
  source: "Translations",
  text: `jesuschrist supports ${translations.length} translations. ${DEFAULT_TRANSLATION} (King James Version) is bundled and works offline. The other translations are fetched from the Bolls.life API and cached on disk for offline reuse: ${translations.map(({ code, name }) => `${code} (${name})`).join("; ")}. Use a translation for one command with jesuschrist --translation WEB read "John 3:16", save a default with jesuschrist config set translation WEB, or press v in the TUI to choose a translation.`,
  command: 'jesuschrist --translation WEB read "John 3:16"',
  tags: ["translation", "translations", "version", "versions", "bible", "bibles", "offline", "online", "network", "bolls", "cache", "cached", ...translations.map(({ code }) => code.toLowerCase())],
});

addChunk({
  id: "themes-overview",
  title: "Terminal themes",
  source: "Themes",
  text: `jesuschrist includes ${THEME_NAMES.length} terminal themes: ${THEME_NAMES.join(", ")}. The default theme is ${DEFAULT_THEME}. Choose a theme for one command with jesuschrist --theme Midnight, save a default with jesuschrist config set theme Forest, or press t in the TUI to cycle themes. Set NO_COLOR to disable ANSI colors.`,
  command: "jesuschrist --theme Midnight read \"John 3:16\"",
  tags: ["theme", "themes", "color", "colors", "palette", "appearance", "ansi", "dark", "light", ...THEME_NAMES.map((name) => name.toLowerCase())],
});

markdownChunks(readme, "README", "readme");

const docsDir = path.join(rootDir, "docs");
const docFiles = (await readdir(docsDir)).filter((file) => file.endsWith(".md")).sort();
for (const file of docFiles) {
  const markdown = await readFile(path.join(docsDir, file), "utf8");
  markdownChunks(markdown, sourceLabel(file), `docs-${slugify(file.replace(/\.md$/, ""))}`);
}

const usageMatch = cliSource.match(/const USAGE = `([\s\S]*?)`;/);
const usage = (usageMatch?.[1] ?? "")
  .replace(/\$\{THEME_NAMES\.join\(", "\)\}/g, THEME_NAMES.join(", "))
  .replace(/\$\{[^}]+\}/g, "")
  .trim();

if (usage) {
  addChunk({
    id: "cli-help",
    title: "CLI help, commands, and options",
    source: "CLI help",
    text: usage,
    tags: ["help", "usage", "commands", "options", "flags", "cli"],
  });

  const commandsBlock = usage.split(/\nCommands:\n/)[1]?.split(/\nOptions:\n/)[0] ?? "";
  const commandRows = [...commandsBlock.matchAll(/^\s{2}([a-z-]+)(?:\s+\S+)?\s{2,}(.+)$/gm)];
  const commandTags = {
    read: ["reference", "verse", "chapter", "range"],
    search: ["query", "limit", "offset", "pagination"],
    random: ["verse"],
    today: ["daily", "verse"],
    books: ["canon", "aliases", "chapters"],
    config: ["settings", "translation", "theme"],
    start: ["tui", "interactive", "terminal"],
  };
  const examples = {
    start: "jesuschrist start",
    read: 'jesuschrist read "John 3:16"',
    search: 'jesuschrist search "faith"',
    random: "jesuschrist random",
    today: "jesuschrist today",
    books: "jesuschrist books",
    config: "jesuschrist config list",
  };

  for (const [, rawName, description] of commandRows) {
    const name = rawName.trim();
    if (!examples[name]) continue;
    let commandSource = "";
    try {
      commandSource = await readFile(path.join(rootDir, "src/commands", `${name}.js`), "utf8");
    } catch {
      commandSource = "";
    }
    const usageLines = extractCommandUsage(commandSource);
    const usageText = usageLines.length ? usageLines.map((line) => `Usage: ${line}`).join("\n") : `Usage: ${examples[name]}`;
    addChunk({
      id: `command-${name}`,
      title: `${name} command`,
      source: "Commands",
      text: `The ${name} command: ${description.trim()}.\n${usageText}\nExample: ${examples[name]}`,
      command: examples[name],
      tags: ["command", name, ...(commandTags[name] ?? [])],
    });
  }

  const optionsBlock = usage.split(/\nOptions:\n/)[1]?.split(/\nExamples:\n/)[0] ?? "";
  if (optionsBlock) {
    addChunk({
      id: "cli-options",
      title: "CLI flags and options",
      source: "CLI help",
      text: `Supported CLI flags and options:\n${optionsBlock.trim()}`,
      tags: ["flag", "flags", "option", "options", "translation", "theme", "limit", "offset", "json", "tui", "debug"],
    });
  }
}

const featureBlock = landingSource.match(/const features = \[([\s\S]*?)\];/)?.[1] ?? "";
const featureRows = [...featureBlock.matchAll(/title:\s*"([^"]+)",\s*body:\s*"([^"]+)"/g)];
if (featureRows.length) {
  addChunk({
    id: "landing-features",
    title: "Product features",
    source: "Landing page",
    text: featureRows.map(([, title, body]) => `${title}: ${body}`).join("\n"),
    tags: ["features", "feature", "benefits", "overview"],
  });
}

const shortcutBlock = landingSource.match(/const shortcuts = \[([\s\S]*?)\];/)?.[1] ?? "";
const shortcutRows = [...shortcutBlock.matchAll(/\["([^"]+)",\s*"([^"]+)"\]/g)];
if (shortcutRows.length) {
  addChunk({
    id: "landing-shortcuts",
    title: "Keyboard shortcuts",
    source: "Landing page",
    text: shortcutRows.map(([, key, label]) => `${key} — ${label}`).join("\n"),
    tags: ["shortcuts", "shortcut", "keys", "keyboard", "tui", "key"],
  });
}

const outputPath = path.join(uiDir, "lib/project-knowledge.json");
await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(chunks, null, 2)}\n`, "utf8");
console.log(`Built ${chunks.length} knowledge chunks -> ${path.relative(rootDir, outputPath)}`);
