import { gsap } from "gsap";
import { score } from "../sound";
import { $, $$, chapterTimeline, random, reduced } from "../util";

const media = import.meta.glob<string>("../media/trip/*.webp", { eager: true, query: "?url", import: "default" });
const url = (name: string) => media[`../media/trip/${name}.webp`];

const PHOTOS = [551, 655, 823, 223, 839, 1011, 1035, 390, 171, 452, 195, 548, 113, 828];
const REJECTED = new Set([3, 8, 12]);
const COUNT = PHOTOS.length;

export function initMemento() {
  const box = $(".tiles");
  const screen = $(".film-screen");
  const next = random(12);
  for (let i = 0; i < COUNT; i++) {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.innerHTML = `<img src="${url(`tile-${PHOTOS[i]}`)}" width="640" height="480" alt="" />`;
    box.append(tile);
  }
  const story = PHOTOS.filter((_, i) => !REJECTED.has(i));
  screen.innerHTML = story.map((id) => `<img src="${url(`film-${id}`)}" width="1200" height="675" loading="lazy" alt="" />`).join("");

  const tiles = $$(".tile");
  const frames = $$<HTMLImageElement>(".film-screen img");
  const agents = $$(".agents li");
  const spots = tiles.map(() => ({ dx: (next() - 0.5) * 0.55, dy: (next() - 0.5) * 0.25, turn: (next() - 0.5) * 22 }));
  const columns = () => (box.clientWidth / box.clientHeight < 1.35 ? 4 : 5);
  const spotX = (i: number) => {
    const x = ((i % columns()) + 0.5 + spots[i].dx) / columns();
    return columns() === 4 ? 0.5 + (x - 0.5) * 0.88 : x;
  };
  const spotY = (i: number) => (Math.floor(i / columns()) + 0.5 + spots[i].dy) / (columns() === 4 ? 4.1 : 3.35);

  const measure = () => {
    const [across, down] = columns() === 4 ? [0.3, 0.31] : [0.235, 0.47];
    box.style.setProperty("--w", `${Math.min(box.clientWidth * across, box.clientHeight * down)}px`);
  };
  measure();
  addEventListener("resize", measure);
  const tileWidth = () => parseFloat(box.style.getPropertyValue("--w"));
  const tileHeight = () => tileWidth() * 0.75;
  const kept = tiles.map((_, i) => i).filter((i) => !REJECTED.has(i));
  const pitch = () => tileWidth() * 1.03;
  const stripY = () => box.clientHeight * 0.74 - tileHeight() / 2;
  const pan = () => pitch() * kept.length - box.clientWidth * 0.85;

  const timeline = chapterTimeline("memento");
  const speak = (index: number, start: number, end: number) => {
    timeline.fromTo(agents[index], { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.12 }, start);
    if (index < agents.length - 1) timeline.to(agents[index], { autoAlpha: 0, y: -18, duration: 0.1 }, end - 0.1);
  };

  tiles.forEach((tile, i) => {
    timeline.fromTo(
      tile,
      {
        x: () => box.clientWidth * (spotX(i) + (i % 2 ? 0.5 : -0.2)),
        y: () => box.clientHeight * (1.3 + (i % 3) * 0.25),
        rotation: spots[i].turn * 3,
        scale: 1,
        opacity: 1,
      },
      {
        x: () => box.clientWidth * spotX(i) - tileWidth() / 2,
        y: () => box.clientHeight * spotY(i) - tileHeight() / 2,
        rotation: spots[i].turn,
        duration: 0.8,
        ease: "power3.out",
      },
      0.1 + i * 0.035,
    );
  });

  speak(0, 1.35, 1.95);
  timeline.to(
    tiles.filter((_, i) => REJECTED.has(i)),
    { opacity: 0, scale: 0.6, y: "+=60", duration: 0.3, stagger: 0.06 },
    1.5,
  );
  speak(1, 1.95, 2.45);
  kept.forEach((tileIndex, slot) => {
    timeline.to(
      tiles[tileIndex],
      {
        x: () => slot * pitch(),
        y: stripY,
        rotation: 0,
        duration: 0.5,
        ease: "power2.inOut",
      },
      1.98 + slot * 0.022,
    );
  });
  speak(2, 2.45, 3);
  const strip = kept.map((i) => tiles[i]);
  timeline.to(strip, { x: (n: number) => n * pitch() - pan(), duration: 0.95, ease: "power1.inOut" }, 2.55);
  speak(3, 3, 3.45);
  speak(4, 3.45, 5);
  timeline
    .to(strip, { x: () => box.clientWidth / 2 - tileWidth() / 2, y: () => box.clientHeight / 2 - tileHeight() / 2, scale: 0.4, opacity: 0, duration: 0.35, ease: "power2.in" }, 3.5)
    .fromTo(".film", { autoAlpha: 0, scale: 0.35 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: "power3.out" }, 3.72)
    .fromTo(".film-bar span", { scaleX: 0 }, { scaleX: 1, duration: 1.1 }, 4);
  frames.forEach((frame, i) => {
    gsap.set(frame, { opacity: i ? 0 : 1 });
    timeline.fromTo(frame, { scale: 1.12, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.3 }, 3.95 + i * 0.1);
    if (i) timeline.to(frame, { opacity: 1, duration: 0.03 }, 4 + i * 0.1);
  });
  timeline.to({}, { duration: 0.2 });
  score(timeline, [
    [0.4, "thock", { volume: 0.5 }],
    [0.65, "thock", { volume: 0.5, pitch: 2 }],
    [0.9, "thock", { volume: 0.5, pitch: -1 }],
    [1.4, "pop"],
    [2, "pop", { pitch: 2 }],
    [2.5, "pop", { pitch: 4 }],
    [3.05, "pop", { pitch: 5 }],
    [3.5, "pop", { pitch: 7 }],
    [3.85, "complete"],
  ]);
  if (reduced) timeline.progress(1);
}
