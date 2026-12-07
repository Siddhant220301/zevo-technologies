"use client";

import { useEffect } from "react";

// Every admin form field is a .adm-field with a label and an input. This links
// each label to its input (for/id) wherever the markup does not already do it,
// so clicking a label puts the cursor in its field and screen readers read the
// label out. It runs again when screens or dialogs add new fields.
//
// Only elements React has already taken over (hydrated) are touched: changing
// server-rendered HTML before that makes React report a mismatch.
const CONTROL = "input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea";

let counter = 0;

const isHydrated = (el) => Object.keys(el).some((key) => key.startsWith("__reactFiber$"));

function controlFor(label) {
  const field = label.closest(".adm-field");
  return field ? field.querySelector(CONTROL) : null;
}

function linkLabels(root) {
  root.querySelectorAll(".adm-field label.adm-label").forEach((label) => {
    if (label.closest("[hidden]") || label.querySelector("input, select, textarea")) return;
    // Already linked to a field that is still there
    if (label.htmlFor && document.getElementById(label.htmlFor)) return;
    const control = controlFor(label);
    if (!control || !isHydrated(label) || !isHydrated(control)) return;
    if (!control.id) {
      counter += 1;
      control.id = `adm-field-${counter}`;
    }
    label.htmlFor = control.id;
  });
}

export default function FieldLabelLinker() {
  useEffect(() => {
    // The whole page, not just the admin wrapper: streamed screens and dialogs
    // can arrive outside it before they are moved into place
    const root = document.body;
    const timers = new Set();
    // Run now and again shortly after, once React has taken over new parts
    const run = () => {
      linkLabels(root);
      if (timers.size > 0) return;
      [120, 600, 1500].forEach((delay) => {
        const t = window.setTimeout(() => {
          timers.delete(t);
          linkLabels(root);
        }, delay);
        timers.add(t);
      });
    };
    run();
    // Setting id/for is an attribute change, which the observer does not watch,
    // so this cannot loop
    const observer = new MutationObserver(run);
    observer.observe(root, { childList: true, subtree: true });

    // A label that is still unlinked focuses its field when clicked
    const onClick = (event) => {
      const label = event.target instanceof Element ? event.target.closest(".adm-field label.adm-label") : null;
      if (!label || label.htmlFor) return;
      const control = controlFor(label);
      if (control && typeof control.focus === "function") control.focus();
    };
    document.addEventListener("click", onClick);

    return () => {
      observer.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
      document.removeEventListener("click", onClick);
    };
  }, []);

  return null;
}
