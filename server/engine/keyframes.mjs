import { createCanvas } from '@napi-rs/canvas';
import { buildAiPrompt } from './presets.mjs';
import { hashString, mulberry32 } from './util.mjs';

/* ------------------------------------------------------------------ */
/* Palette definitions for the local generative painter                */
/* ------------------------------------------------------------------ */

const PALETTE_DEFS = {
  golden: { sky: ['#160d2e', '#4b2160', '#b2446a', '#ff8b58', '#ffd98a'], glow: '#ffe9b0', land: '#150b1d', water: '#2a1330', cloud: '#ffb48a', hl: '#ffe6b0' },
  neon: { sky: ['#03030b', '#0a1030', '#231057', '#5b1b7a', '#d62a8a'], glow: '#ff5fb0', land: '#05060f', water: '#0a0c22', cloud: '#7a3bd6', hl: '#40e8ff' },
  ocean: { sky: ['#051320', '#0b3147', '#20657f', '#f6a56e', '#ffe3bd'], glow: '#ffd9a8', land: '#06141c', water: '#0a2c3f', cloud: '#ffc9a0', hl: '#bfe9f5' },
  sakura: { sky: ['#1c0f2e', '#52235c', '#b44f8e', '#ff9cc3', '#ffe0ec'], glow: '#fff0f6', land: '#241126', water: '#3a1a40', cloud: '#ffc3da', hl: '#fff2f8' },
  forest: { sky: ['#04100d', '#0c2a21', '#265a41', '#a3cfa9', '#f0f5dc'], glow: '#e9f7c9', land: '#06130e', water: '#0d231c', cloud: '#bfe0c2', hl: '#e8ffd9' },
  arctic: { sky: ['#071120', '#143150', '#3f7197', '#a9cde2', '#eefaff'], glow: '#ffffff', land: '#0b1a2b', water: '#0f2438', cloud: '#d5edfb', hl: '#ffffff' },
  ember: { sky: ['#120406', '#330a0a', '#7a1817', '#d8461f', '#ffb144'], glow: '#ffd27a', land: '#120608', water: '#2a0b0b', cloud: '#ff7a45', hl: '#ffcf7a' },
  desert: { sky: ['#241105', '#5e3117', '#b06d35', '#efae62', '#ffe3ad'], glow: '#fff094', land: '#1c0d06', water: '#3a1e0c', cloud: '#f3c088', hl: '#ffe9c0' },
  cosmic: { sky: ['#030210', '#130b35', '#341a72', '#7c4fe0', '#e858b8'], glow: '#f0b8ff', land: '#07051a', water: '#0e0a2a', cloud: '#9a6cf0', hl: '#ffffff' },
  noir: { sky: ['#08080a', '#16161b', '#2c2c36', '#6a6a78', '#c9c9d4'], glow: '#f2f2f7', land: '#060608', water: '#101015', cloud: '#8d8d9c', hl: '#e6e6ee' },
  cyber: { sky: ['#02030a', '#080f2c', '#3a168c', '#00a6d6', '#ff2bd6'], glow: '#59f2ff', land: '#03040c', water: '#070b20', cloud: '#6a34e0', hl: '#ff5fe0' },
  anime: { sky: ['#1a3a8f', '#3a7bd5', '#7fc8ff', '#ffe1b8', '#fff5e6'], glow: '#fff2cc', land: '#152447', water: '#24559a', cloud: '#ffffff', hl: '#ffffff' },
};

const FALLBACK_PALETTES = ['golden', 'ocean', 'cosmic', 'neon', 'forest', 'sakura', 'arctic', 'ember', 'desert'];

