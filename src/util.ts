import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export const $ = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)!;

export const $$ = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(selector));

export const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

export const compact = matchMedia("(max-width: 1023px), (max-aspect-ratio: 1/1), (max-height: 540px)");
export const sideways = matchMedia("(max-height: 540px) and (min-aspect-ratio: 1/1)");

export function openArea(id: string) {
  const stage = $(`#${id} .stage`);
  const head = $(".head", stage);
  const facts = $(".facts", stage);
  if (sideways.matches) {
    const left = facts.offsetLeft + facts.offsetWidth;
    return { x: (left + stage.clientWidth) / 2, top: 60, bottom: facts.offsetTop + facts.offsetHeight };
  }
  return { x: stage.clientWidth * 0.55, top: head.offsetTop + head.offsetHeight, bottom: facts.offsetTop };
}

export function closeOnBackdrop(dialog: HTMLDialogElement) {
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) dialog.close();
  });
}

export function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function chapterTimeline(id: string) {
  const timeline = gsap.timeline({ defaults: { ease: "none" }, paused: reduced });
  if (!reduced) {
    const sheet = $(`#${id} > .sheet`);
    ScrollTrigger.create({
      animation: timeline,
      trigger: `#${id}`,
      start: "top top",
      endTrigger: sheet ?? `#${id}`,
      end: sheet ? "top bottom" : "bottom bottom",
      scrub: 0.4,
      invalidateOnRefresh: true,
    });
  }
  return timeline;
}

export function whileVisible(id: string, frame: (time: number, delta: number) => void) {
  let running = false;
  const tick = (time: number, delta: number) => frame(time, Math.min(delta, 50) / 1000);
  const toggle = (visible: boolean) => {
    if (visible === running) return;
    running = visible;
    if (visible) gsap.ticker.add(tick);
    else gsap.ticker.remove(tick);
  };
  ScrollTrigger.create({
    trigger: `#${id}`,
    start: "top top+=2",
    end: "bottom top",
    onToggle: (self) => toggle(self.isActive),
    onRefresh: (self) => toggle(self.isActive),
  });
}
