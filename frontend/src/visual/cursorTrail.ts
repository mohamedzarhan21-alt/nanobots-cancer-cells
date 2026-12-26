/**
 * Cursor follower: a small glowing nanobot that trails the mouse pointer and leaves drug-like particles.
 * Over a button or link it turns into a targeting ring (like locking onto a cell); a click bursts.
 * The physics functions are pure so they can be tested without a browser.
 */

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  warm: boolean;
}

export const MAX_PARTICLES = 140;

/** Number of trail particles to spawn for a given pointer speed (pixels per frame). */
export function spawnCount(speed: number): number {
  if (speed < 1.2) return 0;
  return Math.min(3, Math.floor(speed / 7) + 1);
}

/** Moves particles forward by dt seconds and drops the ones whose life is over. Returns the same array. */
export function stepParticles(particles: Particle[], dt: number): Particle[] {
  let write = 0;
  for (const particle of particles) {
    particle.life -= dt;
    if (particle.life <= 0) continue;
    const drag = Math.exp(-dt * 2.6);
    particle.vx *= drag;
    particle.vy *= drag;
    particle.x += particle.vx * dt * 60;
    particle.y += particle.vy * dt * 60;
    particles[write++] = particle;
  }
  particles.length = write;
  return particles;
}

/** Eases a value toward its target; independent of frame rate. */
export function approach(current: number, target: number, dt: number, rate: number): number {
  return current + (target - current) * (1 - Math.exp(-dt * rate));
}

export const INTERACTIVE_SELECTOR =
  "a[href], button:not(:disabled), [role='button'], [role='tab'], [role='radio'], input, select, textarea, label, summary, .scenario";

interface Colors {
  bot: string;
  warm: string;
  body: string;
  dark: boolean;
}

function readColors(): Colors {
  const root = document.documentElement;
  const style = getComputedStyle(root);
  const dark = root.dataset.theme !== "light";
  return {
    bot: style.getPropertyValue("--c-bot").trim() || "#2ee6f2",
    warm: style.getPropertyValue("--c-cancer").trim() || "#f0505a",
    body: dark ? "#f4fbff" : "#0b2c3a",
    dark,
  };
}

export class CursorTrail {
  private readonly ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private colors = readColors();
  private width = 0;
  private height = 0;
  private dpr = 1;
  private targetX = 0;
  private targetY = 0;
  private x = 0;
  private y = 0;
  private heading = 0;
  private ring = 14;
  private lock = 0;
  private visible = false;
  private hovering = false;
  private pressed = 0;
  private lastMove = 0;
  private lastTime = 0;
  private frame = 0;
  private spin = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not available");
    this.ctx = ctx;
    this.resize();
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  refreshColors(): void {
    this.colors = readColors();
  }

  pointerMove(x: number, y: number, interactive: boolean): void {
    if (!this.visible) {
      this.x = x;
      this.y = y;
      this.visible = true;
    }
    this.targetX = x;
    this.targetY = y;
    this.hovering = interactive;
    this.lastMove = performance.now();
    this.start();
  }

  pointerDown(): void {
    this.pressed = 1;
    for (let index = 0; index < 18; index += 1) {
      const angle = (Math.PI * 2 * index) / 18 + Math.random() * 0.3;
      const speed = 2 + Math.random() * 3.2;
      this.add(this.x, this.y, Math.cos(angle) * speed, Math.sin(angle) * speed, 0.55 + Math.random() * 0.35, 2 + Math.random() * 2, this.hovering);
    }
    this.start();
  }

  pointerLeave(): void {
    this.visible = false;
  }

  private add(x: number, y: number, vx: number, vy: number, life: number, size: number, warm: boolean): void {
    if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
    this.particles.push({ x, y, vx, vy, life, maxLife: life, size, warm });
  }

  start(): void {
    if (this.frame === 0) {
      this.lastTime = performance.now();
      this.frame = requestAnimationFrame(this.tick);
    }
  }

