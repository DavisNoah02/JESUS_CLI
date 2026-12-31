"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Github, Menu, Moon, Sun, Terminal, X } from "lucide-react";
import { useTheme } from "./ThemeProvider";

const repoUrl = "https://github.com/DavisNoah02/JESUS_CLI";

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { colorMode, toggleColorMode } = useTheme();
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const closeMenu = () => setMenuOpen(false);

  return <nav className={`site-nav ${scrolled ? "is-scrolled" : ""}`} aria-label="Primary navigation">
    <a href="#top" className="brand" aria-label="jesuschrist home" onClick={closeMenu}><span className="brand-mark"><Terminal size={17} /></span><span>jesuschrist</span><span className="runtime-badge">NODE</span></a>
    <div className={`nav-links ${menuOpen ? "is-open" : ""}`}>
      <a href="#features" onClick={closeMenu}>Features</a><a href="#commands" onClick={closeMenu}>Commands</a><a href="#themes" onClick={closeMenu}>Themes</a><a href={`${repoUrl}/tree/main/docs`} target="_blank" rel="noreferrer">Docs <ArrowUpRight size={13} /></a>
    </div>
    <div className="nav-actions"><button className="theme-toggle" type="button" aria-label={`Switch to ${colorMode === "dark" ? "light" : "dark"} mode`} onClick={toggleColorMode}>{colorMode === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button><a className="github-cta" href={repoUrl} target="_blank" rel="noreferrer"><Github size={15} /><span>GitHub</span></a><button className="menu-button" type="button" aria-expanded={menuOpen} aria-label="Toggle navigation" onClick={() => setMenuOpen((current) => !current)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button></div>
  </nav>;
}
