/** Theme colors read from CSS variables so canvas drawing follows light and dark mode. */

export interface Palette {
  states: { healthy: string; cancer: string; affected: string };
  bot: string;
  ink: string;
  surface: string;
  grid: string;
  text: string;
}

export function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string): string => style.getPropertyValue(name).trim();
  return {
    states: {
      healthy: read("--c-healthy"),
      cancer: read("--c-cancer"),
      affected: read("--c-affected"),
    },
    bot: read("--c-bot"),
    ink: read("--c-ink"),
    surface: read("--map-bg"),
    grid: read("--map-grid"),
    text: read("--text"),
  };
}
