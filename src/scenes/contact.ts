import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { $, $$, reduced, whileVisible } from "../util";

export function initContact() {
  if (reduced || !matchMedia("(hover: hover)").matches) return;
  const title = $(".contact-title");
  const { chars } = SplitText.create(title, { type: "chars", charsClass: "char" });
  const widths = chars.map(() => 100);
  const pointer = { x: innerWidth * 0.3, y: 0 };
  addEventListener("pointermove", (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });
  whileVisible("contacto", (_, delta) => {
    chars.forEach((char, i) => {
      const box = char.getBoundingClientRect();
      const distance = Math.abs(pointer.x - (box.left + box.width / 2)) / (innerWidth * 0.32);
      const target = 78 + 47 * Math.max(0, 1 - distance) ** 1.4;
      widths[i] += (target - widths[i]) * Math.min(1, delta * 7);
      (char as HTMLElement).style.setProperty("--wdth", widths[i].toFixed(1));
    });
  });

  $$("[data-magnet]").forEach((button) => {
    const x = gsap.quickTo(button, "x", { duration: 0.5, ease: "power3" });
    const y = gsap.quickTo(button, "y", { duration: 0.5, ease: "power3" });
    button.addEventListener("pointermove", (e) => {
      const box = button.getBoundingClientRect();
      x((e.clientX - box.left - box.width / 2) * 0.25);
      y((e.clientY - box.top - box.height / 2) * 0.35);
    });
    button.addEventListener("pointerleave", () => gsap.to(button, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.4)", overwrite: true }));
  });
}
