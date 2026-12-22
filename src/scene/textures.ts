import * as THREE from "three";

/**
 * Procedural canvas textures, created lazily on the client and cached by key.
 * No bitmap, no network.
 */
let seed = 90210;
const rnd = (): number => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const cache = new Map<string, THREE.Texture>();

const makeCanvas = (w: number, h: number): CanvasRenderingContext2D => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  return ctx;
};

const toTexture = (ctx: CanvasRenderingContext2D, repeat?: [number, number]): THREE.Texture => {
  const texture = new THREE.CanvasTexture(ctx.canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
  }
  texture.needsUpdate = true;
  return texture;
};

const pick = <T,>(list: T[]): T => list[Math.floor(rnd() * list.length)];

const grass = (): THREE.Texture => {
  const ctx = makeCanvas(512, 512);
  ctx.fillStyle = "#96a87c";
  ctx.fillRect(0, 0, 512, 512);
  const tints = ["#8b9d71", "#a2b489", "#7d8f66", "#a9b890"];
  for (let i = 0; i < 30; i += 1) {
    const g = ctx.createRadialGradient(rnd() * 512, rnd() * 512, 4, rnd() * 512, rnd() * 512, 70 + rnd() * 90);
    g.addColorStop(0, pick(tints));
    g.addColorStop(1, "rgba(150,168,124,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }
  const blades = ["#748a5c", "#9cae82", "#b3c19c", "#84996b", "#6d8357"];
  for (let i = 0; i < 2600; i += 1) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    ctx.strokeStyle = pick(blades);
    ctx.globalAlpha = 0.2 + rnd() * 0.45;
    ctx.lineWidth = 0.8 + rnd() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (rnd() - 0.5) * 4, y - 4, x + (rnd() - 0.5) * 7, y - 7 - rnd() * 5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return toTexture(ctx, [8, 6]);
};

const asphalt = (): THREE.Texture => {
  const ctx = makeCanvas(256, 256);
  ctx.fillStyle = "#9d998f";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i += 1) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(120,118,110,0.5)" : "rgba(190,187,178,0.5)";
    ctx.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 1.6, 1 + rnd() * 1.6);
  }
  return toTexture(ctx, [6, 6]);
};

const plaza = (): THREE.Texture => {
  const ctx = makeCanvas(512, 512);
  ctx.fillStyle = "#e3dccd";
  ctx.fillRect(0, 0, 512, 512);
  const tile = 64;
  for (let y = 0; y < 512; y += tile) {
    for (let x = 0; x < 512; x += tile) {
      const tone = 0.94 + rnd() * 0.09;
      ctx.fillStyle = `rgba(${Math.round(226 * tone)},${Math.round(219 * tone)},${Math.round(203 * tone)},1)`;
      ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
    }
  }
  ctx.strokeStyle = "rgba(184,174,156,0.65)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i <= 512; i += tile) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  for (let i = 0; i < 900; i += 1) {
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(rnd() * 512, rnd() * 512, 1.4, 1.4);
  }
  return toTexture(ctx, [5, 4]);
};

const solar = (): THREE.Texture => {
  const ctx = makeCanvas(256, 256);
  ctx.fillStyle = "#2c4a5c";
  ctx.fillRect(0, 0, 256, 256);
  const cols = 6;
  const rows = 8;
  const cw = 256 / cols;
  const ch = 256 / rows;
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const g = ctx.createLinearGradient(x * cw, y * ch, x * cw + cw, y * ch + ch);
      g.addColorStop(0, "#3f6b80");
      g.addColorStop(0.6, "#34586b");
      g.addColorStop(1, "#28414f");
      ctx.fillStyle = g;
      ctx.fillRect(x * cw + 1.5, y * ch + 1.5, cw - 3, ch - 3);
    }
  }
  ctx.strokeStyle = "rgba(198,214,220,0.55)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= cols; x += 1) {
    ctx.beginPath();
    ctx.moveTo(x * cw, 0);
    ctx.lineTo(x * cw, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= rows; y += 1) {
    ctx.beginPath();
    ctx.moveTo(0, y * ch);
    ctx.lineTo(256, y * ch);
    ctx.stroke();
  }
  return toTexture(ctx);
};

const softShadow = (): THREE.Texture => {
  const ctx = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
  g.addColorStop(0, "rgba(32,28,22,0.5)");
  g.addColorStop(0.55, "rgba(32,28,22,0.2)");
  g.addColorStop(1, "rgba(32,28,22,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return toTexture(ctx);
};

const smoke = (): THREE.Texture => {
  const ctx = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, "rgba(244,242,238,0.85)");
  g.addColorStop(0.5, "rgba(233,231,226,0.42)");
  g.addColorStop(1, "rgba(233,231,226,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(ctx);
};

const windows = (): THREE.Texture => {
  const ctx = makeCanvas(256, 256);
  ctx.fillStyle = "#d8d3c7";
  ctx.fillRect(0, 0, 256, 256);
  const cols = 4;
  const rows = 4;
  const cw = 256 / cols;
  const ch = 256 / rows;
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      ctx.fillStyle = rnd() > 0.28 ? "#f6e3bd" : "#aab7b8";
      ctx.fillRect(x * cw + 7, y * ch + 9, cw - 14, ch - 18);
      ctx.fillStyle = "rgba(120,120,110,0.28)";
      ctx.fillRect(x * cw + 7, y * ch + ch - 9, cw - 14, 2);
    }
  }
  ctx.strokeStyle = "rgba(150,144,132,0.55)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += cw) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  return toTexture(ctx, [1, 1]);
};

const builders: Record<string, () => THREE.Texture> = {
  grass,
  asphalt,
  plaza,
  solar,
  "soft-shadow": softShadow,
  smoke,
  windows,
};

export const texture = (key: keyof typeof builders): THREE.Texture => {
  const hit = cache.get(key);
  if (hit) return hit;
  const made = builders[key]();
  cache.set(key, made);
  return made;
};

export const disposeTextures = (): void => {
  cache.forEach((t) => t.dispose());
  cache.clear();
};
