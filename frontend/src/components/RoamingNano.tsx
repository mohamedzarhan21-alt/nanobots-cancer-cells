import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { playCue } from "../visual/nanoSound";
import { NanoAvatar } from "./NanoAvatar";
import type { NanoMood, NanoTrick } from "./NanoAvatar";

const SIZE = 58;
const MARGIN = 12;
const TOP_GUARD = 132;
const BOTTOM_GUARD = 24;
/** Nano needs this much space above it for the bubble; closer to the top the bubble goes underneath instead. */
const BUBBLE_ROOM = 200;
const WALK_SPEED = 110;
const FIRST_MOVE_MS = 2500;

/** How long each trick lasts (milliseconds). */
const TRICKS: Record<NanoTrick, number> = {
  spin: 900,
  hop: 800,
  dance: 2800,
  peek: 2600,
  sleepy: 3600,
  surprised: 1100,
  love: 2400,
  dizzy: 2200,
  wink: 1300,
  curious: 2000,
};
const TRICK_NAMES = Object.keys(TRICKS) as NanoTrick[];

interface Point {
  x: number;
  y: number;
}

/** Where Nano stood when the chat last opened, so it comes back to the same place. */
let remembered: Point | null = null;

/** The notch, status bar and gesture bar sizes (the site's --safe-* variables), so Nano never hides under them. */
function safeInsets() {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;visibility:hidden;pointer-events:none;padding:var(--safe-top,0px) var(--safe-right,0px) var(--safe-bottom,0px) var(--safe-left,0px)";
  document.body.append(probe);
  const style = getComputedStyle(probe);
  const inset = {
    top: parseFloat(style.paddingTop) || 0,
    right: parseFloat(style.paddingRight) || 0,
    bottom: parseFloat(style.paddingBottom) || 0,
    left: parseFloat(style.paddingLeft) || 0,
  };
  probe.remove();
  return inset;
}

function bounds() {
  const inset = safeInsets();
  return {
    minX: MARGIN + inset.left,
    maxX: Math.max(MARGIN, window.innerWidth - SIZE - MARGIN - inset.right),
    minY: TOP_GUARD + inset.top,
    maxY: Math.max(TOP_GUARD, window.innerHeight - SIZE - BOTTOM_GUARD - inset.bottom),
  };
}

function clamp(point: Point): Point {
  const { minX, maxX, minY, maxY } = bounds();
  return {
    x: Math.min(maxX, Math.max(minX, point.x)),
    y: Math.min(maxY, Math.max(minY, point.y)),
  };
}

function home(): Point {
  return clamp({ x: 16, y: window.innerHeight - SIZE - 16 - safeInsets().bottom });
}

/** A spot to wander to: half the time anywhere on the page, otherwise close by; never the same place twice. */
function nextSpot(from: Point): Point {
  const { minX, maxX, minY, maxY } = bounds();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const target =
      Math.random() < 0.5
        ? { x: randomBetween(minX, maxX), y: randomBetween(minY, maxY) }
        : clamp({
            x: from.x + Math.cos(Math.random() * Math.PI * 2) * randomBetween(130, 360),
            y: from.y + Math.sin(Math.random() * Math.PI * 2) * randomBetween(130, 360),
          });
    if (Math.hypot(target.x - from.x, target.y - from.y) > 90) return target;
  }
  return clamp({ x: window.innerWidth - SIZE - 30, y: from.y });
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

interface Props {
  mood: NanoMood;
  roam: boolean;
  /** Hold still (for example while a hint bubble is showing). */
  pause: boolean;
  /** Stop on the spot right now (for example while Nano reacts to a scan). */
  freeze: boolean;
  /** Parked: Nano stays in its corner and stops walking (it still does its little tricks) until released. */
  parked: boolean;
  label: string;
  title: string;
  onOpen: () => void;
  /** The hint bubble that sits above the robot. */
  children?: ReactNode;
}

/**
 * The floating Nano button. While the chat is closed it wanders around the page on its own, glances at the
 * pointer, and every few seconds does something new with its body and eyes. Clicking it opens the chat.
 */
