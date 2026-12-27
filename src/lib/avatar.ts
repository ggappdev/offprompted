function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const PALETTES = [
  ["#f0b45a", "#1b1712", "#f4efe6"],
  ["#7ad0c8", "#10161a", "#e7f6f4"],
  ["#e07a6a", "#1a1212", "#f8ece8"],
  ["#c9b6ff", "#14121c", "#f1ecff"],
  ["#9ad17a", "#12180f", "#eef6e8"],
  ["#f2d16b", "#18140c", "#fbf6e4"],
  ["#7aa7ff", "#10141c", "#e8eefc"],
  ["#ff9ec8", "#1a1216", "#fdeef5"],
];

export function avatarSvg(seed: string, size = 96): string {
  const h = hashSeed(seed || "offprompted");
  const rand = rng(h);
  const palette = PALETTES[h % PALETTES.length];
  const [accent, ink, paper] = palette;
  const rings = 2 + Math.floor(rand() * 3);
  const rot = Math.floor(rand() * 40) - 20;
  const shapes: string[] = [];
  for (let i = 0; i < rings; i += 1) {
    const r = 14 + i * 10 + rand() * 4;
    const kind = Math.floor(rand() * 3);
    if (kind === 0) {
      shapes.push(
        `<circle cx="48" cy="48" r="${r.toFixed(1)}" fill="none" stroke="${accent}" stroke-width="${(1.2 + rand()).toFixed(1)}" opacity="${(0.45 + rand() * 0.5).toFixed(2)}" />`,
      );
    } else if (kind === 1) {
      const s = r * 1.35;
      shapes.push(
        `<rect x="${(48 - s / 2).toFixed(1)}" y="${(48 - s / 2).toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" fill="none" stroke="${paper}" stroke-width="1.2" transform="rotate(${(rot + i * 12).toFixed(1)} 48 48)" opacity="0.7" />`,
      );
    } else {
      shapes.push(
        `<polygon points="48,${(48 - r).toFixed(1)} ${(48 + r).toFixed(1)},48 48,${(48 + r).toFixed(1)} ${(48 - r).toFixed(1)},48" fill="none" stroke="${accent}" stroke-width="1.3" transform="rotate(${(i * 18).toFixed(1)} 48 48)" opacity="0.85" />`,
      );
    }
  }
  const cx = 36 + rand() * 24;
  const cy = 36 + rand() * 24;
  shapes.push(
    `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(4 + rand() * 5).toFixed(1)}" fill="${accent}" />`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 96 96" role="img" aria-hidden="true"><rect width="96" height="96" rx="18" fill="${ink}"/><rect x="3" y="3" width="90" height="90" rx="16" fill="none" stroke="${accent}" stroke-opacity="0.35"/>${shapes.join("")}</svg>`;
}
