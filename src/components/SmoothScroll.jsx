"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { everyFrame, guardPace, scrollNow } from "@/lib/clock";
import { ScrollTrigger } from "@/lib/gsap";
import { getMotionMode } from "@/lib/motion";

// Smooth wheel scrolling for mouse / trackpad users. Touch devices keep their
// native momentum scrolling, which already feels right and costs nothing.
export default function SmoothScroll() {
  useEffect(() => {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch || getMotionMode() === "calm") return undefined;

    const lenis = new Lenis({
      // Close behind the wheel: smooth, but never felt as a delay
      lerp: 0.135,
      smoothWheel: true,
      syncTouch: false,
      // Where a section lands is set once, in CSS (scroll-margin-top)
      anchors: true,
    });

    // ScrollTrigger asks here where the page is, instead of making the browser
    // measure the page for the answer in every frame
    ScrollTrigger.scrollerProxy(document.documentElement, {
      scrollTop(value) {
        if (arguments.length) window.scrollTo(0, value);
        return scrollNow();
      },
      pinType: "fixed",
    });
    lenis.on("scroll", ScrollTrigger.update);
    // First on the shared clock (lib/clock.js): the page moves, then everything
    // that follows it
    const stopScroll = everyFrame((time) => lenis.raf(time));
    const stopGuard = guardPace(() => lenis.isScrolling);
    // Sections that move the page themselves (the project list in "Our work")
    // go through Lenis, so their scroll glides like the wheel does
    window.__zevoLenis = lenis;
    // Where the page is gliding to at this moment: on a long jump the phone goes
    // straight there (components/phone/motion/usePhoneMotion.js)
    lenis.heading = () => (lenis.animate?.isRunning ? lenis.animate.to : lenis.animatedScroll);

    // The page must not scroll behind an open menu
    const root = document.documentElement;
    const observer = new MutationObserver(() => {
      if (root.classList.contains("menu-open")) lenis.stop();
      else lenis.start();
    });
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });

    return () => {
      observer.disconnect();
      stopGuard();
      stopScroll();
      ScrollTrigger.scrollerProxy(document.documentElement);
      if (window.__zevoLenis === lenis) delete window.__zevoLenis;
      lenis.destroy();
    };
  }, []);

  return null;
}
