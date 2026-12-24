import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { hush, scrollSound } from "./sound";
import { $, $$, closeOnBackdrop, reduced } from "./util";

export function initChrome() {
  const chapters = $$(".chapter");
  const papers = $$(".sheet, .kit");
  const links = $$<HTMLAnchorElement>(".rail a");
  const menu = $<HTMLDialogElement>(".menu");

  $(".menu-list").innerHTML = $(".rail ol").innerHTML;

  const lenis = reduced ? null : new Lenis({ lerp: 0.11 });
  if (lenis) {
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const settledAt = (chapter: HTMLElement) => {
    const top = chapter.getBoundingClientRect().top + scrollY;
    return chapter === chapters[0] ? 0 : top + innerHeight * 1.12;
  };

  const goTo = (hash: string, immediate = false) => {
    const chapter = chapters.find((c) => `#${c.id}` === hash);
    const sheet = papers.find((p) => p.id && `#${p.id}` === hash);
    if (!chapter && !sheet) return false;
    hush(1700);
    const place = chapter ? settledAt(chapter) : sheet!.getBoundingClientRect().top + scrollY;
    const target = Math.min(place, document.documentElement.scrollHeight - innerHeight);
    if (lenis && !immediate) lenis.scrollTo(target, { duration: 1.4, lock: true });
    else if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
    else scrollTo(0, target);
    return true;
  };

  document.addEventListener("click", (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link) return;
    const far = menu.open || link.classList.contains("skip");
    if (!goTo(link.hash, far)) return;
    event.preventDefault();
    history.replaceState(null, "", link.hash);
    if (menu.open) menu.close();
    const heading = $(`${link.hash} :is(h1, h2, h3)`);
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    heading.style.outline = "none";
  });

  $(".bar-index").addEventListener("click", () => {
    menu.showModal();
    lenis?.stop();
  });
  $(".menu-close").addEventListener("click", () => menu.close());
  menu.addEventListener("close", () => lenis?.start());

  $$<HTMLButtonElement>("[data-more]").forEach((button) => {
    const detail = $<HTMLDialogElement>(`#mas-${button.dataset.more}`);
    button.addEventListener("click", () => {
      detail.showModal();
      detail.scrollTop = 0;
      lenis?.stop();
    });
    $(".detail-close", detail).addEventListener("click", () => detail.close());
    detail.addEventListener("close", () => lenis?.start());
    closeOnBackdrop(detail);
  });

  const at = (y: number) => chapters.find((c) => c.getBoundingClientRect().bottom + innerWidth * 0.028 > y) ?? chapters.at(-1)!;
  const themeAt = (y: number) => {
    const chapter = at(y);
    const paper = papers.find((p) => chapter.contains(p));
    if (paper && paper.getBoundingClientRect().top <= y) return paper.classList.contains("kit") ? "kit" : "paper";
    return chapter.dataset.theme!;
  };

  const surfaces = $$("[data-adapt]");
  let heard = "";
  const adapt = () => {
    for (const surface of surfaces) {
      const box = surface.getBoundingClientRect();
      surface.dataset.on = themeAt(box.top + box.height / 2);
    }
    const current = at(innerHeight * 0.5).id;
    if (heard && heard !== current) scrollSound("whoosh", { volume: 0.7 });
    heard = current;
    for (const link of links) {
      if (link.hash === `#${current}`) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  };
  addEventListener("scroll", adapt, { passive: true });

  let layoutWidth = innerWidth;
  let place = { chapter: chapters[0], progress: 0 };
  const remember = () => {
    if (innerWidth !== layoutWidth) return;
    const chapter = [...chapters].reverse().find((c) => c.getBoundingClientRect().top <= 1) ?? chapters[0];
    place = { chapter, progress: -chapter.getBoundingClientRect().top / (chapter.offsetHeight - innerHeight) };
  };
  addEventListener("scroll", remember, { passive: true });
  ScrollTrigger.addEventListener("refresh", () => {
    if (innerWidth === layoutWidth) return;
    hush(600);
    layoutWidth = innerWidth;
    const { chapter, progress } = place;
    const target = chapter.getBoundingClientRect().top + scrollY + progress * (chapter.offsetHeight - innerHeight);
    lenis?.resize();
    if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
    else scrollTo(0, target);
  });
  ScrollTrigger.addEventListener("refresh", adapt);
  adapt();

  if (!reduced) {
    gsap.fromTo(
      ".rail",
      { scale: () => (innerHeight > 980 ? 1.3 : 1) },
      { scale: 1, ease: "none", scrollTrigger: { trigger: "#inicio", start: "top top", end: "+=60%", scrub: true, invalidateOnRefresh: true } },
    );
    $$(".chapter:not(.hero) .title").forEach((title) => {
      gsap.fromTo(
        title,
        { fontVariationSettings: '"wdth" 75' },
        {
          fontVariationSettings: '"wdth" 112',
          ease: "power1.out",
          scrollTrigger: { trigger: title.closest(".chapter"), start: "top top", end: "+=110%", scrub: true },
        },
      );
    });
  }

  return () => void (location.hash && goTo(location.hash, true));
}