export function RoamingNano({ mood, roam, pause, freeze, parked, label, title, onOpen, children }: Props) {
  const [position, setPosition] = useState<Point>(() => (parked ? home() : (remembered ?? home())));
  const [travel, setTravel] = useState(0);
  const [walk, setWalk] = useState<-1 | 0 | 1>(0);
  const [trick, setTrick] = useState<NanoTrick | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const positionRef = useRef(position);
  positionRef.current = position;
  const pausedRef = useRef(pause);
  pausedRef.current = pause;
  const parkedRef = useRef(parked);
  parkedRef.current = parked;

  useEffect(() => () => {
    remembered = positionRef.current;
  }, []);

  // The loop: wait, then either walk somewhere new or perform a trick, forever.
  useEffect(() => {
    if (!roam) return;
    const timers: number[] = [];
    let lastTrick: NanoTrick | null = null;
    const later = (action: () => void, ms: number) => {
      timers.push(window.setTimeout(action, ms));
    };

    const rest = () => later(decide, randomBetween(1800, 4800));

    const perform = () => {
      const choices = TRICK_NAMES.filter((name) => name !== lastTrick);
      const next = choices[Math.floor(Math.random() * choices.length)];
      lastTrick = next;
      setTrick(next);
      if (Math.random() < 0.3) playCue("babble");
      later(() => {
        setTrick(null);
        rest();
      }, TRICKS[next]);
    };

    const stroll = () => {
      const from = positionRef.current;
      const target = nextSpot(from);
      const seconds = Math.max(0.9, Math.hypot(target.x - from.x, target.y - from.y) / WALK_SPEED);
      setTravel(seconds);
      setWalk(target.x >= from.x ? 1 : -1);
      setPosition(target);
      later(() => {
        if (!parkedRef.current) {
          setWalk(0);
          setTravel(0);
        }
        if (Math.random() < 0.6) later(perform, 250);
        else rest();
      }, seconds * 1000 + 120);
    };

    function decide() {
      if (document.hidden || pausedRef.current) return rest();
      // Parked Nano keeps to its corner: tricks only, no walking.
      if (!parkedRef.current && Math.random() < 0.58) stroll();
      else perform();
    }

    later(decide, FIRST_MOVE_MS);
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      setWalk(0);
      setTrick(null);
    };
  }, [roam]);

  // Stay inside the window when it is resized or turned.
  useEffect(() => {
    const onResize = () => {
      setTravel(0);
      setPosition((current) => (parkedRef.current ? home() : clamp(current)));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Parking: walk back to the corner and stay there until released.
  useEffect(() => {
    if (!parked) return;
    const from = positionRef.current;
    const corner = home();
    const distance = Math.hypot(corner.x - from.x, corner.y - from.y);
    if (distance < 2) return;
    const seconds = Math.max(0.6, distance / (WALK_SPEED * 1.6));
    setTravel(seconds);
    setWalk(corner.x >= from.x ? 1 : -1);
    setPosition(corner);
    const arrived = window.setTimeout(() => {
      setWalk(0);
      setTrick(null);
    }, seconds * 1000 + 120);
    return () => window.clearTimeout(arrived);
  }, [parked]);

  // Freezing: stop exactly where Nano is standing right now.
  useEffect(() => {
    if (!freeze) return;
    const box = layer.current?.getBoundingClientRect();
    if (box) setPosition({ x: box.left, y: box.top });
    setTravel(0);
    setWalk(0);
    setTrick(null);
  }, [freeze]);

  // The eyes follow the pointer.
  useEffect(() => {
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const box = layer.current?.getBoundingClientRect();
        if (!box) return;
        const dx = event.clientX - (box.left + box.width / 2);
        const dy = event.clientY - (box.top + box.height / 2);
        const distance = Math.hypot(dx, dy) || 1;
        const strength = Math.min(1, distance / 220) * 2.6;
        layer.current?.style.setProperty("--gx", ((dx / distance) * strength).toFixed(2));
        layer.current?.style.setProperty("--gy", ((dy / distance) * strength * 0.7).toFixed(2));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const calm = mood === "idle";
  // Keep the speech bubble fully on screen: centered over Nano when it can be, nudged inward at the edges.
  const bubbleWidth = Math.min(300, window.innerWidth - 32);
  const bubbleLeft = Math.min(Math.max(position.x + SIZE / 2 - bubbleWidth / 2, MARGIN), window.innerWidth - MARGIN - bubbleWidth);
  return (
    <div
      ref={layer}
      className={`roamer${position.y < BUBBLE_ROOM ? " roamer--below" : ""}`}
      style={{
        ["--bubble-left" as string]: `${bubbleLeft - position.x}px`,
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        transition: travel ? `transform ${travel}s cubic-bezier(0.45, 0.05, 0.55, 0.95)` : "none",
      }}
    >
      {children}
      <button type="button" className="chat-fab" onClick={onOpen} aria-label={label} title={title}>
        <NanoAvatar size={40} mood={mood} trick={calm ? trick : null} walk={calm ? walk : 0} />
      </button>
    </div>
  );
}
