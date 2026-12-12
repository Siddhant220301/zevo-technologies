"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Smartphone } from "lucide-react";
import MobileMenu from "@/components/MobileMenu";
import SectionLink from "@/components/SectionLink";
import ZevoLogo from "@/components/ZevoLogo";
import { DEFAULT_SITE_SETTINGS } from "@/lib/cms/defaults";

function resolveNavHref(link, home) {
  const raw = (link.href || "").trim();
  if (!raw) return home ? `#${link.id || "hero"}` : `/#${link.id || "hero"}`;
  if (raw.startsWith("#")) return home ? raw : `/${raw}`;
  return raw;
}

export default function TopRail({ onRollDice, home = true, siteSettings = DEFAULT_SITE_SETTINGS }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const railRef = useRef(null);

  const navLinks = (siteSettings?.nav_links || DEFAULT_SITE_SETTINGS.nav_links).filter(
    (link) => link.visible !== false
  );
  const headerCfg = {
    ...DEFAULT_SITE_SETTINGS.header_config,
    ...(siteSettings?.header_config || {}),
  };
  const announcement = headerCfg.announcement;
  const [ribbonDismissed, setRibbonDismissed] = useState(false);

  useEffect(() => {
    const compact = window.matchMedia("(max-width: 1024px)");
    let lastY = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const rail = railRef.current;
      if (!rail) return;
      const y = window.scrollY;
      const open = document.documentElement.classList.contains("menu-open");
      const hide = compact.matches && !open && y > 160 && y > lastY + 4;
      const show = !compact.matches || open || y < lastY - 4 || y <= 160;
      if (hide) rail.classList.add("is-hidden");
      else if (show) rail.classList.remove("is-hidden");
      lastY = y;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const handleRollClick = () => {
    if (onRollDice) onRollDice();
  };

  const ctaHref = headerCfg.ctaHref || "#contact";
  const resolvedCtaHref = ctaHref.startsWith("#") ? (home ? ctaHref : `/${ctaHref}`) : ctaHref;

  return (
    <>
      {announcement?.enabled && !ribbonDismissed && announcement.text && (
        <div className="zevo-announcement-bar" role="region" aria-label="Announcement">
          <div className="zevo-announcement-inner">
            {announcement.badge && <span className="zevo-announcement-badge">{announcement.badge}</span>}
            <span>{announcement.text}</span>
            {announcement.linkLabel && announcement.linkHref && (
              <a href={announcement.linkHref} className="zevo-announcement-link">
                {announcement.linkLabel}
              </a>
            )}
          </div>
          <button
            type="button"
            className="zevo-announcement-close"
            aria-label="Dismiss announcement"
            onClick={() => setRibbonDismissed(true)}
          >
            ×
          </button>
        </div>
      )}
      <header className="top-rail" ref={railRef}>
        <SectionLink home={home} className="brand-cluster" data-cursor="HOME">
          <ZevoLogo
            variant="compact"
            className="brand-logo"
            title={headerCfg.logoTitle || siteSettings?.brand_name}
            logoMode={headerCfg.logoMode}
            logoImageUrl={headerCfg.logoImageUrl}
            logoImageAlt={headerCfg.logoImageAlt}
          />
        </SectionLink>

        <ul className="nav-menu">
          {navLinks.map((link) => {
            const href = resolveNavHref(link, home);
            const hasChildren = Array.isArray(link.children) && link.children.length > 0;
            return (
              <li key={link.id} className={hasChildren ? "has-dropdown" : undefined}>
                <a href={href} data-cursor={link.cursor || link.label.toUpperCase()}>
                  {link.label}
                </a>
                {hasChildren && (
                  <ul className="nav-dropdown" aria-label={`${link.label} submenu`}>
                    {link.children.map((child) => (
                      <li key={`${link.id}-${child.href}`}>
                        <a href={child.href}>{child.label}</a>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>

        <div className="nav-cta-zone">
          {headerCfg.showRollDie !== false && (
            <button
              type="button"
              className="roll-dice-header-btn"
              id="rollDiceBtn"
              data-cursor="SWITCH"
              onClick={handleRollClick}
            >
              <Smartphone size={14} aria-hidden="true" />{" "}
              <span>
                {headerCfg.rollDieLabel && headerCfg.rollDieLabel !== "ROLL DIE"
                  ? headerCfg.rollDieLabel
                  : "SWITCH APP"}
              </span>
            </button>
          )}

          <a href={resolvedCtaHref} className="btn-header-cta" data-cursor="CONTACT">
            {headerCfg.ctaLabel || "CONTACT //"}
          </a>

          <button
            type="button"
            className="menu-toggle-btn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobileMenu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span />
            <span />
          </button>
        </div>
      </header>
      <MobileMenu
        open={menuOpen}
        onClose={closeMenu}
        onRollDice={handleRollClick}
        home={home}
        siteSettings={siteSettings}
      />
    </>
  );
}
