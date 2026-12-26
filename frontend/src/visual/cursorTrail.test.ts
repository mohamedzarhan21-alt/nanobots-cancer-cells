import { describe, expect, it } from "vitest";

import { approach, MAX_PARTICLES, type Particle, spawnCount, stepParticles } from "./cursorTrail";

const particle = (life: number, vx = 4, vy = 0): Particle => ({ x: 0, y: 0, vx, vy, life, maxLife: life, size: 2, warm: false });

describe("cursor trail physics", () => {
  it("spawns nothing when the pointer is almost still and more when it moves fast", () => {
    expect(spawnCount(0)).toBe(0);
    expect(spawnCount(1)).toBe(0);
    expect(spawnCount(3)).toBeGreaterThanOrEqual(1);
    expect(spawnCount(500)).toBeLessThanOrEqual(3);
    expect(spawnCount(20)).toBeGreaterThan(spawnCount(3));
  });

  it("moves particles, slows them down and removes the ones that are done", () => {
    const list = [particle(1), particle(0.01)];
    stepParticles(list, 0.05);
    expect(list).toHaveLength(1);
    expect(list[0].x).toBeGreaterThan(0);
    expect(list[0].vx).toBeLessThan(4);
    expect(list[0].life).toBeCloseTo(0.95, 5);
  });

  it("eases toward the target without overshooting", () => {
    let value = 0;
    for (let frame = 0; frame < 120; frame += 1) {
      value = approach(value, 100, 1 / 60, 13);
      expect(value).toBeLessThanOrEqual(100);
    }
    expect(value).toBeGreaterThan(99);
    expect(approach(5, 5, 0.016, 13)).toBe(5);
  });

  it("keeps the particle limit sane", () => {
    expect(MAX_PARTICLES).toBeLessThanOrEqual(200);
  });
});
