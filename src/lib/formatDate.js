// Dates and times shown in the admin panel. Always India time (IST, UTC+5:30,
// no daylight saving) and assembled by hand, so the server and every browser
// print exactly the same text (toLocaleString differs between them and makes
// React re-render the page).

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const IST_OFFSET_MS = 330 * 60 * 1000;

function istParts(value) {
  if (value === null || value === undefined || value === "") return null;
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return null;
  const d = new Date(time + IST_OFFSET_MS);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth(),
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

function clock(p) {
  const hour12 = p.hour % 12 || 12;
  return `${hour12}:${String(p.minute).padStart(2, "0")} ${p.hour < 12 ? "AM" : "PM"}`;
}

// "6 Dec 2026, 1:22 PM"
export function formatDateTime(value) {
  const p = istParts(value);
  return p ? `${p.day} ${MONTHS[p.month]} ${p.year}, ${clock(p)}` : "—";
}

// "6 Dec 2026"
export function formatDate(value) {
  const p = istParts(value);
  return p ? `${p.day} ${MONTHS[p.month]} ${p.year}` : "—";
}

// "1:22 PM"
export function formatTime(value) {
  const p = istParts(value);
  return p ? clock(p) : "—";
}