/* ------------------------------------------------------------------ */
/* Small colour helpers                                                 */
/* ------------------------------------------------------------------ */

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}
function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}
function mixHex(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

/* ------------------------------------------------------------------ */
/* Prompt analysis                                                      */
/* ------------------------------------------------------------------ */

const TAG_WORDS = {
  water: ['ocean', 'sea', 'beach', 'wave', 'water', 'lake', 'river', 'meer', 'strand', 'welle', 'wasser', 'fluss', 'coast', 'harbor', 'hafen', 'island', 'insel', 'iceberg', 'eisberg'],
  mountain: ['mountain', 'peak', 'hill', 'ridge', 'alps', 'berg', 'gipfel', 'hügel', 'cliff', 'klippe', 'canyon', 'schlucht', 'valley', 'tal'],
  city: ['city', 'skyline', 'street', 'tokyo', 'urban', 'downtown', 'stadt', 'straße', 'strasse', 'alley', 'gasse', 'crosswalk', 'billboard', 'neon', 'cyberpunk', 'hochhaus', 'hochhäuser'],
  forest: ['forest', 'tree', 'jungle', 'wood', 'wald', 'baum', 'bäume', 'pine', 'tannen', 'trees'],
  space: ['space', 'galaxy', 'nebula', 'planet', 'cosmos', 'universe', 'weltraum', 'galaxie', 'astronaut', 'cosmic', 'sci-fi', 'scifi'],
  desert: ['desert', 'dune', 'sand', 'wüste', 'düne', 'savanna', 'canyon'],
  snow: ['snow', 'winter', 'ice', 'arctic', 'schnee', 'eis', 'frost', 'iceberg', 'eisberg', 'snowy', 'verschneit'],
  aurora: ['aurora', 'northern lights', 'polarlicht', 'nordlicht'],
  night: ['night', 'midnight', 'moon', 'nacht', 'mond', 'dusk', 'evening', 'abend', 'dark', 'stars', 'sternenhimmel'],
  sunset: ['sunset', 'sunrise', 'golden hour', 'dawn', 'sonnenuntergang', 'sonnenaufgang', 'morgenrot', 'abendrot', 'dämmerung'],
  person: ['person', 'woman', 'man', 'girl', 'boy', 'figure', 'silhouette', 'detective', 'astronaut', 'samurai', 'frau', 'mann', 'mädchen', 'junge', 'portrait', 'people', 'friends', 'freunde', 'skateboarder', 'driver', 'fahrer', 'schoolgirl', 'studentin'],
  fantasy: ['dragon', 'castle', 'temple', 'fantasy', 'magic', 'wizard', 'drache', 'burg', 'tempel', 'throne', 'thron', 'volcano', 'vulkan', 'obsidian', 'epic'],
  rain: ['rain', 'storm', 'regen', 'sturm', 'umbrella', 'schirm', 'rainy', 'regennass'],
  flowers: ['flower', 'garden', 'blossom', 'sakura', 'cherry', 'blume', 'garten', 'blüte', 'kirsch', 'fireflies'],
};

function detectTags(prompt) {
  const p = ' ' + String(prompt || '').toLowerCase() + ' ';
  const tags = {};
  for (const [tag, words] of Object.entries(TAG_WORDS)) {
    tags[tag] = words.some((w) => p.includes(w));
  }
  // "space" only when it really is outer space, not "empty space"
  if (/\bspace\b/.test(p) && !/(deep space|outer space|in space|world space|weltraum)/.test(p)) {
    tags.space = /(galaxy|nebula|planet|cosmos|universe|astronaut|stars|weltraum|galaxie|cosmic)/.test(p);
  }
  return tags;
}

function inferPalette(prompt, explicit) {
  if (explicit && explicit !== 'auto' && PALETTE_DEFS[explicit]) return explicit;
  const p = String(prompt || '').toLowerCase();
  const rules = [
    [/aurora|northern lights|polarlicht|arctic|snow|winter|ice|eis|frost/, 'arctic'],
    [/cyberpunk|hologram|holographic|samurai|hacker|synthwave/, 'cyber'],
    [/neon|billboard|tokyo/, 'neon'],
    [/anime|schoolgirl|manga|kawaii/, 'anime'],
    [/sakura|cherry|blossom|pink|kirsch/, 'sakura'],
    [/forest|jungle|wald|tree|muddy|moos/, 'forest'],
    [/volcano|lava|ember|fire|dragon|flame|obsidian|feuer/, 'ember'],
    [/desert|dune|sand|wüste|canyon/, 'desert'],
    [/space|galaxy|nebula|planet|astronaut|cosmos|cosmic|weltraum/, 'cosmic'],
    [/ocean|sea|beach|wave|lake|river|meer|strand|wasser|coast|harbor/, 'ocean'],
    [/noir|detective|black and white|trench coat/, 'noir'],
    [/sunset|sunrise|golden hour|dawn|sonnenuntergang|morgenrot|golden/, 'golden'],
  ];
  for (const [re, key] of rules) if (re.test(p)) return key;
  return FALLBACK_PALETTES[hashString(p) % FALLBACK_PALETTES.length];
}

/* ------------------------------------------------------------------ */
/* Local generative painter                                             */
/* ------------------------------------------------------------------ */

function drawStars(ctx, W, H, maxY, pal, rng, count) {
  const R = (a, b) => a + rng() * (b - a);
  for (let i = 0; i < count; i++) {
    const x = R(0, W), y = R(0, maxY), r = R(0.5, 1.7) * (H / 900);
    ctx.fillStyle = rgba('#ffffff', R(0.2, 0.85));
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 7; i++) {
    const x = R(0, W), y = R(0, maxY), r = R(2, 4) * (H / 900);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 6);
    g.addColorStop(0, rgba(pal.hl, 0.8));
    g.addColorStop(1, rgba(pal.hl, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawClouds(ctx, W, H, horizon, pal, rng, count, intensity) {
  const R = (a, b) => a + rng() * (b - a);
  for (let i = 0; i < count; i++) {
    const cx = R(-0.05, 1.05) * W, cy = R(0.06, 0.52) * horizon;
    const rw = R(0.1, 0.32) * W, rh = rw * R(0.14, 0.24);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, rh / rw);
    const g = ctx.createRadialGradient(0, 0, rw * 0.05, 0, 0, rw);
    g.addColorStop(0, rgba(pal.cloud, intensity));
    g.addColorStop(0.6, rgba(pal.cloud, intensity * 0.45));
    g.addColorStop(1, rgba(pal.cloud, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rw, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSun(ctx, W, H, horizon, pal, rng, isNight) {
  const R = (a, b) => a + rng() * (b - a);
  const sx = W * R(0.28, 0.72);
  const sy = horizon - H * R(0.08, 0.28) * (isNight ? R(0.6, 1) : 1);
  const glowR = H * R(0.42, 0.62);
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowR);
  g.addColorStop(0, rgba(pal.glow, 0.55));
  g.addColorStop(0.35, rgba(pal.glow, 0.22));
  g.addColorStop(1, rgba(pal.glow, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, glowR, 0, Math.PI * 2);
  ctx.fill();
  const discR = H * (isNight ? 0.034 : 0.045) * R(0.85, 1.15);
  ctx.fillStyle = rgba(isNight ? '#ffffff' : pal.glow, 0.95);
  ctx.beginPath();
  ctx.arc(sx, sy, discR, 0, Math.PI * 2);
  ctx.fill();
  return { sx, sy };
}

function drawBeams(ctx, W, H, sx, sy, pal, rng, strength) {
  const R = (a, b) => a + rng() * (b - a);
  const len = Math.hypot(W, H);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate((i - 2) * R(0.16, 0.26));
    const w1 = R(0.012, 0.03) * Math.min(W, H);
    const g = ctx.createLinearGradient(0, 0, 0, len * 0.85);
    g.addColorStop(0, rgba(pal.glow, strength));
    g.addColorStop(0.5, rgba(pal.glow, strength * 0.35));
    g.addColorStop(1, rgba(pal.glow, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-w1, 0);
    ctx.lineTo(w1, 0);
    ctx.lineTo(w1 * 6, len * 0.85);
    ctx.lineTo(-w1 * 6, len * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawMountains(ctx, W, H, horizon, pal, rng, snow) {
  const R = (a, b) => a + rng() * (b - a);
  const layers = [
    { h: 0.3, col: mixHex(pal.sky[2], pal.land, 0.45), steps: 11 },
    { h: 0.22, col: mixHex(pal.sky[1], pal.land, 0.62), steps: 9 },
    { h: 0.13, col: pal.land, steps: 8 },
  ];
  for (const L of layers) {
    const top = horizon - L.h * H;
    ctx.beginPath();
    ctx.moveTo(0, horizon + 2);
    let x = 0;
    let y = horizon - R(0.3, 0.9) * L.h * H;
    ctx.lineTo(0, y);
    while (x < W) {
      x += R(0.5, 1.4) * (W / L.steps);
      y = horizon - R(0.25, 1) * L.h * H;
      ctx.lineTo(Math.min(W, x), Math.max(top, y) + 0.05 * L.h * H);
    }
    ctx.lineTo(W, horizon + 2);
    ctx.closePath();
    ctx.fillStyle = L.col;
    ctx.fill();
    if (snow) {
      ctx.save();
      ctx.strokeStyle = rgba(pal.hl, 0.32);
      ctx.lineWidth = Math.max(1.5, 0.004 * H);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawForest(ctx, W, H, horizon, pal, rng) {
  const R = (a, b) => a + rng() * (b - a);
  const layers = [
    { n: 18, h: 0.08, col: mixHex(pal.sky[2], pal.land, 0.5) },
    { n: 15, h: 0.13, col: mixHex(pal.land, '#000000', 0.15) },
  ];
  for (const L of layers) {
    for (let i = 0; i < L.n; i++) {
      const x = R(-0.02, 1.02) * W;
      const th = H * L.h * R(0.7, 1.3);
      const tw = th * R(0.3, 0.44);
      const base = horizon + R(0, 0.02) * H;
      ctx.fillStyle = L.col;
      for (let s = 0; s < 3; s++) {
        const topY = base - th + s * th * 0.22;
        const botY = base - th * (0.55 - s * 0.22);
        const halfW = tw * (0.38 + s * 0.26);
        ctx.beginPath();
        ctx.moveTo(x, topY);
        ctx.lineTo(x + halfW, botY);
        ctx.lineTo(x - halfW, botY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillRect(x - tw * 0.05, base - th * 0.18, tw * 0.1, th * 0.18);
    }
  }
}

function drawDunes(ctx, W, H, horizon, pal, rng) {
  const R = (a, b) => a + rng() * (b - a);
  const layers = [
    { col: mixHex(pal.sky[3], pal.land, 0.45), h: 0.15 },
    { col: mixHex(pal.sky[2], pal.land, 0.62), h: 0.1 },
    { col: pal.land, h: 0.06 },
  ];
  let base = horizon - 0.02 * H;
  for (let i = 0; i < layers.length; i++) {
    const L = layers[i];
    ctx.fillStyle = L.col;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, base);
    const peaks = 3 + i;
    for (let p = 0; p < peaks; p++) {
      const x1 = ((p + 0.5) / peaks) * W;
      const x2 = ((p + 1) / peaks) * W;
      ctx.quadraticCurveTo(x1, base - R(0.4, 1) * L.h * H, x2, base - R(0, 0.3) * L.h * H);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    base += H * 0.05;
  }
}

function drawCity(ctx, W, H, horizon, pal, rng) {
  const R = (a, b) => a + rng() * (b - a);
  const neonCols = [pal.hl, '#ff4fa3', '#ffb347', '#59f2ff', pal.glow];
  // far skyline
  let x = -R(0, 0.04) * W;
  while (x < W) {
    const bw = R(0.03, 0.075) * W;
    const bh = R(0.07, 0.26) * H;
    ctx.fillStyle = mixHex(pal.sky[2], '#000000', 0.35 + R(0, 0.2));
    ctx.fillRect(x, horizon - bh, bw, bh);
    ctx.fillStyle = rgba(pal.hl, 0.22);
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(x + R(0.05, 0.85) * bw, horizon - bh + R(0.1, 0.85) * bh, 2 * (W / 1280), 2 * (H / 720));
    }
    x += bw + R(0.002, 0.012) * W;
  }
  // near skyline
  x = -R(0, 0.03) * W;
  while (x < W) {
    const bw = R(0.045, 0.1) * W;
    const bh = R(0.14, 0.42) * H;
    ctx.fillStyle = mixHex(pal.land, '#000000', R(0.2, 0.5));
    ctx.fillRect(x, horizon - bh, bw, bh);
    if (rng() < 0.4) ctx.fillRect(x + bw * 0.25, horizon - bh - R(0.012, 0.035) * H, bw * 0.4, 0.04 * H);
    const cols = Math.max(2, Math.floor(bw / (W * 0.014)));
    const rows = Math.max(3, Math.floor(bh / (H * 0.032)));
    const cw = bw / cols;
    const ch = bh / rows;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (rng() < 0.36) {
          const lit = rng();
          ctx.fillStyle = lit < 0.55 ? rgba('#ffd27a', R(0.5, 0.95)) : lit < 0.8 ? rgba(pal.hl, R(0.45, 0.9)) : rgba('#ff7ac8', R(0.45, 0.85));
          ctx.fillRect(x + c * cw + cw * 0.22, horizon - bh + r * ch + ch * 0.25, cw * 0.56, ch * 0.5);
        }
      }
    }
    if (rng() < 0.42) {
      const colr = neonCols[Math.floor(rng() * neonCols.length)];
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sg = ctx.createLinearGradient(x, 0, x + bw, 0);
      sg.addColorStop(0, rgba(colr, 0));
      sg.addColorStop(0.5, rgba(colr, 0.55));
      sg.addColorStop(1, rgba(colr, 0));
      ctx.fillStyle = sg;
      if (rng() < 0.5) ctx.fillRect(x + bw * 0.15, horizon - bh * R(0.5, 0.85), bw * 0.7, R(2, 4) * (H / 720));
      else ctx.fillRect(x + bw * R(0.2, 0.7), horizon - bh * R(0.55, 0.9), R(2, 4) * (W / 1280), bh * R(0.18, 0.36));
      ctx.restore();
    }
    x += bw + R(0.004, 0.016) * W;
  }
  // wet ground
  const gg = ctx.createLinearGradient(0, horizon, 0, H);
  gg.addColorStop(0, mixHex(pal.land, '#101018', 0.35));
  gg.addColorStop(1, '#040406');
  ctx.fillStyle = gg;
  ctx.fillRect(0, horizon, W, H - horizon);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 20; i++) {
    const colr = neonCols[Math.floor(rng() * neonCols.length)];
    const rx = R(0, W);
    const rw = R(0.006, 0.03) * W;
    const rh = R(0.25, 0.9) * (H - horizon);
    const rg = ctx.createLinearGradient(0, horizon, 0, horizon + rh);
    rg.addColorStop(0, rgba(colr, R(0.25, 0.5)));
    rg.addColorStop(1, rgba(colr, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(rx - rw / 2, horizon, rw, rh);
  }
  ctx.restore();
}

function drawWater(ctx, W, H, horizon, pal, sx, rng) {
  const R = (a, b) => a + rng() * (b - a);
  const wg = ctx.createLinearGradient(0, horizon, 0, H);
  wg.addColorStop(0, mixHex(pal.water, pal.sky[3], 0.35));
  wg.addColorStop(0.35, pal.water);
  wg.addColorStop(1, mixHex(pal.water, '#000000', 0.55));
  ctx.fillStyle = wg;
  ctx.fillRect(0, horizon, W, H - horizon);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const col = ctx.createLinearGradient(0, horizon, 0, H);
  col.addColorStop(0, rgba(pal.glow, 0.42));
  col.addColorStop(0.6, rgba(pal.glow, 0.14));
  col.addColorStop(1, rgba(pal.glow, 0));
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(sx - W * 0.025, horizon);
  ctx.lineTo(sx + W * 0.025, horizon);
  ctx.lineTo(sx + W * 0.2, H);
  ctx.lineTo(sx - W * 0.2, H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < 110; i++) {
    const t = Math.pow(rng(), 1.6);
    const y = horizon + t * (H - horizon);
    const cx = sx + R(-0.12, 0.12) * W * t + R(-0.02, 0.02) * W;
    const hw = W * (0.015 + 0.11 * t) * R(0.3, 1);
    ctx.fillStyle = rgba(pal.hl, 0.05 + 0.26 * (1 - t) * rng());
    ctx.fillRect(cx - hw, y, hw * 2, Math.max(1, (1 + t) * H * 0.0022));
  }
}

function drawPlanet(ctx, W, H, pal, rng) {
  const R = (a, b) => a + rng() * (b - a);
  const px = W * R(0.28, 0.72), py = H * R(0.3, 0.42), pr = H * R(0.13, 0.19);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-0.35);
  ctx.strokeStyle = rgba(pal.hl, 0.3);
  ctx.lineWidth = Math.max(2, pr * 0.07);
  ctx.beginPath();
  ctx.ellipse(0, 0, pr * 1.9, pr * 0.5, 0, Math.PI * 0.95, Math.PI * 2.05);
  ctx.stroke();
  ctx.restore();
  const pg = ctx.createRadialGradient(px - pr * 0.4, py - pr * 0.45, pr * 0.1, px, py, pr);
  pg.addColorStop(0, pal.sky[4]);
  pg.addColorStop(0.5, pal.sky[3]);
  pg.addColorStop(0.85, pal.sky[1]);
  pg.addColorStop(1, '#05030f');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(px, py, pr, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-0.35);
  ctx.strokeStyle = rgba(pal.hl, 0.5);
  ctx.lineWidth = Math.max(2, pr * 0.07);
  ctx.beginPath();
  ctx.ellipse(0, 0, pr * 1.9, pr * 0.5, 0, 0.05, Math.PI * 0.95);
  ctx.stroke();
  ctx.restore();
  const mx = W * R(0.1, 0.9), my = H * R(0.08, 0.3), mr = H * R(0.012, 0.026);
  const mg = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, 0, mx, my, mr);
  mg.addColorStop(0, rgba(pal.hl, 0.95));
  mg.addColorStop(1, rgba(pal.sky[2], 0.6));
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, Math.PI * 2);
  ctx.fill();
}

function drawAurora(ctx, W, H, rng) {
  const R = (a, b) => a + rng() * (b - a);
  const colors = ['#3dffb0', '#35d6ff', '#8f6bff', '#59ffd0'];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const baseY = H * R(0.1, 0.36);
    const amp = H * R(0.03, 0.08);
    const phase = R(0, 6);
    const freq = R(0.8, 1.6);
    ctx.save();
    try {
      ctx.filter = `blur(${Math.round(H * 0.025)}px)`;
    } catch {
      /* filter is optional */
    }
    ctx.strokeStyle = rgba(colors[i % colors.length], R(0.3, 0.5));
    ctx.lineWidth = H * R(0.035, 0.075);
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 40) {
      const y = baseY + Math.sin((x / W) * Math.PI * 2 * freq + phase) * amp + Math.sin(x * 0.004 + phase * 2) * amp * 0.35;
      if (x === -40) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawPerson(ctx, W, H, horizon, pal, rng) {
  const R = (a, b) => a + rng() * (b - a);
  const hh = H * R(0.17, 0.25);
  const fx = W * R(0.36, 0.64);
  const fy = horizon + H * 0.015;
  const col = mixHex(pal.land, '#000000', 0.35);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(fx, fy - hh * 0.9, hh * 0.082, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(fx - hh * 0.095, fy - hh * 0.79);
  ctx.quadraticCurveTo(fx, fy - hh * 0.84, fx + hh * 0.095, fy - hh * 0.79);
  ctx.lineTo(fx + hh * 0.07, fy - hh * 0.46);
  ctx.lineTo(fx + hh * 0.082, fy);
  ctx.lineTo(fx + hh * 0.018, fy);
  ctx.lineTo(fx, fy - hh * 0.42);
  ctx.lineTo(fx - hh * 0.018, fy);
  ctx.lineTo(fx - hh * 0.082, fy);
  ctx.lineTo(fx - hh * 0.07, fy - hh * 0.46);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(pal.glow, 0.45);
  ctx.lineWidth = Math.max(1.2, H * 0.0022);
  ctx.beginPath();
  ctx.arc(fx, fy - hh * 0.9, hh * 0.082, Math.PI * 1.05, Math.PI * 1.85);
  ctx.stroke();
}

function drawSnow(ctx, W, H, rng) {
  const R = (a, b) => a + rng() * (b - a);
  for (let i = 0; i < 90; i++) {
    const x = R(0, W), y = R(0, H), r = R(0.8, 2.4) * (H / 900);
    ctx.fillStyle = rgba('#ffffff', R(0.2, 0.7));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRain(ctx, W, H, pal, rng) {
  const R = (a, b) => a + rng() * (b - a);
  ctx.save();
  ctx.strokeStyle = rgba(pal.hl, 0.14);
  ctx.lineWidth = Math.max(1, H * 0.0016);
  for (let i = 0; i < 90; i++) {
    const x = R(-0.05, 1.05) * W, y = R(0, H), len = R(0.025, 0.07) * H;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - len * 0.18, y + len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, W, H, pal, rng, count) {
  const R = (a, b) => a + rng() * (b - a);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const x = R(0, W), y = R(H * 0.25, H), r = R(0.002, 0.012) * H;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
    g.addColorStop(0, rgba(pal.hl, R(0.15, 0.4)));
    g.addColorStop(1, rgba(pal.hl, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawVignette(ctx, W, H) {
  const g = ctx.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.32, W / 2, H * 0.5, Math.hypot(W, H) * 0.6);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.65, 'rgba(0,0,0,0.12)');
  g.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawAbstract(ctx, W, H, pal, rng) {
  const R = (a, b) => a + rng() * (b - a);
  ctx.fillStyle = pal.sky[0];
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const cx = R(0, 1) * W, cy = R(0.1, 0.95) * H, r = R(0.3, 0.6) * Math.max(W, H) * 0.7;
    const col = pal.sky[1 + Math.floor(R(0, 4))];
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, rgba(col, R(0.5, 0.7)));
    g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    const y0 = H * R(0.15, 0.85), amp = H * R(0.05, 0.16), phase = R(0, 6), freq = R(0.6, 1.8);
    ctx.save();
    try {
      ctx.filter = `blur(${Math.max(1, Math.round(H * 0.004))}px)`;
    } catch {
      /* optional */
    }
    ctx.strokeStyle = rgba(pal.hl, R(0.12, 0.35));
    ctx.lineWidth = Math.max(1, H * R(0.0015, 0.004));
    ctx.beginPath();
    for (let x = -20; x <= W + 20; x += 24) {
      const y = y0 + Math.sin((x / W) * Math.PI * 2 * freq + phase) * amp;
      if (x === -20) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
  const ox = W * R(0.3, 0.7), oy = H * R(0.3, 0.55), orr = H * R(0.08, 0.14);
  const og = ctx.createRadialGradient(ox, oy, 0, ox, oy, orr * 2.6);
  og.addColorStop(0, rgba(pal.glow, 0.85));
  og.addColorStop(0.35, rgba(pal.hl, 0.3));
  og.addColorStop(1, rgba(pal.hl, 0));
  ctx.fillStyle = og;
  ctx.beginPath();
  ctx.arc(ox, oy, orr * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgba('#ffffff', 0.85);
  ctx.beginPath();
  ctx.arc(ox, oy, orr * 0.32, 0, Math.PI * 2);
  ctx.fill();
}

function drawScene(ctx, W, H, pal, palKey, tags, rng) {
  const R = (a, b) => a + rng() * (b - a);
  const isNight = tags.night || tags.space || tags.aurora || ['neon', 'cyber', 'cosmic', 'noir'].includes(palKey);
  const hasElements = tags.city || tags.mountain || tags.forest || tags.desert || tags.water || tags.space || tags.aurora || tags.snow;

  if (!hasElements) {
    drawAbstract(ctx, W, H, pal, rng);
    drawParticles(ctx, W, H, pal, rng, 26);
    drawVignette(ctx, W, H);
    return;
  }

  const horizon = H * (tags.water && !tags.city ? R(0.56, 0.62) : R(0.6, 0.66));
  const noGround = tags.space && !tags.city && !tags.water && !tags.mountain && !tags.forest && !tags.desert;

  ctx.fillStyle = pal.sky[0];
  ctx.fillRect(0, 0, W, H);
  const skyBottom = noGround ? H : horizon + 1;
  const sky = ctx.createLinearGradient(0, 0, 0, skyBottom);
  pal.sky.forEach((c, i) => sky.addColorStop(i / (pal.sky.length - 1), c));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, skyBottom);

  if (tags.space || tags.aurora) drawStars(ctx, W, H, horizon * 0.95, pal, rng, 260);
  else if (isNight) drawStars(ctx, W, H, horizon * 0.8, pal, rng, 120);
  if (tags.aurora) drawAurora(ctx, W, H, rng);
  if (tags.space) drawPlanet(ctx, W, H, pal, rng);

  let sun = null;
  if (!tags.space) sun = drawSun(ctx, W, H, horizon, pal, rng, isNight);

  drawClouds(ctx, W, H, horizon, pal, rng, isNight ? 5 : 7, isNight ? 0.16 : 0.26);
  if (sun && !isNight) drawBeams(ctx, W, H, sun.sx, sun.sy, pal, rng, 0.07);

  if (tags.mountain || tags.fantasy) drawMountains(ctx, W, H, horizon, pal, rng, tags.snow);
  if (tags.forest) drawForest(ctx, W, H, horizon, pal, rng);
  if (tags.desert && !tags.city && !tags.water) drawDunes(ctx, W, H, horizon, pal, rng);
  if (tags.city) drawCity(ctx, W, H, horizon, pal, rng);
  else if (tags.water) drawWater(ctx, W, H, horizon, pal, sun ? sun.sx : W * 0.5, rng);

  if (tags.rain) drawRain(ctx, W, H, pal, rng);
  if (tags.person && !tags.space) drawPerson(ctx, W, H, horizon, pal, rng);
  if (tags.snow && !tags.city) drawSnow(ctx, W, H, rng);
  drawParticles(ctx, W, H, pal, rng, tags.city ? 16 : 30);
  drawVignette(ctx, W, H);
}

export function proceduralKeyframe({ prompt = '', palette = 'auto', seed = 1, width = 1280, height = 720 }) {
  const W = Math.max(64, Math.round(width));
  const H = Math.max(64, Math.round(height));
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const palKey = inferPalette(prompt, palette);
  const pal = PALETTE_DEFS[palKey];
  const rng = mulberry32(hashString(`${prompt}|${seed}|${palKey}`));
  drawScene(ctx, W, H, pal, palKey, detectTags(prompt), rng);
  return canvas.toBuffer('image/jpeg', 92);
}

/* ------------------------------------------------------------------ */
/* Free AI first-frame providers (no key, no account)                  */
/* ------------------------------------------------------------------ */

export async function fetchA0({ prompt, aspect, seed }) {
  const u = `https://api.a0.dev/assets/image?text=${encodeURIComponent(prompt)}&aspect=${encodeURIComponent(aspect)}&seed=${encodeURIComponent(seed)}`;
  const res = await fetch(u, {
    redirect: 'follow',
    signal: AbortSignal.timeout(35000),
    headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) Kinofield/1.0' },
  });
  if (!res.ok) return null;
  const ct = res.headers.get('content-type') || '';
  if (!ct.startsWith('image/')) return null;
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < 2000) return null;
  const ext = ct.includes('png') ? 'png' : ct.includes('webp') ? 'webp' : 'jpg';
  return { buffer, ext, provider: 'a0', watermark: false };
}

export async function fetchPollinations({ prompt, width, height, seed }) {
  const w = Math.min(1280, Math.max(256, Math.round(width)));
  const h = Math.min(1280, Math.max(256, Math.round(height)));
  const u = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${w}&height=${h}&seed=${encodeURIComponent(seed)}&nologo=true&referrer=kinofield.studio`;
  const res = await fetch(u, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) return null;
  const ct = res.headers.get('content-type') || '';
  if (!ct.startsWith('image/')) return null;
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < 2000) return null;
  return { buffer, ext: ct.includes('png') ? 'png' : 'jpg', provider: 'pollinations', watermark: true };
}

export async function getKeyframe({ prompt, aspect, seed, model, palette, lighting, film, width, height, forceLocal = false, allowAi = true }) {
  const aiPrompt = buildAiPrompt(prompt, { model: model?.id, palette, lighting, film });

  if (allowAi && model?.ai && !forceLocal) {
    try {
      const r = await fetchA0({ prompt: aiPrompt, aspect, seed });
      if (r) return r;
    } catch (e) {
      console.warn('[keyframe] a0 failed:', e?.name === 'TimeoutError' ? 'timeout' : e?.message || e);
    }
    try {
      const r = await fetchPollinations({ prompt: aiPrompt, width, height, seed });
      if (r) return r;
    } catch (e) {
      console.warn('[keyframe] pollinations failed:', e?.name === 'TimeoutError' ? 'timeout' : e?.message || e);
    }
  }

  const buffer = proceduralKeyframe({ prompt, palette, seed, width, height });
  return { buffer, ext: 'jpg', provider: 'procedural', watermark: false };
}
