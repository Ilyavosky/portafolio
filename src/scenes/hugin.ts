import { score } from "../sound";
import { $, $$, chapterTimeline, reduced } from "../util";

const PERMISSIONS = 32;

const ROLES: Record<string, { name: string; ids: number[] }> = {
  admin: { name: "administrador", ids: Array.from({ length: PERMISSIONS }, (_, i) => i + 1) },
  biologo: { name: "biólogo", ids: [1, 2, 3, 4, 5, 6, 7, 13, 14, 16, 17, 18, 19, 21, 22, 28, 29, 31, 32] },
  veterinario: { name: "veterinario", ids: [3, 7, 8, 9, 11, 12, 16, 17, 18, 19, 20, 21, 22, 31, 32] },
  patologo: { name: "patólogo", ids: [3, 4, 5, 6, 7, 11, 23, 24, 25, 26, 27] },
  cuidador: { name: "cuidador", ids: [3, 7, 11, 16, 21, 26, 31] },
};

function initRoles() {
  const buttons = $$<HTMLButtonElement>("[data-role]");
  const permits = $$("[data-permit]");
  const count = $(".permit-count");
  const show = (role: string) => {
    const { name, ids } = ROLES[role];
    buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.role === role)));
    permits.forEach((permit) => {
      const allowed = ids.includes(Number(permit.dataset.permit));
      permit.classList.toggle("denied", !allowed);
      permit.setAttribute("aria-label", `${permit.textContent}: ${allowed ? "sí" : "no"}`);
    });
    count.textContent = `El ${name} tiene ${ids.length === PERMISSIONS ? "los 32 permisos" : `${ids.length} de los 32 permisos`}.`;
  };
  buttons.forEach((button) => button.addEventListener("click", () => show(button.dataset.role!)));
  show("veterinario");
}

export function initHugin() {
  initRoles();
  const [origin, quarantine, exhibit, report] = $$(".page .ink");
  const lines = $$(".story-line li");
  const starts = [0.95, 1.7, 2.45, 3.2];

  const timeline = chapterTimeline("hugin-munin");
  timeline
    .fromTo(".board", { yPercent: 45, rotation: 9 }, { yPercent: 0, rotation: 1.5, duration: 0.7, ease: "power3.out" }, 0)
    .fromTo(".macaw", { xPercent: -30, yPercent: 60, rotation: -16 }, { xPercent: 0, yPercent: 0, rotation: -3, duration: 0.75, ease: "power3.out" }, 0.1);

  const write = (ink: HTMLElement, at: number) => {
    ink.innerHTML = [...ink.textContent!].map((letter) => `<span>${letter}</span>`).join("");
    const letters = $$("span", ink);
    letters.forEach((letter) => (letter.style.opacity = "0"));
    timeline.to(letters, { opacity: 1, duration: 0.02, stagger: 0.28 / letters.length }, at);
  };
  write(origin, starts[0] + 0.1);
  write(quarantine, starts[1] + 0.1);
  write(report, starts[2] + 0.1);
  timeline.fromTo(quarantine, { "--struck": 0 }, { "--struck": 1, duration: 0.15 }, starts[3] + 0.05);
  write(exhibit, starts[3] + 0.25);

  lines.forEach((line, i) => {
    timeline.fromTo(line, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.12 }, starts[i]);
    if (i < lines.length - 1) timeline.to(line, { autoAlpha: 0, y: -18, duration: 0.1 }, starts[i + 1] - 0.1);
  });
  timeline.to({}, { duration: 0.35 });

  score(timeline, [
    [0.6, "thock"],
    [1.1, "tick"],
    [1.85, "tick", { pitch: 2 }],
    [2.6, "tick", { pitch: 4 }],
    [3.5, "success"],
  ]);
  if (reduced) timeline.progress(1);
}
