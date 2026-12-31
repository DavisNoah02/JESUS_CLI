"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const glyphs = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789<>/{}[]+=-*";

type CipherRevealProps = {
  text: string;
  className?: string;
};

export function CipherReveal({ text, className = "" }: CipherRevealProps) {
  const [reveal, setReveal] = useState(0);
  const [cycle, setCycle] = useState(0);
  const characters = useMemo(() => text.split(""), [text]);

  const replay = useCallback(() => {
    setReveal(0);
    setCycle((value) => value + 1);
  }, []);

  useEffect(() => {
    const started = performance.now();
    const duration = 1450;
    const timer = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - started) / duration);
      setReveal(Math.floor(progress * (characters.length + 5)));
      if (progress === 1) window.clearInterval(timer);
    }, 45);
    return () => window.clearInterval(timer);
  }, [characters.length, cycle]);

  return <span className={`cipher-reveal ${className}`} role="text" aria-label={text.replace(/\n/g, " ")} onMouseEnter={replay} onClick={replay}>
    {characters.map((character, index) => {
      if (character === "\n") return <br key={`${cycle}-${index}`} aria-hidden="true" />;
      if (character === " ") return character;
      const locked = index < reveal;
      const scrambled = glyphs[(index * 13 + reveal * 7 + cycle * 11) % glyphs.length];
      return <span className={`cipher-glyph ${locked ? "is-locked" : "is-scrambled"}`} key={`${cycle}-${index}`}>{locked ? character : scrambled}</span>;
    })}
  </span>;
}
