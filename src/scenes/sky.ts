import after from "../media/sky-1991.webp";
import before from "../media/sky-1950.webp";
import difference from "../media/sky-diff.webp";
import { scrollSound, sound } from "../sound";
import { $, $$, chapterTimeline, compact, openArea, reduced, sideways, whileVisible } from "../util";

type Mode = "blink" | "diff";

const STAR = [
  { x: 0.6045, y: 0.6134 },
  { x: 0.6123, y: 0.402 },
];
const YEARS = ["1950", "1991"];

const load = (src: string) => {
  const image = new Image();
  image.src = src;
  return image;
};

export function initSky() {
  const canvas = $<HTMLCanvasElement>("#sky-canvas");
  const context = canvas.getContext("2d")!;
  const status = $(".sky-status");
  const buttons = $$<HTMLButtonElement>(".segmented button");
  const plates = [load(before), load(after)];
  const residue = load(difference);

  let width = 0;
  let height = 0;
  let frame = { x: 0, y: 0, w: 0, h: 0 };
  let mode: Mode = "blink";
  let epoch = 0;
  let shownEpoch = -1;
  let fade = 0;
  let foundAt = -1;

  const resize = () => {
    const ratio = Math.min(devicePixelRatio, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const wide = !compact.matches;
    const area = openArea("spectrahive");
    const controls = $(".sky-ui").offsetTop + $(".segmented").offsetTop;
    const aspect = 2200 / 1296;
    const tight = !wide && !sideways.matches && controls - area.top < 190;
    const middle = tight ? { x: width - 90, y: ($("#spectrahive .head").offsetTop + $("#spectrahive .title").offsetHeight + controls) / 2 } : { x: area.x, y: (area.top + controls) / 2 };
    const w = Math.max(width * (wide ? 1.04 : 1), height * aspect * (wide ? 1.12 : 1));
    const h = w / aspect;
    const center = { x: (STAR[0].x + STAR[1].x) / 2, y: (STAR[0].y + STAR[1].y) / 2 };
    const clamp = (value: number, low: number) => Math.min(0, Math.max(low, value));
    frame = {
      w,
      h,
      x: clamp((wide ? width * 0.66 : middle.x) - center.x * w, width - w),
      y: clamp((wide ? height * 0.42 : middle.y) - center.y * h, height - h - (wide || sideways.matches ? 0 : 150)),
    };
  };
  addEventListener("resize", resize);
  resize();

  const place = (star: { x: number; y: number }) => ({ x: frame.x + star.x * frame.w, y: frame.y + star.y * frame.h });

  const describe = () => {
    if (mode === "diff") status.textContent = "Al restar las placas solo queda lo que cambió";
    else if (foundAt < 0) status.textContent = `Placa real de ${YEARS[epoch]}`;
  };

  const setMode = (value: Mode) => {
    mode = value;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === value)));
    if (value === "blink" && foundAt > 0) status.textContent = "Es la estrella de Barnard, la que más rápido cruza el cielo";
    describe();
  };
  buttons.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode as Mode)));

  canvas.addEventListener("click", (event) => {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    if (STAR.map(place).some((p) => Math.hypot(x - p.x, y - p.y) < 44)) {
      foundAt = performance.now();
      sound("sparkle");
      status.textContent = "Es la estrella de Barnard, la que más rápido cruza el cielo";
    } else if (foundAt < 0) {
      sound("denied", { volume: 0.4 });
      status.textContent = "Esa no se movió. Busca una de las más brillantes";
    }
  });

  whileVisible("spectrahive", (time, delta) => {
    epoch = reduced ? 0 : Math.floor(time / 0.9) % 2;
    if (epoch !== shownEpoch) {
      shownEpoch = epoch;
      if (foundAt < 0 && status.textContent!.startsWith("Placa")) describe();
    }
    fade += ((mode === "diff" ? 1 : 0) - fade) * Math.min(1, delta * 5);
    const { x, y, w, h } = frame;
    context.globalAlpha = 1;
    context.fillStyle = "#0d0a3a";
    context.fillRect(0, 0, width, height);
    if (fade > 0.01 && residue.complete) context.drawImage(residue, x, y, w, h);
    context.globalAlpha = 1 - fade;
    if (plates[epoch].complete) context.drawImage(plates[epoch], x, y, w, h);
    context.globalAlpha = 1;

    const grow = foundAt > 0 ? Math.min(1, (performance.now() - foundAt) / 600) : fade;
    if (grow < 0.02) return;
    const eased = 1 - (1 - grow) ** 3;
    const [a, b] = STAR.map(place);
    context.strokeStyle = "#fff";
    context.lineWidth = 1.5;
    context.globalAlpha = eased;
    for (const p of [a, b]) {
      context.beginPath();
      context.arc(p.x, p.y, 22 + (1 - eased) * 40, 0, Math.PI * 2);
      context.stroke();
    }
    const span = Math.hypot(b.x - a.x, b.y - a.y);
    const step = { x: (b.x - a.x) / span, y: (b.y - a.y) / span };
    context.beginPath();
    context.moveTo(a.x + step.x * 26, a.y + step.y * 26);
    context.lineTo(a.x + step.x * (26 + (span - 52) * eased), a.y + step.y * (26 + (span - 52) * eased));
    context.stroke();
    context.fillStyle = "#fff";
    context.font = '600 15px "Mona Sans", sans-serif';
    context.fillText(YEARS[0], a.x + 34, a.y + 5);
    context.fillText(YEARS[1], b.x + 34, b.y + 5);
    context.globalAlpha = 1;
  });

  const timeline = chapterTimeline("spectrahive");
  let wasDiff = false;
  timeline.to({}, {
    duration: 1,
    onUpdate() {
      const diff = timeline.progress() > 0.72;
      if (diff !== wasDiff) {
        setMode(diff ? "diff" : "blink");
        scrollSound("switch", { volume: 0.5 });
      }
      wasDiff = diff;
    },
  });
}
