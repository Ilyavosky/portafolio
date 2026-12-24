import { score } from "../sound";
import { $, $$, chapterTimeline, random, reduced } from "../util";

const BARS = 56;
const TURN = 1.35;
const FIRST = 0.75;

export function initKotoba() {
  const wave = $(".wave");
  const next = random(41);
  wave.innerHTML = "<span></span>".repeat(BARS);
  const bars = $$("span", wave);

  const turns = $$(".turns > li").map((turn) => {
    const say = $(".say", turn);
    say.innerHTML = say.textContent!.split(" ").map((word) => `<span>${word}</span>`).join(" ");
    const words = $$("span", say);
    words.forEach((word) => (word.style.opacity = "0.18"));
    return { turn, words, answer: $(".answer", turn), verdict: $(".verdict", turn) };
  });
  const screens = $$(".lcd p");

  const timeline = chapterTimeline("kotoba");
  timeline.fromTo(".booth", { yPercent: 16, rotation: 2.5 }, { yPercent: 0, rotation: 0, duration: 0.8, ease: "power2.out" }, 0);
  timeline.set(screens.slice(1), { autoAlpha: 0 }, 0);

  turns.forEach(({ turn, words, answer, verdict }, i) => {
    const start = FIRST + i * TURN;
    const shape = bars.map((_, n) => {
      const phrase = Math.abs(Math.sin((n / BARS) * Math.PI * (words.length + 0.4)));
      return 0.08 + phrase * (0.35 + next() * 0.65);
    });
    if (i) timeline.set(turn, { autoAlpha: 1 }, start - 0.02);
    else timeline.set(turn, { autoAlpha: 1 }, 0);
    if (i) timeline.to(screens[i], { autoAlpha: 0, duration: 0.02 }, start).to(screens[0], { autoAlpha: 1, duration: 0.02 }, start);
    timeline
      .to(bars, { scaleY: (n: number) => shape[n], duration: 0.08, stagger: 0.35 / BARS }, start)
      .to(words, { opacity: 1, duration: 0.06, stagger: 0.42 / words.length }, start + 0.04)
      .to(bars, { scaleY: 0.05, duration: 0.12 }, start + 0.55)
      .fromTo(answer, { autoAlpha: 0, x: 36 }, { autoAlpha: 1, x: 0, duration: 0.16, ease: "power2.out" }, start + 0.58)
      .fromTo(verdict, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.14, ease: "power2.out" }, start + 0.82)
      .to(screens[0], { autoAlpha: 0, duration: 0.02 }, start + 0.84)
      .to(screens[i + 1], { autoAlpha: 1, duration: 0.02 }, start + 0.84);
    if (i < turns.length - 1) timeline.to(turn, { autoAlpha: 0, duration: 0.08 }, start + TURN - 0.12);
  });
  timeline.to({}, { duration: 0.3 });

  score(
    timeline,
    turns.flatMap((_, i) => {
      const start = FIRST + i * TURN;
      return [
        [start + 0.05, "tap", { volume: 0.5, pitch: i }],
        [start + 0.6, "bubble"],
        [start + 0.84, i === 2 ? "success" : "tick", { pitch: i === 1 ? -4 : 0 }],
      ] as Parameters<typeof score>[1];
    }),
  );
  if (reduced) timeline.progress(1);
}
