import { score } from "../sound";
import { $, chapterTimeline, random, reduced, whileVisible } from "../util";

const TOTAL = 64190;
const KEPT = 1836;

export function initNodes() {
  const canvas = $<HTMLCanvasElement>("#nodes-canvas");
  const context = canvas.getContext("2d")!;
  const count = $("#node-count");
  const algorithm = $("#node-algo");
  const next = random(64);
  const order = new Uint32Array(TOTAL);
  for (let i = 0; i < TOTAL; i++) order[i] = i;
  for (let i = TOTAL - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const rank = new Uint32Array(TOTAL);
  order.forEach((node, position) => (rank[node] = position));

  const jitter = Float32Array.from({ length: TOTAL * 2 }, () => next() * 0.8);

  let image: ImageData;
  let pixels: Uint32Array;
  let columns = 0;
  let pitch = 0;
  let size = 0;
  let threshold: Float32Array;
  let dirty = true;
  const state = { prune: 0 };

  const resize = () => {
    const ratio = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    image = context.createImageData(canvas.width, canvas.height);
    pixels = new Uint32Array(image.data.buffer);
    pitch = Math.sqrt((canvas.width * canvas.height) / TOTAL);
    columns = Math.ceil(canvas.width / pitch);
    size = Math.max(1, Math.round(pitch * 0.42));
    const rows = TOTAL / columns;
    threshold = new Float32Array(TOTAL);
    for (let i = 0; i < TOTAL; i++) {
      if (rank[i] < KEPT) {
        threshold[i] = 2;
        continue;
      }
      const x = (i % columns) / columns;
      const y = Math.floor(i / columns) / rows;
      const wave = Math.hypot(x - 0.02, (y - 0.95) * 0.6) / 1.15;
      threshold[i] = Math.max(0.01, Math.min(1, wave * 0.75 + (rank[i] / TOTAL) * 0.25));
    }
    dirty = true;
  };
  addEventListener("resize", resize);
  resize();

  const paint = () => {
    pixels.fill(0);
    const { width, height } = canvas;
    const bright = state.prune;
    let alive = 0;
    const kept = (255 << 24) | (0xf4 << 16) | (0xff << 8) | (0xd8 - Math.round(0x8c * (1 - bright)));
    const plain = (0xb0 << 24) | (0xc4 << 16) | (0xb4 << 8) | 0x4a;
    for (let i = 0; i < TOTAL; i++) {
      if (threshold[i] <= bright) continue;
      alive++;
      const special = threshold[i] === 2;
      const extra = special ? Math.round(bright * pitch * 0.55) : 0;
      const color = special && bright > 0 ? kept : plain;
      const x0 = Math.floor((i % columns) * pitch + jitter[i * 2] * pitch);
      const y0 = Math.floor(Math.floor(i / columns) * pitch + jitter[i * 2 + 1] * pitch);
      const side = size + extra;
      for (let y = y0; y < y0 + side && y < height; y++) {
        const line = y * width;
        for (let x = x0; x < x0 + side && x < width; x++) pixels[line + x] = color;
      }
    }
    context.putImageData(image, 0, 0);
    count.textContent = alive.toLocaleString("en-US");
    algorithm.textContent = bright > 0.98 ? "A*" : bright < 0.02 ? "Costo Uniforme" : "el algoritmo";
  };

  const timeline = chapterTimeline("healthcare");
  timeline
    .to({}, { duration: 1.1 })
    .to(state, { prune: 1, duration: 1.2, ease: "power1.inOut", onUpdate: () => void (dirty = true) })
    .to({}, { duration: 0.45 });
  score(timeline, [[1.15, "glide"], [2.28, "ready"]]);
  if (reduced) state.prune = 1;

  whileVisible("healthcare", () => {
    if (!dirty) return;
    dirty = false;
    paint();
  });
}
