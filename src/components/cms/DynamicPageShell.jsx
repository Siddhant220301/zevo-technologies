"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import CustomCursor from "@/components/CustomCursor";
import Footer from "@/components/Footer";
import MobileActionBar from "@/components/MobileActionBar";
import MotionDirector from "@/components/MotionDirector";
import ScrollThemeDirector from "@/components/ScrollThemeDirector";
import SectorReadout from "@/components/SectorReadout";
import SmoothScroll from "@/components/SmoothScroll";
import TiltCardInitializer from "@/components/TiltCardInitializer";
import TopRail from "@/components/TopRail";
import VisitorTracker from "@/components/VisitorTracker";
import LeadCaptureDrawer from "@/components/LeadCaptureDrawer";
import { DieStageProvider } from "@/components/cms/DieStageContext";
import { useStageStart } from "@/lib/useStageStart";

const WebGLStage = dynamic(() => import("@/components/WebGLStage"), { ssr: false });

export default function DynamicPageShell({
  children,
  siteSettings,
  themeConfig,
  sectionThemes = [],
  layout = "home",
  face = 0,
  showReadout = false,
  actionHref = "#contact",
  untilId = "contact",
}) {
  const stageRef = useRef(null);
  const stageReady = useStageStart();
  const defaultSector = themeConfig?.die_face_colors?.[face]?.readoutLabel || "01 // CUSTOM ERP";
  const [activeSector, setActiveSector] = useState(defaultSector);

  const handleReadoutChange = useCallback((label) => {
    setActiveSector(label);
  }, []);

  const rollRandom = useCallback(() => {
    if (stageRef.current?.rollRandom) stageRef.current.rollRandom();
  }, []);

  const rollToFace = useCallback((faceIdx) => {
    if (stageRef.current?.rollToFace) stageRef.current.rollToFace(faceIdx);
  }, []);

  const stageContextValue = useMemo(() => ({ rollToFace, rollRandom }), [rollToFace, rollRandom]);

  return (
    <DieStageProvider value={stageContextValue}>
      <SmoothScroll />
      <MotionDirector />
      <ScrollThemeDirector themeConfig={themeConfig} sectionThemes={sectionThemes} />
      <CustomCursor />
      {stageReady && (
        <WebGLStage
          stageRef={stageRef}
          layout={layout}
          face={face}
          dieFaceSpecs={themeConfig?.die_face_colors}
          cubeConfig={themeConfig?.cube_config}
          onReadoutChange={showReadout ? handleReadoutChange : undefined}
        />
      )}
      <TopRail
        onRollDice={rollRandom}
        home={layout === "home"}
        siteSettings={siteSettings}
      />
      {showReadout && <SectorReadout activeSector={activeSector} defaultSector={defaultSector} />}
      <main>
        {children}
        <div id="closing-stage" className="stage-slot stage-slot--closing" aria-hidden="true" />
      </main>
      <Footer siteSettings={siteSettings} />
      <VisitorTracker activeSector={activeSector} />
      <LeadCaptureDrawer siteSettings={siteSettings} />
      <MobileActionBar href={actionHref} untilId={untilId} />
      <TiltCardInitializer />
    </DieStageProvider>
  );
}
