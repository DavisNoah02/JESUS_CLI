"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, BookOpen, Check, Clipboard, Download, Heart, Keyboard, Languages, Palette, Search, Zap } from "lucide-react";
import { CodeMorph } from "./CodeMorph";
import { CipherReveal } from "./CipherReveal";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";
import { PerspectiveGrid } from "./PerspectiveGrid";
import { ThemeProvider, useTheme } from "./ThemeProvider";
import { ToastProvider, useToast } from "./ToastProvider";

const installMethods = { npm: "npm install -g jesuschrist", pnpm: "pnpm add -g jesuschrist", yarn: "yarn global add jesuschrist", npx: "npx jesuschrist" } as const;
const features = [
  { icon: Zap, title: "Fast Node.js CLI", body: "Instant reading, search, navigation, and chapter movement from your terminal." },
  { icon: BookOpen, title: "Bundled Scripture", body: "Read the complete KJV immediately, without an account or network connection." },
  { icon: Languages, title: "Multiple Translations", body: "Choose supported online translations when you need broader reading options." },
  { icon: Keyboard, title: "Keyboard-First Navigation", body: "Move through Scripture, themes, books, and search results without leaving the keyboard." },
  { icon: Search, title: "Useful Reference Parsing", body: "Read compact references, verse ranges, and whole chapters naturally." },
  { icon: Palette, title: "Personal Terminal Themes", body: "Balanced palettes make long reading sessions feel natural and focused." },
];
const themes = {
  Slate: { bg: "#0d2034", text: "#edf6ff", muted: "#9bb3c9", accent: "#ff806d", line: "#1d3953" },
  Midnight: { bg: "#071525", text: "#edf6ff", muted: "#7898b5", accent: "#69c7ed", line: "#17324b" },
  Parchment: { bg: "#f4f9fc", text: "#102b45", muted: "#49657b", accent: "#d9554d", line: "#c6dce9" },
  Gospel: { bg: "#102d46", text: "#f3f9ff", muted: "#a7c7df", accent: "#ff9b89", line: "#28617d" },
  Terminal: { bg: "#081c2b", text: "#d9f4ff", muted: "#76a8c2", accent: "#69c7ed", line: "#1b536f" },
} as const;
const shortcuts = [["h j k l", "Navigate"], ["/", "Live Search"], ["y", "Copy Verse"], ["t", "Cycle Themes"], ["v", "Pick Translation"], ["p", "Chapter View"]];
const reveal = { hidden: { opacity: 0, y: 22 }, visible: { opacity: 1, y: 0 } };

