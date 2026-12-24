import { gsap } from "gsap";
import { $$, random, reduced } from "./util";

const WIDTH = 1600;
const HEIGHT = 100;

function ridge(seed: number, base: number, amplitude: number, upward: boolean) {
  const next = random(seed);
  const waves = [0.0026, 0.0061, 0.013, 0.037, 0.09].map((frequency, i) => ({
    frequency: frequency * (0.8 + next() * 0.5),
    phase: next() * 6.28,
    size: amplitude / 1.75 ** i,
  }));
  const points: string[] = [];
  for (let x = 0; x <= WIDTH; x += 4) {
    const y = waves.reduce((sum, w) => sum + Math.sin(x * w.frequency + w.phase) * w.size, base) + (next() - 0.5) * 3;
    points.push(`${x} ${(upward ? HEIGHT - y : y).toFixed(1)}`);
  }
  const start = upward ? HEIGHT : 0;
  return `M0 ${start}L${points.join("L")}L${WIDTH} ${start}Z`;
}

function edge(seed: number, upward = false) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 ${WIDTH} ${HEIGHT}`);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("edge");
  if (upward) svg.classList.add("edge-top");
  svg.innerHTML = `<path d="${ridge(seed, 50, 15, upward)}"/><path d="${ridge(seed, 42, 15, upward)}"/>`;
  return svg;
}

export function initEdges() {
  const chapters = $$(".chapter");
  chapters.slice(0, -1).forEach((chapter, i) => {
    const svg = edge(97 + i * 31);
    if (chapter.querySelector(".sheet")) {
      svg.style.setProperty("--ground", "#fff");
      svg.style.setProperty("--rim", "var(--sheet-rim)");
    }
    chapter.append(svg);
    if (reduced) return;
    gsap.fromTo(
      svg,
      { scaleY: 0.35 },
      { scaleY: 1.25, ease: "none", scrollTrigger: { trigger: chapter, start: "bottom bottom", end: "bottom top", scrub: true } },
    );
  });
  $$(".sheet, .kit").forEach((sheet) => sheet.append(edge(411, true)));
}
