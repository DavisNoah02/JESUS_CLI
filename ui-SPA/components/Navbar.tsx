"use client";

import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { ArrowUpRight, Menu, Moon, Sun, Terminal, X } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useTheme } from "./ThemeProvider";

const repoUrl = "https://github.com/DavisNoah02/JESUS_CLI";
const items = [
  { label: "Features", href: "#features" },
  { label: "Themes", href: "#themes" },
  { label: "Commands", href: "#commands" },
  { label: "Docs", href: `${repoUrl}/tree/main/docs` },
];

function DockItem({ label, href, active, onSelect }: { label: string; href: string; active: boolean; onSelect: (event: MouseEvent<HTMLAnchorElement>) => void }) {
  const [hovered, setHovered] = useState(false);
  const distance = useMotionValue(0);
  const springDistance = useSpring(distance, { stiffness: 360, damping: 28, mass: .35 });
  const scale = useTransform(springDistance, [-1, 0, 1], [1.08, 1, 1.08]);
  const y = useTransform(springDistance, [-1, 0, 1], [-5, 0, -5]);

  return <motion.a href={href} className={`dock-item ${active ? "is-active" : ""}`} onClick={onSelect} onHoverStart={() => { setHovered(true); distance.set(1); }} onHoverEnd={() => { setHovered(false); distance.set(0); }} onFocus={() => setHovered(true)} onBlur={() => setHovered(false)} style={{ scale, y }} aria-current={active ? "page" : undefined}>
    <span>{label}</span>{hovered && <motion.i layoutId="dock-hover" className="dock-hover" aria-hidden="true" />}
  </motion.a>;
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [active, setActive] = useState("features");
  const [menuOpen, setMenuOpen] = useState(false);
  const { colorMode, toggleColorMode } = useTheme();
  const reduceMotion = useReducedMotion();
  const previousScrollY = useRef(0);
  const scrollDelta = useRef(0);
  const scrollThreshold = 8;

  useEffect(() => {
    const onScroll = () => {
      const currentScrollY = window.scrollY;
      const direction = currentScrollY - previousScrollY.current;
      setScrolled(currentScrollY > 24);
      if (currentScrollY <= 48 || document.activeElement?.closest(".floating-dock")) {
        setHidden(false);
        scrollDelta.current = 0;
      } else if (direction !== 0) {
        if (scrollDelta.current !== 0 && Math.sign(scrollDelta.current) !== Math.sign(direction)) scrollDelta.current = 0;
        scrollDelta.current += direction;
        if (Math.abs(scrollDelta.current) >= scrollThreshold) {
          setHidden(scrollDelta.current > 0);
          scrollDelta.current = 0;
        }
      }
      previousScrollY.current = currentScrollY;
      const sections = items.filter((item) => item.href.startsWith("#")).map((item) => document.querySelector(item.href)).filter(Boolean) as Element[];
      const current = sections.reduce<{ id: string; top: number } | null>((result, section) => {
        const top = Math.abs(section.getBoundingClientRect().top - 120);
        return !result || top < result.top ? { id: section.id, top } : result;
      }, null);
      if (current) setActive(current.id);
    };
    previousScrollY.current = window.scrollY;
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  const select = (event: MouseEvent<HTMLAnchorElement>) => {
    const href = event.currentTarget.getAttribute("href") || "";
    if (href.startsWith("#")) setActive(href.slice(1));
    setMenuOpen(false);
  };

  const navHidden = hidden && !menuOpen;
  return <motion.nav className={`floating-dock ${scrolled ? "is-scrolled" : ""} ${navHidden ? "is-hidden" : ""} ${menuOpen ? "is-menu-open" : ""}`} aria-label="Primary navigation" aria-hidden={navHidden} inert={navHidden} initial={{ opacity: 0, y: -24, scale: .95 }} animate={{ opacity: navHidden ? 0 : 1, y: navHidden ? -140 : 0, scale: navHidden ? .94 : 1 }} transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 230, damping: 27, mass: .75, opacity: { duration: .22, ease: "easeOut" } }}>
    <a href="#top" className="dock-brand" aria-label="jesuschrist home"><span className="brand-mark"><Terminal size={16} /></span><span className="dock-brand-name">jesuschrist</span></a>
    <div className="dock-links">{items.map((item) => <DockItem key={item.label} label={item.label} href={item.href} active={active === item.href.slice(1)} onSelect={select} />)}</div>
    <div className="dock-actions"><a className="dock-install" href="https://www.npmjs.com/package/jesuschrist" target="_blank" rel="noreferrer">Install</a><button className="dock-theme" type="button" aria-label={`Switch to ${colorMode === "dark" ? "light" : "dark"} mode`} onClick={toggleColorMode}>{colorMode === "dark" ? <Sun size={16} /> : <Moon size={16} />}</button><button className="mobile-nav-toggle" type="button" aria-expanded={menuOpen} aria-controls="mobile-navigation" aria-label="Toggle navigation" onClick={() => setMenuOpen((current) => !current)}>{menuOpen ? <X size={18} /> : <Menu size={18} />}</button></div>
    <AnimatePresence>{menuOpen ? <motion.div id="mobile-navigation" className="mobile-nav-panel" initial={{ opacity: 0, y: -8, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: .98 }} transition={{ duration: .2, ease: "easeOut" }}><div className="mobile-nav-links">{items.map((item, index) => <motion.a key={item.label} href={item.href} className={active === item.href.slice(1) ? "is-active" : ""} onClick={select} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * .04 }}>{item.label}<ArrowUpRight size={15} /></motion.a>)}</div><a className="mobile-nav-install" href="https://www.npmjs.com/package/jesuschrist" target="_blank" rel="noreferrer">Install jesuschrist <ArrowUpRight size={15} /></a></motion.div> : null}</AnimatePresence>
  </motion.nav>;
}