  stop(): void {
    if (this.frame !== 0) cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  destroy(): void {
    this.stop();
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private tick = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    const px = this.x;
    const py = this.y;
    this.x = approach(this.x, this.targetX, dt, 13);
    this.y = approach(this.y, this.targetY, dt, 13);
    const dx = this.x - px;
    const dy = this.y - py;
    const speed = Math.hypot(dx, dy);
    if (speed > 0.4) this.heading = approach(this.heading, Math.atan2(dy, dx) + Math.PI / 2, dt, 10);

    const count = this.visible ? spawnCount(speed) : 0;
    for (let index = 0; index < count; index += 1) {
      const back = Math.atan2(dy, dx) + Math.PI + (Math.random() - 0.5) * 1.1;
      const push = 0.6 + Math.random() * 1.1;
      this.add(this.x, this.y, Math.cos(back) * push, Math.sin(back) * push, 0.5 + Math.random() * 0.5, 1.4 + Math.random() * 2.2, this.hovering);
    }
    stepParticles(this.particles, dt);

    this.ring = approach(this.ring, this.hovering ? 28 : 18, dt, 14);
    this.lock = approach(this.lock, this.hovering ? 1 : 0, dt, 12);
    this.pressed = approach(this.pressed, 0, dt, 9);
    this.spin += dt * (this.hovering ? 2.4 : 0.6);

    this.draw();

    const idle = now - this.lastMove > 1200;
    const settled = Math.abs(this.x - this.targetX) < 0.3 && Math.abs(this.y - this.targetY) < 0.3;
    if (idle && settled && this.particles.length === 0 && this.pressed < 0.01) {
      this.frame = 0;
      return;
    }
    this.frame = requestAnimationFrame(this.tick);
  };

  private draw(): void {
    const { ctx, colors } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    ctx.globalCompositeOperation = colors.dark ? "lighter" : "source-over";
    for (const particle of this.particles) {
      const fade = particle.life / particle.maxLife;
      ctx.globalAlpha = (colors.dark ? 0.85 : 0.7) * fade;
      ctx.fillStyle = particle.warm ? colors.warm : colors.bot;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * (0.5 + fade * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    if (!this.visible) return;

    const accent = this.lock > 0.5 ? colors.warm : colors.bot;
    const halo = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 34 + this.pressed * 10);
    halo.addColorStop(0, `${accent}55`);
    halo.addColorStop(1, `${accent}00`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 34 + this.pressed * 10, 0, Math.PI * 2);
    ctx.fill();

    // targeting ring: solid when free, dashed and turning when locked on a control
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6 + this.lock * 0.8;
    ctx.globalAlpha = 0.55 + this.lock * 0.4;
    ctx.setLineDash(this.lock > 0.3 ? [7, 6] : []);
    ctx.rotate(this.spin);
    ctx.beginPath();
    ctx.arc(0, 0, this.ring + this.pressed * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // the nanobot: white hexagon with a glowing eye and two small arms that reach out when locked
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.heading);
    const scale = 1.3 - this.lock * 0.15;
    ctx.scale(scale, scale);
    ctx.lineCap = "round";
    ctx.strokeStyle = colors.body;
    ctx.lineWidth = 2;
    const reach = 7 + this.lock * 6;
    ctx.beginPath();
    ctx.moveTo(-5, 3);
    ctx.lineTo(-reach, 9 + this.lock * 3);
    ctx.moveTo(5, 3);
    ctx.lineTo(reach, 9 + this.lock * 3);
    ctx.stroke();
    ctx.fillStyle = colors.body;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    for (let index = 0; index < 6; index += 1) {
      const angle = (Math.PI / 3) * index - Math.PI / 6;
      const px = Math.cos(angle) * 7.5;
      const py = Math.sin(angle) * 7.5;
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, -0.5, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(-0.9, -1.5, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
