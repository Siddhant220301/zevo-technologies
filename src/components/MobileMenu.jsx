"use client";

import { useEffect, useRef } from "react";
import { setMotionMode, useMotionChoice } from "@/lib/motion";
import { DEFAULT_SITE_SETTINGS } from "@/lib/cms/defaults";

function resolveNavHref(link, home) {
  const raw = (link.href || "").trim();
  if (!raw) return home ? `#${link.id || "hero"}` : `/#${link.id || "hero"}`;
  if (raw.startsWith("#")) return home ? raw : `/${raw}`;
  return raw;
}

export default function MobileMenu({
  open,
  onClose,
  onRollDice,
  home = true,
  siteSettings = DEFAULT_SITE_SETTINGS,
}) {
  const panelRef = useRef(null);
  const motion = useMotionChoice();

  const navLinks = (siteSettings?.nav_links || DEFAULT_SITE_SETTINGS.nav_links).filter(
    (link) => link.visible !== false
  );
  const headerCfg = {
    ...DEFAULT_SITE_SETTINGS.header_config,
    ...(siteSettings?.header_config || {}),
  };

  useEffect(() => {
    document.documentElement.classList.toggle("menu-open", open);
    if (!open) return undefined;

    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    panelRef.current?.querySelector("a")?.focus({ preventScroll: true });

    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("menu-open");
    };
  }, [open, onClose]);

  const ctaHref = headerCfg.ctaHref || "#contact";
  const resolvedCtaHref = ctaHref.startsWith("#") ? (home ? ctaHref : `/${ctaHref}`) : ctaHref;

  return (
    <div
      id="mobileMenu"
      ref={panelRef}
      className={`mobile-menu ${open ? "is-open" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
      aria-hidden={!open}
    >
      <nav className="mobile-menu-nav" aria-label="Sections">
        {navLinks.map((link, i) => (
          <a key={link.id} href={resolveNavHref(link, home)} style={{ "--i": i }} onClick={onClose}>
            <span className="idx">{String(i + 1).padStart(2, "0")}</span>
            <span>{link.label}</span>
          </a>
        ))}
      </nav>

      <div className="mobile-menu-actions">
        {motion && (
          <button
            type="button"
            className="motion-toggle-btn"
            aria-pressed={motion === "full"}
            title={motion === "full" ? "Switch to lighter motion" : "Switch to full motion"}
            onClick={() => setMotionMode(motion === "full" ? "calm" : "full")}
          >
            {motion === "full" ? "MOTION: FULL" : "MOTION: LITE"}
          </button>
        )}
        {headerCfg.showRollDie !== false && (
          <button
            type="button"
            className="roll-dice-header-btn"
            onClick={() => {
              onRollDice();
              onClose();
            }}
          >
            <span>
              {headerCfg.rollDieLabel && headerCfg.rollDieLabel !== "ROLL DIE"
                ? headerCfg.rollDieLabel
                : "SWITCH APP"}
            </span>
          </button>
        )}
        <a href={resolvedCtaHref} className="btn-action-primary" onClick={onClose}>
          <span>{headerCfg.ctaLabel || "CONTACT //"}</span>
          <span>→</span>
        </a>
      </div>
    </div>
  );
}
