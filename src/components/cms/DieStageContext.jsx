"use client";

import { createContext, useContext } from "react";

const DieStageContext = createContext({
  rollToFace: () => {},
  rollRandom: () => {},
});

export function DieStageProvider({ value, children }) {
  return <DieStageContext.Provider value={value}>{children}</DieStageContext.Provider>;
}

export function useDieStage() {
  return useContext(DieStageContext);
}
