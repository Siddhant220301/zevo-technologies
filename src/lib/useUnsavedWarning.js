import { useEffect } from "react";

// While there are unsaved changes, closing or reloading the tab asks first
// (the browser shows its own "Leave site?" question).
export function useUnsavedWarning(isDirty) {
  useEffect(() => {
    if (!isDirty) return undefined;
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);
}
