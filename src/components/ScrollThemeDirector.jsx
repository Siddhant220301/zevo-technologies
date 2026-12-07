"use client";

import { useEffect } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { getMotionMode } from "@/lib/motion";
import {
  INTERPOLATED_OVERRIDE_KEYS,
  lerpColorString,
  overrideKeyToCssVars,
} from "@/lib/cms/themeCss";

// Orchestrates Light/Dark chapter switches AND per-section scroll-reactive color
// overrides independently of WebGLStage (so tier-0 devices get full theme behavior too).
export default function ScrollThemeDirector({ themeConfig, sectionThemes = [] }) {
  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const root = document.documentElement;
    const body = document.body;
    const search = new URLSearchParams(window.location.search);
    const forcedPreview = search.get("theme");
    const activeMode =
      forcedPreview === "light" || forcedPreview === "dark"
        ? forcedPreview
        : themeConfig?.active_mode || "auto-chapter";

    const lightBase = themeConfig?.light_tokens || {};
    const darkBase = themeConfig?.dark_tokens || {};
    const calm = getMotionMode() === "calm";

    const appliedOverrideCssVars = new Set();

    const clearInlineOverrides = () => {
      appliedOverrideCssVars.forEach((varName) => root.style.removeProperty(varName));
      appliedOverrideCssVars.clear();
    };

    const setMetaThemeColor = (color) => {
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta && color) themeMeta.setAttribute("content", color);
    };

    const emitThemeChange = (isDark, customParticle, customShadow) => {
      const base = isDark ? darkBase : lightBase;
      const particleColor = customParticle || base.particleColor || (isDark ? "#D4FF00" : "#1E3AFF");
      const shadowTint = customShadow || base.shadowTint || (isDark ? "#4462FF" : "#090A0F");
      window.dispatchEvent(
        new CustomEvent("zevo:themechange", {
          detail: { isDark, particleColor, shadowTint },
        })
      );
    };

    const applyChapterState = (isDark) => {
      if (forcedPreview === "light") {
        root.classList.add("light-forced");
        body.classList.add("light-forced");
        root.classList.remove("dark-chapter");
        body.classList.remove("dark-chapter");
        setMetaThemeColor(lightBase.bgPrimary || "#F4F2ED");
        emitThemeChange(false);
        return;
      }

      root.classList.remove("light-forced");
      body.classList.remove("light-forced");
      root.classList.toggle("dark-chapter", isDark);
      body.classList.toggle("dark-chapter", isDark);
      const activeTokens = isDark ? darkBase : lightBase;
      setMetaThemeColor(activeTokens.bgPrimary || (isDark ? "#06070B" : "#F4F2ED"));
      emitThemeChange(isDark);
    };

    // Initial state based on activeMode
    const initialDark = activeMode === "dark";
    applyChapterState(initialDark);

    if (forcedPreview === "light" || forcedPreview === "dark") {
      return () => {
        clearInlineOverrides();
        root.classList.remove("light-forced");
        body.classList.remove("light-forced");
      };
    }

    const triggers = [];

    // Resolve each rendered section element alongside its scroll_theme metadata
    const entries = sectionThemes
      .map((item) => {
        const el = document.getElementById(item.sectionKey);
        if (!el) return null;
        return {
          el,
          sectionKey: item.sectionKey,
          scrollTheme: item.scrollTheme || { mode: "inherit", lightOverride: null, darkOverride: null },
        };
      })
      .filter(Boolean);

    const resolveEffectiveDark = (entry) => {
      if (activeMode === "dark") return true;
      if (activeMode === "light") return false;
      return entry?.scrollTheme?.mode === "dark-chapter";
    };

    const resolveOverridesFor = (entry, isDark) => {
      if (!entry?.scrollTheme) return null;
      if (entry.scrollTheme.mode !== "custom" && !entry.scrollTheme.lightOverride && !entry.scrollTheme.darkOverride) {
        return null;
      }
      return isDark ? entry.scrollTheme.darkOverride : entry.scrollTheme.lightOverride;
    };

    const applyInterpolatedOverrides = (prevEntry, nextEntry, progress) => {
      const prevDark = resolveEffectiveDark(prevEntry);
      const nextDark = resolveEffectiveDark(nextEntry);
      const targetDark = progress >= 0.5 ? nextDark : prevDark;

      const prevOverride = resolveOverridesFor(prevEntry, prevDark);
      const nextOverride = resolveOverridesFor(nextEntry, nextDark);

      if (!prevOverride && !nextOverride) {
        clearInlineOverrides();
        return;
      }

      const prevTokens = { ...(prevDark ? darkBase : lightBase), ...(prevOverride || {}) };
      const nextTokens = { ...(nextDark ? darkBase : lightBase), ...(nextOverride || {}) };

      const nextVars = {};
      let customBg = null;
      let customParticle = null;

      INTERPOLATED_OVERRIDE_KEYS.forEach((key) => {
        const hasPrev = Boolean(prevOverride && prevOverride[key]);
        const hasNext = Boolean(nextOverride && nextOverride[key]);
        if (!hasPrev && !hasNext) return;
        const val = lerpColorString(prevTokens[key], nextTokens[key], progress);
        if (key === "bgPrimary") customBg = val;
        if (key === "particleColor") customParticle = val;
        Object.assign(nextVars, overrideKeyToCssVars(key, val, targetDark));
      });

      // Remove stale variables that are not in the new set
      appliedOverrideCssVars.forEach((varName) => {
        if (!(varName in nextVars)) {
          root.style.removeProperty(varName);
          appliedOverrideCssVars.delete(varName);
        }
      });

      Object.entries(nextVars).forEach(([varName, val]) => {
        root.style.setProperty(varName, val);
        appliedOverrideCssVars.add(varName);
      });

      if (customBg) setMetaThemeColor(customBg);
      if (customParticle) emitThemeChange(targetDark, customParticle);
    };

    entries.forEach((entry, idx) => {
      const prevEntry = idx > 0 ? entries[idx - 1] : null;
      const isDark = resolveEffectiveDark(entry);
      const prevDark = prevEntry ? resolveEffectiveDark(prevEntry) : initialDark;

      const trigger = ScrollTrigger.create({
        trigger: entry.el,
        start: "top 50%",
        end: "bottom 50%",
        onEnter: () => {
          applyChapterState(isDark);
          if (calm || !resolveOverridesFor(entry, isDark)) {
            applyInterpolatedOverrides(entry, entry, 1);
          }
        },
        onLeaveBack: () => {
          applyChapterState(prevDark);
          if (calm || !resolveOverridesFor(prevEntry, prevDark)) {
            applyInterpolatedOverrides(prevEntry, prevEntry, 1);
          }
        },
        onEnterBack: () => {
          applyChapterState(isDark);
          if (calm || !resolveOverridesFor(entry, isDark)) {
            applyInterpolatedOverrides(entry, entry, 1);
          }
        },
      });
      triggers.push(trigger);

      // Smooth interpolation band when entering a section with custom scroll overrides
      if (!calm && (resolveOverridesFor(entry, isDark) || resolveOverridesFor(prevEntry, prevDark))) {
        const blendTrigger = ScrollTrigger.create({
          trigger: entry.el,
          start: "top 78%",
          end: "top 25%",
          scrub: true,
          onUpdate: (self) => {
            applyInterpolatedOverrides(prevEntry, entry, self.progress);
          },
          onLeave: () => {
            applyInterpolatedOverrides(prevEntry, entry, 1);
          },
          onLeaveBack: () => {
            applyInterpolatedOverrides(prevEntry, entry, 0);
          },
        });
        triggers.push(blendTrigger);
      }
    });

    return () => {
      triggers.forEach((t) => t.kill());
      clearInlineOverrides();
      applyChapterState(false);
    };
  }, [themeConfig, sectionThemes]);

  return <div id="theme-underlay" aria-hidden="true" />;
}
