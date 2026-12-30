export function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(a: number): () => number {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickBySeed<T>(list: T[], seed: number | string, salt = ''): T {
  return list[hashString(String(seed) + '|' + salt) % list.length];
}

/** Absolute URL of a file in public/, valid on the dev server and on GitHub Pages sub-paths. */
export function asset(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const dir = new URL(base.endsWith('/') ? base : base + '/', window.location.href).href;
  return dir + path.replace(/^\//, '');
}
