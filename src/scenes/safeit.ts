import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { scrollSound, sound } from "../sound";
import { $, reduced } from "../util";

const MARKS = [
  [0.193, 0.135],
  [0.571, 0.135],
  [0.346, 0.458],
  [0.761, 0.458],
  [0.27, 0.782],
];

function priority(cvss: number, epss: number, exploited: boolean) {
  const score = Math.min(100, cvss * 10 + epss * 20);
  return Math.round(exploited ? Math.max(90, score) : score);
}

const word = (score: number) => (score >= 90 ? "crítica" : score >= 70 ? "alta" : score >= 40 ? "media" : "baja");

export function initSafeit() {
  const rack = $(".rack");
  const marks = MARKS.map(([x, y]) => {
    const mark = document.createElement("i");
    mark.className = "mark";
    mark.style.left = `${x * 100}%`;
    mark.style.top = `${y * 100}%`;
    $(".rack-face").append(mark);
    return mark;
  });

  if (!reduced) {
    const sweep = gsap.timeline({ paused: true });
    sweep.set(marks, { autoAlpha: 0 }).fromTo(".scan", { yPercent: -100, y: 0 }, { yPercent: 60, duration: 1.8, ease: "none" }, 0);
    marks.forEach((mark, i) => {
      sweep.fromTo(mark, { autoAlpha: 0, scale: 2.4 }, { autoAlpha: 1, scale: 1, duration: 0.35, ease: "power3.out" }, 0.18 + MARKS[i][1] * 1.12);
    });
    [...new Set(MARKS.map(([, y]) => y))].forEach((y, i) => sweep.call(() => scrollSound("warning", { volume: 0.35, pitch: -i * 2 }), [], 0.2 + y * 1.12));
    gsap.set(marks, { autoAlpha: 0 });
    rack.addEventListener("click", () => sweep.restart());
    ScrollTrigger.create({
      trigger: "#safeit",
      start: () => `top+=${innerHeight * 0.75} top`,
      onEnter: () => sweep.restart(),
    });
  }

  const cvss = $<HTMLInputElement>("#cvss");
  const epss = $<HTMLInputElement>("#epss");
  const kev = $<HTMLInputElement>("#kev");
  const shown = { value: 0 };
  const update = () => {
    const score = priority(+cvss.value, +epss.value, kev.checked);
    $("#cvss-out").textContent = (+cvss.value).toFixed(1);
    $("#epss-out").textContent = `${Math.round(+epss.value * 100)} %`;
    $("#score-word").textContent = word(score);
    gsap.to(shown, {
      value: score,
      duration: reduced ? 0 : 0.35,
      overwrite: true,
      onUpdate: () => void ($("#score").textContent = String(Math.round(shown.value))),
    });
  };
  [cvss, epss, kev].forEach((input) => input.addEventListener("input", update));
  [cvss, epss].forEach((input) =>
    input.addEventListener("input", () => sound("tick", { volume: 0.6, pitch: Math.round((+input.value / +input.max) * 12) - 6 })),
  );
  kev.addEventListener("change", () => sound(kev.checked ? "on" : "off"));
  $(".risk").addEventListener("submit", (event) => event.preventDefault());
  update();
}
