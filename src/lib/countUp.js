import { gsap } from "@/lib/gsap";

// Changes the text in place: a new piece of text in every frame would make the
// browser check the styles around it again each time
const write = (el, text) => {
  const { firstChild } = el;
  if (firstChild && firstChild === el.lastChild && firstChild.nodeType === Node.TEXT_NODE) firstChild.nodeValue = text;
  else el.textContent = text;
};

/**
 * A figure built around one whole number counts up to it ("75%", "72",
 * "~10 min"); words ("P&L", "Photos") are left as written.
 */
export function countUp(el, delay = 0) {
  const text = el.textContent;
  const match = /^(\D*)(\d{1,4})(\D*)$/.exec(text);
  if (!match || Number(match[2]) < 2) return;
  const [, before, digits, after] = match;
  const state = { n: 0 };
  let shown = text;
  const show = (next) => {
    if (next === shown) return;
    shown = next;
    write(el, next);
  };
  const finish = () => show(text);
  gsap.to(state, {
    n: Number(digits),
    duration: 0.9,
    delay,
    ease: "power2.out",
    onUpdate: () => show(`${before}${Math.round(state.n)}${after}`),
    onComplete: finish,
    onInterrupt: finish,
  });
}
