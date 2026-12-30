"use client";

import { useEffect, useState } from "react";
import { getMotionMode } from "@/lib/motion";

/**
 * Decides when the 3D phone starts. The headline enters first; the phone's
 * code is fetched meanwhile and the stage mounts in the next quiet moment, so
 * the first paint never waits for it.
 */
export function useStageStart() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    import("@/components/MobileDeviceStage").catch(() => {});

    let idleId = 0;
    const start = () => setReady(true);
    const startAt = getMotionMode() === "calm" ? 180 : 520;
    const timer = window.setTimeout(() => {
      if ("requestIdleCallback" in window) idleId = window.requestIdleCallback(start, { timeout: 200 });
      else start();
    }, Math.max(0, startAt - performance.now()));

    return () => {
      window.clearTimeout(timer);
      if (idleId) window.cancelIdleCallback(idleId);
    };
  }, []);

  return ready;
}
