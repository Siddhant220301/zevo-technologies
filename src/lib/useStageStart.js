"use client";

import { useEffect, useState } from "react";
import { getDeviceProfile } from "@/lib/device";
import { getMotionMode } from "@/lib/motion";

/**
 * Decides when the interactive Smartphone Showcase stage mounts.
 * No WebGL dependency — preloads the CSS/DOM stage while the hero text enters,
 * then activates cleanly once idle so initial hero paint stays ultra-fast.
 */
export function useStageStart() {
  const [stageReady, setStageReady] = useState(false);

  useEffect(() => {
    const { tier } = getDeviceProfile();
    document.documentElement.dataset.tier = String(tier);

    import("@/components/MobileDeviceStage").catch(() => {});

    let idleId = 0;
    const start = () => setStageReady(true);
    const startAtMs = getMotionMode() === "calm" ? 180 : 620;
    const timer = window.setTimeout(() => {
      if ("requestIdleCallback" in window) {
        idleId = window.requestIdleCallback(start, { timeout: 180 });
      } else {
        start();
      }
    }, Math.max(0, startAtMs - performance.now()));

    return () => {
      window.clearTimeout(timer);
      if (idleId) window.cancelIdleCallback(idleId);
    };
  }, []);

  return stageReady;
}
