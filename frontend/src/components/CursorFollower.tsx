import { useEffect, useRef, useState } from "react";

import { CursorTrail, INTERACTIVE_SELECTOR } from "../visual/cursorTrail";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/**
 * A nanobot that follows the mouse pointer. It only exists on devices with a real mouse and is
 * switched off for people who asked their system to reduce motion. It never blocks clicks.
 */
export function CursorFollower() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia(FINE_POINTER);
    const reduced = window.matchMedia(REDUCED_MOTION);
    const update = () => setEnabled(fine.matches && !reduced.matches);
    update();
    fine.addEventListener("change", update);
    reduced.addEventListener("change", update);
    return () => {
      fine.removeEventListener("change", update);
      reduced.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!enabled || !canvas) return;
    const trail = new CursorTrail(canvas);
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const target = event.target instanceof Element ? event.target : null;
      trail.pointerMove(event.clientX, event.clientY, target?.closest(INTERACTIVE_SELECTOR) != null);
    };
    const onDown = (event: PointerEvent) => event.pointerType === "mouse" && trail.pointerDown();
    const onLeave = () => trail.pointerLeave();
    const onResize = () => trail.resize();
    const onVisibility = () => document.hidden && trail.stop();
    const themeObserver = new MutationObserver(() => trail.refreshColors());
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      themeObserver.disconnect();
      trail.destroy();
    };
  }, [enabled]);

  if (!enabled) return null;
  return <canvas ref={canvasRef} className="cursor-canvas" aria-hidden="true" />;
}
