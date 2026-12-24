import { panFor, play, set, type CueName, type PlayOptions, type SoundSet } from "@foleyjs/core";
import soundSet from "./sound-set.json";
import { $$ } from "./util";

type Moment = [time: number, cue: CueName, options?: PlayOptions];

const STORE = "portafolio-sonido";
const SCROLL_GAP = 110;

let enabled = true;
let touched = false;
let quietUntil = 0;
let lastScrollCue = 0;

try {
  enabled = localStorage.getItem(STORE) !== "no";
} catch {
  enabled = true;
}

export function sound(cue: CueName, options?: PlayOptions) {
  if (enabled && touched) play(cue, options);
}

export function hush(milliseconds: number) {
  quietUntil = performance.now() + milliseconds;
}

export function scrollSound(cue: CueName, options?: PlayOptions) {
  const now = performance.now();
  if (document.hidden || now < quietUntil || now - lastScrollCue < SCROLL_GAP) return;
  lastScrollCue = now;
  sound(cue, options);
}

export function score(timeline: gsap.core.Timeline, moments: Moment[]) {
  let last = timeline.time();
  timeline.eventCallback("onUpdate", () => {
    const now = timeline.time();
    const crossed = moments.filter(([time]) => time > last && time <= now);
    last = now;
    if (crossed.length === 1) scrollSound(crossed[0][1], crossed[0][2]);
  });
}

export function initSound() {
  set({ volume: 0.5, space: 0.2, localize: 0.5, theme: soundSet as SoundSet });

  const toggles = $$<HTMLButtonElement>("[data-sound]");
  const show = () => toggles.forEach((toggle) => toggle.setAttribute("aria-pressed", String(enabled)));
  show();

  const touch = () => (touched = true);
  addEventListener("pointerup", touch, { capture: true });
  addEventListener("keydown", touch, { capture: true });

  toggles.forEach((toggle) =>
    toggle.addEventListener("click", () => {
      if (enabled) sound("off");
      enabled = !enabled;
      if (enabled) sound("on");
      show();
      try {
        localStorage.setItem(STORE, enabled ? "si" : "no");
      } catch {
        return;
      }
    }),
  );

  document.addEventListener("click", (event) => {
    const target = (event.target as Element).closest<HTMLElement>("a, button");
    if (!target || target.matches("[data-sound], [data-music]")) return;
    sound((target.dataset.cue as CueName) ?? "tap", { pan: panFor(target) });
  });

  if (!matchMedia("(hover: hover)").matches) return;
  $$(".rail a, .pill, .links a").forEach((element) =>
    element.addEventListener("pointerenter", () => sound("tick", { volume: 0.35, pan: panFor(element) })),
  );
}
