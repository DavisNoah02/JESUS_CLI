"use client";

import { useEffect, useRef } from "react";
import "./CursorEffect.css";

const INTERACTIVE_SELECTOR = "a, button, input, textarea, select, summary, label, [role='button'], [role='link'], [role='tab'], [data-cursor]";
const TRAIL_COUNT = 7;

export function CursorEffect() {
  const rootRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const trailRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    const root = rootRef.current;
    const dot = dotRef.current;
    const ring = ringRef.current;
    const finePointer = window.matchMedia?.("(pointer: fine)").matches ?? false;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (!root || !dot || !ring || !finePointer || !reduceMotion) return undefined;

    const trail = trailRefs.current.filter((node): node is HTMLSpanElement => Boolean(node));
    const html = document.documentElement;
    html.classList.add("cursor-fx-active");

    const trailX = new Float32Array(TRAIL_COUNT);
    const trailY = new Float32Array(TRAIL_COUNT);
    const ripples = new Set<HTMLSpanElement>();
    const rippleTimers = new Set<number>();
    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 2;
    let ringX = pointerX;
    let ringY = pointerY;
    let activeTarget: Element | null = null;
    let visible = false;
    let raf = 0;
    let lastTime = 0;

    trailX.fill(pointerX);
    trailY.fill(pointerY);

    function drawDot() {
      dot!.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%)`;
      ring!.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      trail.forEach((node, index) => {
        node.style.transform = `translate3d(${trailX[index]}px, ${trailY[index]}px, 0) translate(-50%, -50%)`;
      });
    }

    function snapToPointer() {
      ringX = pointerX;
      ringY = pointerY;
      trailX.fill(pointerX);
      trailY.fill(pointerY);
      drawDot();
    }

    function updateHover(target: EventTarget | null) {
      const element = target instanceof Element ? target.closest(INTERACTIVE_SELECTOR) : null;
      if (element === activeTarget) return;
      activeTarget = element;
      root!.classList.toggle("is-interactive", Boolean(element));
      root!.classList.toggle("is-text", Boolean(element?.matches("input, textarea, select")));
    }

    function frame(now: number) {
      raf = 0;
      if (!visible) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const ringEase = 1 - Math.exp(-dt * 16);
      ringX += (pointerX - ringX) * ringEase;
      ringY += (pointerY - ringY) * ringEase;
      let previousX = pointerX;
      let previousY = pointerY;
      for (let index = 0; index < trail.length; index += 1) {
        const ease = 1 - Math.exp(-dt * (22 - index * 2.1));
        trailX[index] += (previousX - trailX[index]) * ease;
        trailY[index] += (previousY - trailY[index]) * ease;
        previousX = trailX[index];
        previousY = trailY[index];
      }
      drawDot();
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (raf || !visible) return;
      lastTime = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function setVisible(next: boolean) {
      if (visible === next) return;
      visible = next;
      root!.classList.toggle("is-visible", next);
      if (next) {
        start();
        return;
      }
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      root!.classList.remove("is-interactive", "is-text", "is-pressed");
      activeTarget = null;
    }

    function spawnRipple(x: number, y: number) {
      const ripple = document.createElement("span");
      ripple.className = "cursor-fx-ripple";
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      root!.appendChild(ripple);
      ripples.add(ripple);
      const timer = window.setTimeout(() => {
        rippleTimers.delete(timer);
        ripples.delete(ripple);
        ripple.remove();
      }, 620);
      rippleTimers.add(timer);
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!visible) {
        snapToPointer();
        setVisible(true);
      }
      updateHover(event.target);
    }

    function onPointerDown(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!visible) {
        snapToPointer();
        setVisible(true);
      }
      updateHover(event.target);
      root!.classList.add("is-pressed");
      spawnRipple(event.clientX, event.clientY);
    }

    function onPointerUp(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      root!.classList.remove("is-pressed");
    }

    function hide() {
      root!.classList.remove("is-pressed");
      setVisible(false);
    }

    function onScroll() {
      if (!visible) return;
      updateHover(document.elementFromPoint(pointerX, pointerY));
    }

    function onVisibilityChange() {
      if (document.hidden) hide();
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("blur", hide);
    document.documentElement.addEventListener("pointerleave", hide);
    document.addEventListener("visibilitychange", onVisibilityChange);

    drawDot();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      rippleTimers.forEach((timer) => window.clearTimeout(timer));
      rippleTimers.clear();
      ripples.forEach((ripple) => ripple.remove());
      ripples.clear();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("blur", hide);
      document.documentElement.removeEventListener("pointerleave", hide);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      html.classList.remove("cursor-fx-active");
      root.classList.remove("is-visible", "is-interactive", "is-text", "is-pressed");
    };
  }, []);

  return <div ref={rootRef} className="cursor-fx" aria-hidden="true">
    <div className="cursor-fx-trail">
      {Array.from({ length: TRAIL_COUNT }, (_, index) => <span
        key={index}
        ref={(node) => { trailRefs.current[index] = node; }}
        style={{ width: `${Math.max(2, 6 - index * 0.6)}px`, height: `${Math.max(2, 6 - index * 0.6)}px`, opacity: 0.44 - index * 0.05 }}
      />)}
    </div>
    <div ref={ringRef} className="cursor-fx-ring"><span /></div>
    <div ref={dotRef} className="cursor-fx-dot"><span /></div>
  </div>;
}
