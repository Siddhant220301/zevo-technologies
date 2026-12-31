"use client";

import { useEffect, useState } from "react";
import { whenStill } from "@/lib/clock";
import { getMotionMode } from "@/lib/motion";

// How long the samples stay, and how long to wait for the 3D stage at most
const SHOW_MS = 260;
const PATIENCE_MS = 7000;

const opened = () =>
  Boolean(document.querySelector(".phone-stage-rig[data-arrived]")) || performance.now() > PATIENCE_MS;

/**
 * The first time a page uses an effect (the frosted header, a soft shadow, a
 * faded edge), the graphics chip has to prepare it, and the page stands still
 * for up to a sixth of a second. Without this, that happens on the visitor's
 * first scroll. Here each effect is used once, too faint to see, as soon as the
 * opening movement is over and the page rests.
 */
export default function Rehearsal() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (getMotionMode() === "calm") return undefined;
    return whenStill(() => setOn(true), opened);
  }, []);

  useEffect(() => {
    if (!on) return undefined;
    const id = window.setTimeout(() => setOn(false), SHOW_MS);
    return () => window.clearTimeout(id);
  }, [on]);

  if (!on) return null;
  return (
    <div className="rehearsal" aria-hidden="true">
      <i className="rehearsal-edge" />
      <i className="panel" />
      <i className="rehearsal-glass" />
    </div>
  );
}
