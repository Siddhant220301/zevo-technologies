import { startTransition, useEffect, useState } from "react";
import { whenStill } from "@/lib/clock";

// How long a new app is painted unseen
const PAINT_MS = 240;

/**
 * The apps a device has ready, as positions (see appPosition in phoneData.js).
 *
 * Building an app takes several frames: its layout, the first use of a font,
 * its pictures. Done at the moment it opens, that shows as a jerk in the
 * middle of the device's move. So the apps the page will need are built ahead,
 * one at a time, while the page rests, and stay: opening one then only has to
 * paint it. The newest is `fresh` for a moment: painted once, too faint to see,
 * so its letters and pictures are ready as well (phone-apps.css).
 *
 *   now     the app on show
 *   ahead   the ones that will be needed, soonest first
 *   quiet   tells whether nothing is moving
 */
export function useBuiltApps(now, ahead, quiet) {
  const [built, setBuilt] = useState([now]);
  // Opened before it was ready: built on the spot
  if (!built.includes(now)) setBuilt([...built, now]);
  const next = ahead?.find((position) => position !== now && !built.includes(position));

  useEffect(() => {
    if (next === undefined) return undefined;
    return whenStill(
      () => startTransition(() => setBuilt((list) => (list.includes(next) ? list : [...list, next]))),
      quiet
    );
  }, [next, quiet]);

  const newest = built[built.length - 1];
  const [painted, setPainted] = useState(null);
  useEffect(() => {
    const id = window.setTimeout(() => setPainted(newest), PAINT_MS);
    return () => window.clearTimeout(id);
  }, [newest]);

  return { built, fresh: newest === painted ? null : newest };
}
