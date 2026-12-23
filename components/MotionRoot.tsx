"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const SELECTOR = ".card, .page-intro, .path, .grid-cards > *, .additions > *, .chapter, .quote, .reveal, .marquee, .footer-cols > *";

/**
 * Site-wide scroll motion: elements matching SELECTOR rise in as they enter the
 * viewport (staggered within a grid), and [data-parallax] elements drift with scroll.
 * Classes are added here, so content is fully visible without JavaScript.
 */
export function MotionRoot() {
  const path = usePathname();

  useEffect(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("rv-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    const seen = new WeakSet<Element>();
    const scan = () => {
      document.querySelectorAll(SELECTOR).forEach((el) => {
        if (seen.has(el) || el.closest(".site-header")) return;
        seen.add(el);
        const siblings = el.parentElement ? Array.from(el.parentElement.children) : [];
        const index = Math.max(0, siblings.indexOf(el));
        (el as HTMLElement).style.setProperty("--rv-delay", `${Math.min(index % 4, 3) * 110}ms`);
        el.classList.add(el.classList.contains("reveal-mask") ? "rv-mask" : "rv");
        io.observe(el);
      });
    };
    scan();
    const mo = new MutationObserver(() => scan());
    mo.observe(document.body, { childList: true, subtree: true });

    // Parallax: translate by a fraction of the element's distance from the viewport centre.
    let frame = 0;
    const parallax = () => {
      frame = 0;
      const mid = window.innerHeight / 2;
      document.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => {
        const speed = Number(el.dataset.parallax) || 0.1;
        const box = el.parentElement?.getBoundingClientRect() ?? el.getBoundingClientRect();
        const offset = (box.top + box.height / 2 - mid) * speed;
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(parallax);
    };
    parallax();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [path]);

  return null;
}
