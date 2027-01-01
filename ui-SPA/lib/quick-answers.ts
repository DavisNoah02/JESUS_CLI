import knowledgeData from "./project-knowledge.json";

export type KnowledgeChunk = {
  id: string;
  title: string;
  source: string;
  text: string;
  tags: string[];
  command?: string;
};

export type QuickAnswer = {
  answer: string;
  title: string;
  source: string;
  command?: string;
  confidence: number;
  suggestions?: string[];
};

export const SUGGESTED_QUESTIONS = [
  "What is jesuschrist?",
  "Which translations are supported?",
  "Does it work offline?",
  "How do I install it?",
  "What commands are available?",
  "What are the themes?",
  "What is the current version?",
];

const knowledge = knowledgeData as KnowledgeChunk[];

const STOP_WORDS = new Set([
  "a", "about", "after", "all", "also", "am", "an", "and", "any", "are", "as", "at", "be",
  "been", "before", "being", "between", "both", "but", "by", "can", "could", "did", "do",
  "does", "doing", "done", "each", "for", "from", "get", "got", "had", "has", "have", "having",
  "he", "her", "here", "hers", "him", "his", "how", "i", "if", "in", "into", "is", "it", "its",
  "just", "like", "make", "many", "me", "more", "most", "my", "need", "no", "not", "now", "of",
  "on", "one", "only", "or", "other", "our", "out", "over", "please", "some", "such", "tell",
  "than", "that", "the", "their", "them", "then", "there", "these", "they", "this", "those",
  "through", "to", "too", "under", "up", "use", "using", "want", "was", "we", "were", "what",
  "when", "where", "which", "while", "who", "whom", "whose", "why", "will", "with", "work",
  "would", "you", "your", "yours",
]);

const SYNONYMS: Record<string, string[]> = {
  version: ["translation", "translations", "kjv", "web"],
  versions: ["translation", "translations", "kjv", "web"],
  translation: ["version", "versions", "translations", "bible"],
  translations: ["version", "versions", "translation", "bible"],
  bible: ["scripture", "translations", "kjv"],
  bibles: ["translations", "kjv"],
  offline: ["kjv", "bundled", "cache", "cached", "network"],
  online: ["network", "bolls", "api", "cache"],
  network: ["online", "bolls", "api", "cache"],
  api: ["network", "bolls", "online", "cache"],
  cached: ["cache", "offline", "network"],
  cache: ["cached", "offline", "network"],
  install: ["installation", "setup", "npm", "global", "npx", "node"],
  installation: ["install", "setup", "npm", "global", "npx", "node"],
  setup: ["install", "npm", "node"],
  npm: ["install", "node", "package"],
  theme: ["themes", "color", "colors", "palette", "appearance", "slate", "midnight", "forest", "ember"],
  themes: ["theme", "color", "colors", "palette", "appearance", "slate", "midnight", "forest", "ember"],
  color: ["themes", "colors", "palette", "ansi", "no-color"],
  colors: ["theme", "themes", "palette", "ansi"],
  command: ["commands", "cli", "usage", "options", "flags"],
  commands: ["command", "cli", "usage", "options", "flags"],
  cli: ["command", "commands", "terminal", "usage"],
  option: ["options", "flag", "flags"],
  options: ["option", "flag", "flags"],
  flag: ["flags", "option", "options"],
  flags: ["flag", "option", "options"],
  shortcut: ["shortcuts", "key", "keys", "keyboard", "tui"],
  shortcuts: ["shortcut", "key", "keys", "keyboard", "tui"],
  key: ["keys", "shortcuts", "keyboard", "shortcut"],
  keys: ["key", "shortcuts", "keyboard", "shortcut"],
  keyboard: ["shortcuts", "keys", "key", "shortcut"],
  tui: ["start", "terminal", "interactive", "keyboard", "shortcuts"],
  interactive: ["tui", "start", "terminal"],
  terminal: ["cli", "tui", "start"],
  search: ["query", "limit", "offset"],
  limit: ["limit", "search", "n"],
  offset: ["offset", "search", "pagination"],
  read: ["reference", "verse", "verse", "chapter", "passage"],
  reading: ["read", "verse", "chapter", "passage"],
  random: ["verse", "random"],
  today: ["daily", "verse", "today"],
  daily: ["today", "verse"],
  book: ["books", "canon", "aliases", "chapters"],
  books: ["book", "canon", "aliases", "chapters"],
  config: ["configuration", "settings", "setting", "translation", "theme"],
  configuration: ["config", "settings", "translation", "theme"],
  settings: ["setting", "config", "translation", "theme"],
  json: ["schema", "machine-readable", "output", "versioned"],
  schema: ["json", "output"],
  current: ["version", "latest", "package"],
  latest: ["version", "current", "package"],
  node: ["engines", "requirements", "require", "required", "requires", "22"],
  require: ["required", "requires", "requirement", "requirements", "node"],
  required: ["require", "requires", "requirement", "requirements", "node"],
  requires: ["require", "required", "requirement", "requirements", "node"],
  requirement: ["requirements", "require", "required", "requires", "node", "engines"],
  requirements: ["requirement", "require", "required", "requires", "node", "engines"],
  engine: ["engines", "node", "requirements"],
  engines: ["engine", "node", "requirements"],
  error: ["errors", "exit", "stderr"],
  errors: ["error", "exit", "stderr"],
  test: ["tests", "testing", "check"],
  tests: ["test", "testing", "check"],
  testing: ["test", "tests", "check"],
  publish: ["release", "package", "npm"],
  release: ["publish", "package", "version"],
};

