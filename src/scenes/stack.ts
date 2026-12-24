import { score } from "../sound";
import { $, $$, chapterTimeline, compact, reduced, sideways, whileVisible } from "../util";

const FRAMES = 91;
const DENSE = [[0, 31], [35, 45], [48, 58], [62, 72], [75, 85]];
const available = (index: number) => index % 2 === 0 || DENSE.some(([from, to]) => index >= from && index <= to);
const RATIO = 1200 / 1032;
const BAR = 56;

export function initStack() {
  const canvas = $<HTMLCanvasElement>("#stack-canvas");
  const context = canvas.getContext("2d")!;
  const copy = $(".hero-copy");
  const captions = $$(".layer");
  const frames: (HTMLImageElement | undefined)[] = Array(FRAMES);
  const state = { u: 0, shift: 0 };
  let drawn = "";

  const load = (index: number) =>
    new Promise<void>((done) => {
      if (frames[index]) return done();
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        frames[index] = image;
        drawn = "";
        done();
      };
      image.onerror = () => done();
      image.src = `/hero/${String(index).padStart(3, "0")}.webp`;
    });

  const loadAll = async () => {
    await load(0);
    if (reduced) return;
    for (const step of [8, 4, 2, 1]) {
      const batch: Promise<void>[] = [];
      for (let i = 0; i < FRAMES; i += step) if (available(i)) batch.push(load(i));
      await Promise.all(batch);
    }
  };

  const nearest = (target: number) => {
    for (let gap = 0; gap < FRAMES; gap++) {
      if (frames[target - gap]) return target - gap;
      if (frames[target + gap]) return target + gap;
    }
    return -1;
  };

  let width = 0;
  let copyBottom = 0;
  let captionTop = 0;
  let height = 0;
  const resize = () => {
    const ratio = Math.min(devicePixelRatio, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    copyBottom = copy.offsetTop + copy.offsetHeight;
    captionTop = Math.min(...captions.map((caption) => caption.offsetTop));
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.imageSmoothingQuality = "high";
    drawn = "";
  };
  addEventListener("resize", resize);
  resize();

  const paint = () => {
    const index = nearest(Math.round(state.u * (FRAMES - 1)));
    const key = `${index}|${state.shift.toFixed(4)}`;
    if (index < 0 || key === drawn) return;
    drawn = key;
    const beside = !compact.matches || sideways.matches;
    const full = Math.min(width * 1.45, height * 0.72 * RATIO);
    const room = captionTop - BAR;
    const fitted = Math.min(full, room * 1.12 * RATIO);
    const w = beside ? Math.min(height * 1.08 * RATIO, width * (sideways.matches ? 0.6 : 0.74)) : full + (fitted - full) * state.shift;
    const h = w / RATIO;
    const x = beside ? width * (sideways.matches ? 0.73 : 0.705) - w / 2 : (width - w) / 2;
    const rest = Math.max(height * 0.74, copyBottom + h * 0.33);
    const y = (beside ? height * (0.57 - state.shift * 0.045) : rest + (BAR + room / 2 - rest) * state.shift) - h / 2;
    context.clearRect(0, 0, width, height);
    context.drawImage(frames[index]!, x, y, w, h);
  };

  const timeline = chapterTimeline("inicio");
  timeline
    .to(".hero-copy", { yPercent: -35, autoAlpha: 0, duration: 0.7 }, 0.15)
    .to(state, { shift: 1, duration: 1.2, ease: "power1.inOut" }, 0.15)
    .to(state, { u: 0.33, duration: 1.25 }, 0.1);
  captions.forEach((caption, i) => {
    const start = 1.35 + i;
    timeline.fromTo(caption, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.22 }, start);
    if (i === captions.length - 1) return;
    timeline
      .to(state, { u: 0.4 + i * 0.15, duration: 0.72 }, start)
      .to(state, { u: 0.48 + i * 0.15, duration: 0.33 }, start + 0.72)
      .to(caption, { autoAlpha: 0, y: -40, duration: 0.18 }, start + 0.78);
  });
  timeline.to(state, { u: 1, duration: 0.85 }, 5.35);
  score(timeline, captions.map((_, i) => [1.4 + i, "latch", { pitch: 2 - i * 1.5 }]));
  if (reduced) captions.forEach((caption) => (caption.hidden = true));

  whileVisible("inicio", paint);
  void loadAll();
}
