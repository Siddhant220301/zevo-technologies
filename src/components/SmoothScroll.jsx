"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { getMotionMode } from "@/lib/motion";

// Smooth wheel scrolling for mouse / trackpad users. Touch devices keep their
// native momentum scrolling, which already feels right and costs nothing.
export default function SmoothScroll() {
  useEffect(() => {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch || getMotionMode() === "calm") return undefined;

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      syncTouch: false,
      // Where a section lands is set once, in CSS (scroll-margin-top)
      anchors: true,
    });

    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    // Sections that move the page themselves (the project list in "Our work")
    // go through Lenis, so their scroll glides like the wheel does
    window.__zevoLenis = lenis;
    // Where the page is gliding to at this moment: on a long jump the phone goes
    // straight there (components/phone/motion/usePhoneMotion.js)
    lenis.heading = () => (lenis.animate?.isRunning ? lenis.animate.to : window.scrollY);

    // The page must not scroll behind an open menu
    const root = document.documentElement;
    const observer = new MutationObserver(() => {
      if (root.classList.contains("menu-open")) lenis.stop();
      else lenis.start();
    });
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });

    return () => {
      observer.disconnect();
      gsap.ticker.remove(tick);
      if (window.__zevoLenis === lenis) delete window.__zevoLenis;
      lenis.destroy();
    };
  }, []);

  return null;
}