type PreparedChunk = {
  chunk: KnowledgeChunk;
  tf: Map<string, number>;
  length: number;
};

function tokenize(value: string): string[] {
  return (String(value).toLowerCase().replace(/[’']/g, "").match(/[a-z0-9]+/g) ?? []).filter(
    (term) => term.length > 0 && !STOP_WORDS.has(term),
  );
}

const prepared: PreparedChunk[] = knowledge.map((chunk) => {
  const tf = new Map<string, number>();
  const add = (text: string, weight: number) => {
    for (const term of tokenize(text)) tf.set(term, (tf.get(term) ?? 0) + weight);
  };
  add(chunk.title, 3);
  add(chunk.tags.join(" "), 2);
  add(chunk.text, 1);
  let length = 0;
  tf.forEach((count) => {
    length += count;
  });
  return { chunk, tf, length: Math.max(length, 1) };
});

const documentFrequency = new Map<string, number>();
for (const doc of prepared) {
  for (const term of doc.tf.keys()) documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
}
const averageLength = prepared.reduce((sum, doc) => sum + doc.length, 0) / Math.max(prepared.length, 1);
const totalDocuments = prepared.length;
const K1 = 1.3;
const B = 0.65;
const SOURCE_BOOST: Record<string, number> = {
  Package: 1.35,
  Translations: 1.35,
  Themes: 1.35,
  Commands: 1.3,
  "CLI help": 1.2,
  README: 1.15,
  "Landing page": 1.1,
};

function normalizePhrase(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function idf(term: string): number {
  const df = documentFrequency.get(term) ?? 0;
  return Math.log(1 + (totalDocuments - df + 0.5) / (df + 0.5));
}

function scoreDocument(doc: PreparedChunk, weights: Map<string, number>, normalizedQuestion: string) {
  let score = 0;
  weights.forEach((weight, term) => {
    const tf = doc.tf.get(term);
    if (!tf) return;
    const norm = (tf * (K1 + 1)) / (tf + K1 * (1 - B + B * (doc.length / averageLength)));
    score += weight * idf(term) * norm;
  });

  const normalizedTitle = normalizePhrase(doc.chunk.title);
  if (normalizedTitle.length > 6 && normalizedQuestion.includes(normalizedTitle)) score += 8;
  return score * (SOURCE_BOOST[doc.chunk.source] ?? 1);
}

export function findAnswer(question: string): QuickAnswer {
  const queryTokens = [...new Set(tokenize(question))];
  const normalizedQuestion = normalizePhrase(question);

  if (queryTokens.length === 0) {
    return {
      answer: "Ask me about jesuschrist — commands, translations, themes, installation, offline use, or the TUI. Try one of these suggested questions.",
      title: "Quick answers",
      source: "Project docs",
      confidence: 0,
      suggestions: SUGGESTED_QUESTIONS.slice(0, 4),
    };
  }

  const weights = new Map<string, number>();
  for (const token of queryTokens) {
    weights.set(token, Math.max(weights.get(token) ?? 0, 1));
    for (const variant of SYNONYMS[token] ?? []) {
      weights.set(variant, Math.max(weights.get(variant) ?? 0, 0.6));
    }
  }

  let best: { doc: PreparedChunk; score: number; coverage: number } | null = null;
  for (const doc of prepared) {
    const score = scoreDocument(doc, weights, normalizedQuestion);
    if (score <= 0) continue;
    const coverage = queryTokens.reduce((matched, token) => {
      const variants = [token, ...(SYNONYMS[token] ?? [])];
      return matched + (variants.some((variant) => doc.tf.has(variant)) ? 1 : 0);
    }, 0) / queryTokens.length;
    if (!best || score > best.score) best = { doc, score, coverage };
  }

  const hasConfidence = best && best.coverage >= 0.34 && best.score >= 1;
  if (!hasConfidence || !best) {
    return {
      answer: "I could not find a confident answer in the project docs. Try one of these questions about jesuschrist:",
      title: "No confident match",
      source: "Project docs",
      confidence: 0,
      suggestions: SUGGESTED_QUESTIONS.slice(0, 4),
    };
  }

  return {
    answer: best.doc.chunk.text,
    title: best.doc.chunk.title,
    source: best.doc.chunk.source,
    command: best.doc.chunk.command,
    confidence: Math.min(1, (best.score / 12) * best.coverage),
  };
}
