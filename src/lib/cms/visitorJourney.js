const JOURNEY_KEY = "zevo_visitor_journey_v1";

export const ESTIMATOR_CATEGORIES = [
  { id: "erp", label: "Custom ERP / Ops", baseWeeks: 5, baseBudget: "₹1.8L – ₹4.5L", face: 0 },
  { id: "interactive", label: "Interactive Website + 3D", baseWeeks: 3, baseBudget: "₹65K – ₹1.8L", face: 1 },
  { id: "automation", label: "WhatsApp & AI Automation", baseWeeks: 2, baseBudget: "₹45K – ₹1.2L", face: 2 },
  { id: "motion", label: "3D Product Film", baseWeeks: 2, baseBudget: "₹55K – ₹1.5L", face: 3 },
  { id: "webapp", label: "Web App / SaaS Portal", baseWeeks: 4, baseBudget: "₹1.2L – ₹3.5L", face: 4 },
  { id: "mobile", label: "Mobile App (iOS & Android)", baseWeeks: 5, baseBudget: "₹1.6L – ₹4.2L", face: 5 },
];

export const ESTIMATOR_SCOPES = [
  { id: "mvp", label: "Focused MVP", weekOffset: -1, multiplierNote: "Milestone 1 first" },
  { id: "full", label: "Full Production System", weekOffset: 0, multiplierNote: "End-to-end build" },
  { id: "enterprise", label: "Multi-Branch Enterprise", weekOffset: 3, multiplierNote: "Roles + GST + APIs" },
];

export const ESTIMATOR_TIMELINES = [
  { id: "urgent", label: "Fast Track (ASAP)" },
  { id: "standard", label: "Standard (4–6 Wks)" },
  { id: "flexible", label: "Planned Next Quarter" },
];

export function computeProjectEstimate({ category = "erp", scope = "full", urgency = "standard" } = {}) {
  const cat = ESTIMATOR_CATEGORIES.find((c) => c.id === category) || ESTIMATOR_CATEGORIES[0];
  const sc = ESTIMATOR_SCOPES.find((s) => s.id === scope) || ESTIMATOR_SCOPES[1];
  const tl = ESTIMATOR_TIMELINES.find((t) => t.id === urgency) || ESTIMATOR_TIMELINES[1];
  const weeksMin = Math.max(2, cat.baseWeeks + sc.weekOffset);
  const weeksMax = weeksMin + 2;
  return {
    category: cat.label,
    categoryId: cat.id,
    scope: sc.label,
    timeline: tl.label,
    firstDemo: "2 weeks",
    launchWindow: `${weeksMin}–${weeksMax} weeks`,
    rangeHint: cat.baseBudget,
    deliverables: [
      "100% source code & data ownership",
      "Zero monthly per-user licensing fees",
      sc.multiplierNote,
    ],
  };
}

export function detectDeviceCategory() {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth;
  if (w < 768) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

function defaultJourney() {
  return {
    sessionId: `zv-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`,
    referrer: "",
    utmSource: "",
    utmCampaign: "",
    device: detectDeviceCategory(),
    pagesVisited: [],
    facesClicked: [],
  };
}

export function getClientJourney() {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(JOURNEY_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Private mode
  }
  const fresh = defaultJourney();
  try {
    const params = new URLSearchParams(window.location.search);
    fresh.referrer = document.referrer || "";
    fresh.utmSource = params.get("utm_source") || "";
    fresh.utmCampaign = params.get("utm_campaign") || "";
    window.sessionStorage.setItem(JOURNEY_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore storage block
  }
  return fresh;
}

export function recordVisitedPath(path) {
  if (typeof window === "undefined" || !path) return getClientJourney();
  const journey = getClientJourney();
  const params = new URLSearchParams(window.location.search);
  if (!journey.referrer && document.referrer) journey.referrer = document.referrer;
  if (!journey.utmSource && params.get("utm_source")) journey.utmSource = params.get("utm_source");
  if (!journey.utmCampaign && params.get("utm_campaign")) journey.utmCampaign = params.get("utm_campaign");
  journey.device = detectDeviceCategory();

  const list = Array.isArray(journey.pagesVisited) ? [...journey.pagesVisited] : [];
  if (list[list.length - 1] !== path) {
    list.push(path);
  }
  journey.pagesVisited = list.slice(-12);

  try {
    window.sessionStorage.setItem(JOURNEY_KEY, JSON.stringify(journey));
  } catch {
    // Ignore
  }
  return journey;
}

export function recordCubeFaceInterest(label) {
  if (typeof window === "undefined" || !label) return;
  const journey = getClientJourney();
  const set = Array.isArray(journey.facesClicked) ? [...journey.facesClicked] : [];
  if (!set.includes(label)) {
    set.push(label);
  }
  journey.facesClicked = set.slice(-8);
  try {
    window.sessionStorage.setItem(JOURNEY_KEY, JSON.stringify(journey));
  } catch {
    // Ignore
  }
}
