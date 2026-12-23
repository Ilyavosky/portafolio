import aerial from "../media/aerial.webp";
import droneImage from "../media/drone.webp";
import { gsap } from "gsap";
import { score } from "../sound";
import { $, chapterTimeline, compact, openArea, reduced, whileVisible } from "../util";

type Point = [number, number];

const ASPECT = 2720 / 1530;
const PERSON = { x: 0.6085, y: 0.478 };
const STEPS = 240;
const ROUTES: Point[][] = [
  [[-0.05, 0.98], [0.1, 0.7], [0.08, 0.3], [0.24, 0.12], [0.33, 0.45], [0.36, 0.82]],
  [[-0.05, 1.05], [0.28, 0.95], [0.46, 0.7], [0.45, 0.3], [0.56, 0.2], [0.6085, 0.478]],
  [[0.1, 1.08], [0.55, 0.9], [0.82, 0.86], [0.9, 0.5], [0.8, 0.2], [0.72, 0.05]],
];

function spline(points: Point[]) {
  const path: { x: number; y: number }[] = [];
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  for (let s = 0; s <= STEPS; s++) {
    const t = (s / STEPS) * (points.length - 1);
    const i = Math.min(points.length - 2, Math.floor(t));
    const f = t - i;
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const mix = (k: 0 | 1) =>
      0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f ** 2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3);
    path.push({ x: mix(0), y: mix(1) });
  }
  return path;
}

export function initTerrain() {
  const canvas = $<HTMLCanvasElement>("#terrain-canvas");
  const context = canvas.getContext("2d")!;
  const label = $(".terrain-ui");
  const photo = new Image();
  photo.src = aerial;
  const drone = new Image();
  drone.src = droneImage;
  const paths = ROUTES.map(spline);

  const mask = document.createElement("canvas");
  mask.width = 1088;
  mask.height = Math.round(1088 / ASPECT);
  const brush = mask.getContext("2d")!;
  const lit = document.createElement("canvas");
  const light = lit.getContext("2d")!;

  const state = { search: 0.04, dive: 0, found: 0 };
  let painted = -1;
  let width = 0;
  let height = 0;
  let ratio = 1;
  let wide = true;
  let area = { x: 0, top: 0, bottom: 0 };

  const resize = () => {
    ratio = Math.min(devicePixelRatio, 1.75);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    wide = !compact.matches;
    area = openArea("rastroaereo");
    canvas.width = lit.width = width * ratio;
    canvas.height = lit.height = height * ratio;
  };
  addEventListener("resize", resize);
  resize();

  const reveal = (step: number) => {
    if (step === painted) return;
    if (step < painted) {
      brush.clearRect(0, 0, mask.width, mask.height);
      painted = -1;
    }
    for (const path of paths) {
      for (let i = painted + 1; i <= step; i++) {
        const x = path[i].x * mask.width;
        const y = path[i].y * mask.height;
        const glow = brush.createRadialGradient(x, y, 34, x, y, 74);
        glow.addColorStop(0, "rgba(0,0,0,.5)");
        glow.addColorStop(1, "rgba(0,0,0,0)");
        brush.fillStyle = glow;
        brush.fillRect(x - 74, y - 74, 148, 148);
      }
    }
    painted = step;
  };

  const frameOf = () => {
    const cover = Math.max(width, height * ASPECT);
    const w = cover * (1.02 + state.dive * (wide ? 1.15 : 0.55));
    const h = w / ASPECT;
    const focus = wide ? { x: width * 0.67, y: height * 0.47 } : { x: area.x, y: (area.top + area.bottom) / 2 - 20 };
    const clamp = (value: number, low: number) => Math.min(0, Math.max(low, value));
    const wideShot = { x: wide ? (width - w) / 2 : width * 0.5 - 0.5 * w, y: (height - h) / 2 };
    const closeUp = { x: focus.x - PERSON.x * w, y: focus.y - PERSON.y * h };
    return {
      w,
      h,
      x: clamp(wideShot.x + (closeUp.x - wideShot.x) * state.dive, width - w),
      y: clamp(wideShot.y + (closeUp.y - wideShot.y) * state.dive, height - h),
    };
  };

  whileVisible("rastroaereo", (time) => {
    if (!photo.complete || !photo.naturalWidth) return;
    const step = Math.round(state.search * STEPS);
    reveal(step);
    const { x, y, w, h } = frameOf();

    light.setTransform(ratio, 0, 0, ratio, 0, 0);
    light.globalCompositeOperation = "source-over";
    light.clearRect(0, 0, width, height);
    light.drawImage(mask, x, y, w, h);
    light.globalCompositeOperation = "source-in";
    light.drawImage(photo, x, y, w, h);

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.globalAlpha = 1;
    context.drawImage(photo, x, y, w, h);
    context.fillStyle = "rgba(5,30,24,.74)";
    context.fillRect(0, 0, width, height);
    context.drawImage(lit, 0, 0, width, height);

    const size = Math.max(72, w * 0.07 - state.dive * w * 0.016);
    paths.forEach((path, i) => {
      const p = path[step];
      const q = path[Math.min(STEPS, step + 3)];
      const r = path[Math.max(0, step - 3)];
      const angle = Math.atan2((q.y - r.y) * h, (q.x - r.x) * w) + Math.PI / 2;
      const drift = reduced ? 0 : Math.sin(time * 1.7 + i * 2.1) * 3;
      const hover = i === 1 ? state.found : 0;
      const px = x + p.x * w + drift - hover * size * 0.2;
      const py = y + p.y * h + drift * 0.6 - hover * size * 1.15;
      context.save();
      context.globalAlpha = 0.45;
      context.translate(px + size * 0.32, py + size * 0.42);
      context.rotate(angle);
      context.filter = "brightness(0) blur(5px)";
      if (drone.complete) context.drawImage(drone, -size / 2, -size / 2, size, size);
      context.restore();
      context.save();
      context.translate(px, py);
      context.rotate(angle);
      context.filter = "brightness(1.75) contrast(1.05)";
      if (drone.complete) context.drawImage(drone, -size / 2, -size / 2, size, size);
      context.restore();
    });

    const px = x + PERSON.x * w;
    const py = y + PERSON.y * h;
    const half = w * 0.017 * (1.6 - state.found * 0.6);
    if (state.found > 0.01) {
      context.globalAlpha = state.found;
      context.strokeStyle = "#fff";
      context.lineWidth = 2.5;
      const arm = half * 0.45;
      context.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        context.moveTo(px + sx * half, py + sy * (half - arm));
        context.lineTo(px + sx * half, py + sy * half);
        context.lineTo(px + sx * (half - arm), py + sy * half);
      }
      context.stroke();
      context.globalAlpha = 1;
    }
    label.style.setProperty("--x", `${wide ? px + half + 14 : px - 84}px`);
    label.style.setProperty("--y", `${wide ? py - 24 : py + half + 14}px`);
  });

  const timeline = chapterTimeline("rastroaereo");
  timeline
    .to(state, { search: 1, duration: 2.7 }, 0.35)
    .to(state, { dive: 1, duration: 1.9, ease: "power1.inOut" }, 1.25)
    .to(state, { found: 1, duration: 0.3 }, 3.05)
    .fromTo(".found", { autoAlpha: 0, x: -12 }, { autoAlpha: 1, x: 0, duration: 0.2 }, 3.15)
    .to({}, { duration: 0.35 });
  score(timeline, [[3.1, "ping"]]);
  if (reduced) timeline.progress(1);
  gsap.set(".found", { transformOrigin: "0% 50%" });
}
