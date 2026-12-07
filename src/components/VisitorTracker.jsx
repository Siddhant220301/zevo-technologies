"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  detectDeviceCategory,
  getClientJourney,
  recordCubeFaceInterest,
  recordVisitedPath,
} from "@/lib/cms/visitorJourney";

function sendTrackPayload(payload) {
  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/track", blob);
      return;
    }
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Telemetry is always non-blocking
  }
}

export default function VisitorTracker({ activeSector = "" }) {
  const pathname = usePathname() || "/";
  const lastTrackedPathRef = useRef("");
  const lastTrackedFaceRef = useRef("");
  const isPreview = pathname.startsWith("/preview") || pathname.startsWith("/admin");

  useEffect(() => {
    if (isPreview || pathname === lastTrackedPathRef.current) return;
    lastTrackedPathRef.current = pathname;
    const journey = recordVisitedPath(pathname);
    sendTrackPayload({
      session_id: journey.sessionId,
      event_type: "page_view",
      path: pathname,
      referrer: journey.referrer || "",
      utm_source: journey.utmSource || "",
      device: detectDeviceCategory(),
      meta: {},
    });
  }, [pathname, isPreview]);

  useEffect(() => {
    if (isPreview || !activeSector || activeSector === lastTrackedFaceRef.current) return;
    if (!lastTrackedFaceRef.current) {
      // Skip initial resting label on first mount so only intentional face changes log
      lastTrackedFaceRef.current = activeSector;
      return;
    }
    lastTrackedFaceRef.current = activeSector;
    // The die also turns by itself as projects and services pass by, so each
    // face is counted once per visit: the statistic shows which services drew
    // interest, not how often the die turned
    const seenFaces = getClientJourney().facesClicked || [];
    if (seenFaces.includes(activeSector)) return;
    recordCubeFaceInterest(activeSector);
    const journey = recordVisitedPath(pathname);
    sendTrackPayload({
      session_id: journey.sessionId,
      event_type: "cube_spin",
      path: pathname,
      referrer: journey.referrer || "",
      utm_source: journey.utmSource || "",
      device: detectDeviceCategory(),
      meta: { label: activeSector },
    });
  }, [activeSector, pathname, isPreview]);

  return null;
}
