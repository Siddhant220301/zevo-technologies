// Small labels are stored the way they were first written: "// 01 — WHO WE ARE",
// "[02 // WEBSITES]", "START A PROJECT". The site shows them in plain sentence
// case without the code marks. Only text written fully in capitals is
// re-cased, so anything typed in normal case in the admin shows exactly as typed.

// Words with their own spelling
const SPELLING = new Map(
  [
    "ERP",
    "GST",
    "FAQ",
    "UPI",
    "QR",
    "POS",
    "PWA",
    "AI",
    "API",
    "CRM",
    "HR",
    "UI",
    "UX",
    "SEO",
    "IST",
    "IPS",
    "3D",
    "2D",
    "P&L",
    "SaaS",
    "WhatsApp",
    "iPhone",
    "iOS",
    "Android",
    "India",
    "Indian",
    "English",
    "Hindi",
    "Jaipur",
    "Gurgaon",
    "Bengaluru",
    "Mumbai",
    "Delhi",
    "Rajasthan",
    "Haryana",
    "Zevo",
    "Doorbeen",
    "Agarwal",
  ].map((word) => [word.toLowerCase(), word])
);

// Names of more than one word
const NAMES = ["Zevo Technologies", "Agarwal Hospital", "IPS Business School"];

const isShouting = (text) => /[A-Z]/.test(text) && !/[a-z]/.test(text);

function sentenceCase(text) {
  const lowered = text
    .toLowerCase()
    .replace(/[a-z0-9]+(?:&[a-z0-9]+)?/g, (word) => SPELLING.get(word) || word);
  // The first letter is a capital, unless the word has its own spelling
  return lowered.replace(/^([^a-z0-9]*)([a-z][a-zA-Z]*)/, (all, before, word) =>
    /[A-Z]/.test(before) || SPELLING.has(word.toLowerCase()) ? all : before + word[0].toUpperCase() + word.slice(1)
  );
}

export function tidyLabel(value) {
  if (typeof value !== "string") return value;
  let text = value.trim();
  if (!text) return text;
  const bracketed = /^\[(.*)\]$/.exec(text);
  if (bracketed) text = bracketed[1].trim();
  text = text
    // "// 01 — ", "01 // ", "// "
    .replace(/^\/{2,}\s*/, "")
    .replace(/^\d{1,2}\s*\/{2,}\s*|^\d{2}\s+[—–:·-]\s+/, "")
    // "SERVICE 01 — ", "WORK — ": the page already says so
    .replace(/^(?:SERVICE|WORK)\s*\d{0,2}\s*(?:\/{2,}|[—–:-])\s*/, "")
    // " //", " →", ":" at the end
    .replace(/\s*(?:\/{2,}|[→↗:])\s*$/, "")
    .replace(/\s*\/{2,}\s*/g, ", ")
    .replace(/\s+·\s+/g, ", ");
  if (!isShouting(text)) return text;
  return NAMES.reduce((out, name) => out.replace(new RegExp(name, "i"), name), sentenceCase(text));
}

// The number of a step written "01 // TALK", for lists that really are in order
export function stepNumber(value, fallback) {
  const match = /^\W*(\d{1,2})\b/.exec(String(value || ""));
  return match ? Number(match[1]) : fallback;
}
