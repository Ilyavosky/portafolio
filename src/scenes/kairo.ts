import { gsap } from "gsap";
import { score } from "../sound";
import { $, $$, chapterTimeline, reduced } from "../util";

function offset(element: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = element;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

export function initKairo() {
  const root = $(".kairo");
  const check = $<SVGPathElement>(".ticket-done path");
  const timeline = chapterTimeline("kairo");

  timeline
    .fromTo(".phone", { yPercent: 14 }, { yPercent: 0, duration: 1, ease: "power2.out" }, 0)
    .fromTo(".bubble", { scale: 0.7, opacity: 0, transformOrigin: "100% 100%" }, { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(1.6)" }, 0.75)
    .fromTo(".ticket", { x: 120, rotation: 5, opacity: 0 }, { x: 0, rotation: 0, opacity: 1, duration: 0.6, ease: "power3.out" }, 0.85);

  $$(".bubble [data-to]").forEach((source, i) => {
    const field = $(`[data-field="${source.dataset.to}"]`, root);
    const clone = document.createElement("span");
    clone.className = "fly";
    clone.textContent = source.textContent;
    root.append(clone);
    const start = 1.6 + i * 0.42;
    const size = (element: Element) => parseFloat(getComputedStyle(element).fontSize);
    timeline
      .to(source, { color: "#2956bd", duration: 0.12 }, start - 0.1)
      .set(clone, { autoAlpha: 1 }, start)
      .fromTo(
        clone,
        { x: () => offset(source, root).x, y: () => offset(source, root).y, fontSize: () => size(source), autoAlpha: 0 },
        {
          keyframes: [
            { autoAlpha: 1, duration: 0.02 },
            { x: () => offset(field, root).x, y: () => offset(field, root).y, fontSize: () => size(field), duration: 0.42, ease: "power2.inOut" },
            { autoAlpha: 0, duration: 0.06 },
          ],
        },
        start,
      )
      .fromTo(field, { opacity: 0, color: "#2956bd" }, { opacity: 1, duration: 0.08 }, start + 0.42)
      .to(field, { color: "#000000", duration: 0.2 }, start + 0.55);
  });

  timeline
    .to(".ticket-ask", { autoAlpha: 0, y: -14, duration: 0.15 }, 3.95)
    .fromTo(".ticket-done", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.15 }, 4.05)
    .fromTo(check, { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.3 }, 4.1)
    .fromTo(".reply", { scale: 0.7, opacity: 0, transformOrigin: "0% 100%" }, { scale: 1, opacity: 1, duration: 0.25, ease: "back.out(1.6)" }, 4.35)
    .to({}, { duration: 0.3 });

  score(timeline, [
    [0.85, "bubble"],
    [2.02, "tap"],
    [2.44, "tap", { pitch: 2 }],
    [2.86, "tap", { pitch: 4 }],
    [3.28, "tap", { pitch: 7 }],
    [4.15, "success"],
    [4.45, "bubble", { volume: 0.6 }],
  ]);

  gsap.set(".fly", { autoAlpha: 0 });
  if (reduced) timeline.progress(1);
}