function LandingContent() {
  const [method, setMethod] = useState<keyof typeof installMethods>("npm");
  const [theme, setTheme] = useState<keyof typeof themes>("Slate");
  const [copied, setCopied] = useState(false);
  const [faqOpen, setFaqOpen] = useState(false);
  const faqLauncherRef = useRef<HTMLButtonElement>(null);
  const { success } = useToast();
  const { colorMode } = useTheme();

  function closeFaq() {
    setFaqOpen(false);
    window.requestAnimationFrame(() => faqLauncherRef.current?.focus());
  }

  useEffect(() => {
    if (!faqOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeFaq();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [faqOpen]);

  async function copyInstall() {
    try {
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(installMethods[method]);
        } catch {
          const textarea = document.createElement("textarea");
          textarea.value = installMethods[method];
          textarea.style.position = "fixed";
          textarea.style.opacity = "0";
          document.body.appendChild(textarea);
          textarea.select();
          const copiedWithFallback = document.execCommand("copy");
          textarea.remove();
          if (!copiedWithFallback) throw new Error("Clipboard copy failed");
        }
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = installMethods[method];
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const copiedWithFallback = document.execCommand("copy");
        textarea.remove();
        if (!copiedWithFallback) throw new Error("Clipboard copy failed");
      }
      setCopied(true);
      success("Install command copied");
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      success("Copy failed — select the command manually");
    }
  }

  return <main className={`site-shell ${colorMode}`}>
    <PerspectiveGrid /><Navbar />
    <button ref={faqLauncherRef} type="button" className="faq-launcher" aria-haspopup="dialog" aria-expanded={faqOpen} onClick={() => setFaqOpen(true)}>Quick answers</button>
    <AnimatePresence>
      {faqOpen ? <motion.div className="faq-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) closeFaq(); }}>
        <motion.div role="dialog" aria-modal="true" aria-label="A few things you might be wondering." className="faq-dialog" initial={{ opacity: 0, y: 12, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: .98 }}>
          <div className="faq-heading"><span className="section-kicker">QUICK START</span><button type="button" aria-label="Close quick answers" onClick={closeFaq}>Close</button></div>
          <h2>A few things you might be wondering.</h2>
          <code>jesuschrist read "Psalm 23:1-6"</code>
          <p>Read a passage, search scripture, and move through chapters directly from your terminal.</p>
        </motion.div>
      </motion.div> : null}
    </AnimatePresence>
    <motion.section id="top" className="hero section-wrap" initial="hidden" animate="visible" variants={reveal} transition={{ duration: .65, ease: "easeOut" }}>
      <div className="hero-copy"><div className="eyebrow"><span className="pulse-dot" /> Built with Node.js <span className="dot-separator">•</span> Scripture in your flow</div><h1>Read Scripture<br /><em><CipherReveal text={"right in your ter-\nminal."} /></em></h1><p className="hero-subtitle">A fast, keyboard-first Bible CLI and terminal interface for developers. Read passages, search Scripture, navigate chapters, and stay focused.</p><div className="install-card"><div className="install-tabs" role="tablist" aria-label="Install method">{(Object.keys(installMethods) as Array<keyof typeof installMethods>).map((key) => <button id={`tab-${key}`} role="tab" aria-selected={method === key} aria-controls="install-command" key={key} className={method === key ? "active" : ""} onClick={() => { setMethod(key); setCopied(false); }}>{key}</button>)}</div><div id="install-command" className="install-command"><span><span className="prompt-symbol">$</span> {installMethods[method]}</span><button onClick={copyInstall} aria-label="Copy install command">{copied ? <><Check size={16} /> Copied</> : <><Clipboard size={16} /> Copy</>}</button></div></div><div className="hero-meta"><span><Download size={14} /> Node.js 22+</span><span><Heart size={14} /> Open source</span><span>Offline KJV</span></div></div>
      <CodeMorph />
    </motion.section>
    <motion.section id="features" className="section-wrap feature-section" initial="hidden" whileInView="visible" viewport={{ once: true, amount: .2 }} variants={reveal}><div className="section-kicker">WHY JESUSCHRIST</div><div className="section-heading"><h2>Everything you need.<br /><span>Nothing you don&apos;t.</span></h2><p>A calm, capable terminal tool shaped around Scripture and developer workflows.</p></div><div className="features-grid">{features.map(({ icon: Icon, title, body }, index) => <motion.article className="feature-card" key={title} variants={reveal} transition={{ delay: index * .06 }} whileHover={{ y: -6, scale: 1.02 }}><motion.div className="feature-icon" whileHover={{ rotate: -8, scale: 1.16 }} transition={{ type: "spring", stiffness: 400, damping: 14 }}><Icon size={20} strokeWidth={1.8} /></motion.div><h3>{title}</h3><p>{body}</p></motion.article>)}</div></motion.section>
    <motion.section id="themes" className="section-wrap themes-section" initial="hidden" whileInView="visible" viewport={{ once: true, amount: .2 }} variants={reveal}><div className="section-kicker">MAKE IT YOURS</div><div className="section-heading"><h2>A theme for every<br /><span>kind of quiet.</span></h2><p>Choose a palette for your terminal. Press <kbd>t</kbd> inside the TUI.</p></div><div className="theme-picker">{(Object.keys(themes) as Array<keyof typeof themes>).map((name) => <button key={name} aria-pressed={theme === name} className={theme === name ? "selected" : ""} onClick={() => setTheme(name)}><span style={{ background: themes[name].accent }} />{name}</button>)}</div><AnimatePresence mode="wait"><motion.div key={theme} className="theme-preview" style={{ background: themes[theme].bg, color: themes[theme].text, borderColor: themes[theme].line }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .2 }}><div className="preview-top"><span style={{ color: themes[theme].accent }}>jesuschrist</span><span style={{ color: themes[theme].muted }}>THEME: {theme.toUpperCase()}</span></div><div className="preview-body"><aside style={{ borderColor: themes[theme].line }}><span style={{ color: themes[theme].muted }}>BOOKS</span><strong style={{ color: themes[theme].accent }}>John</strong><span>Romans</span><span>Genesis</span><span>Psalms</span></aside><div><span style={{ color: themes[theme].muted }}>JOHN 3:16</span><p>For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.</p><span style={{ color: themes[theme].accent }}>[h/j/k/l] navigate [y] copy [?] help</span></div></div></motion.div></AnimatePresence></motion.section>
    <motion.section id="commands" className="section-wrap shortcuts-section" initial="hidden" whileInView="visible" viewport={{ once: true, amount: .2 }} variants={reveal}><div className="section-kicker">KEEP YOUR HANDS HOME</div><div className="section-heading"><h2>Keyboard first.<br /><span>Always.</span></h2><p>Common actions stay close to the keys you already use.</p></div><div className="shortcut-grid">{shortcuts.map(([key, label]) => <motion.div className="shortcut" key={label} whileHover={{ y: -3 }}><kbd>{key}</kbd><span>{label}</span></motion.div>)}</div></motion.section>
    <section className="cta-section section-wrap"><div><div className="section-kicker">START READING</div><h2>Bring Scripture<br /><span>into your flow.</span></h2></div><a className="primary-cta" href="https://www.npmjs.com/package/jesuschrist" target="_blank" rel="noreferrer">View package <ArrowUpRight size={16} /></a></section>
    <Footer />
  </main>;
}

export default function LandingPage() { return <ThemeProvider><ToastProvider><LandingContent /></ToastProvider></ThemeProvider>; }
