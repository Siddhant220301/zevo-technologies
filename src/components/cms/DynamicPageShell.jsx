"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import "@/components/phone/phone.css";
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
import { WORK_TO_PHONE_CONTEXT } from "@/components/phone/phoneData";
import { useStageStart } from "@/lib/useStageStart";

const MobileDeviceStage = dynamic(() => import("@/components/MobileDeviceStage"), { ssr: false });

export default function DynamicPageShell({
  children,
  siteSettings,
  themeConfig,
  sectionThemes = [],
  layout = "home",
  face = 0,
  workSlug = null,
  lockInitialContext = false,
  showReadout = false,
  actionHref = "#contact",
  untilId = "contact",
  canSendFromSite = false,
}) {
  const stageRef = useRef(null);
  const stageReady = useStageStart();
  const initialFace =
    workSlug && WORK_TO_PHONE_CONTEXT[workSlug]
      ? WORK_TO_PHONE_CONTEXT[workSlug].face
      : face;
  const defaultSector = themeConfig?.die_face_colors?.[initialFace]?.readoutLabel || "01 // CUSTOM ERP";
  const [activeSector, setActiveSector] = useState(defaultSector);

  const handleReadoutChange = useCallback((label) => {
    setActiveSector(label);
  }, []);

  const rollRandom = useCallback(() => {
    if (stageRef.current?.rollRandom) stageRef.current.rollRandom();
  }, []);

  const rollToFace = useCallback((faceIdx, opts) => {
    if (stageRef.current?.rollToFace) stageRef.current.rollToFace(faceIdx, opts);
  }, []);

  const stageContextValue = useMemo(() => ({ rollToFace, rollRandom }), [rollToFace, rollRandom]);

  return (
    <DieStageProvider value={stageContextValue}>
      <SmoothScroll />
      <MotionDirector />
      <ScrollThemeDirector themeConfig={themeConfig} sectionThemes={sectionThemes} />
      <CustomCursor />
      {stageReady && (
        <MobileDeviceStage
          stageRef={stageRef}
          layout={layout}
          face={initialFace}
          workSlug={workSlug}
          lockInitialContext={lockInitialContext}
          dieFaceSpecs={themeConfig?.die_face_colors}
          onReadoutChange={showReadout ? handleReadoutChange : undefined}
          siteSettings={siteSettings}
          canSendFromSite={canSendFromSite}
          phoneConfig={themeConfig?.cube_config?.phone}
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
        <div id="closing-stage" className="stage-slot stage-slot--closing" />
      </main>
      <Footer siteSettings={siteSettings} />
      <VisitorTracker activeSector={activeSector} />
      <LeadCaptureDrawer siteSettings={siteSettings} />
      <MobileActionBar href={actionHref} untilId={untilId} />
      <TiltCardInitializer />
    </DieStageProvider>
  );
}
