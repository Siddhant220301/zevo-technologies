import {
  ChartNoAxesColumn,
  Clapperboard,
  Globe,
  MapPin,
  MessageCircle,
  Send,
  UtensilsCrossed,
} from "lucide-react";

// One icon per app, in the order of PHONE_APPS (the last is the enquiry form).
// The same icons stand under the phone and beside each service on the page,
// so it is clear which app a service opens. Colours: .app-icon in phone.css.
const GLYPHS = [ChartNoAxesColumn, Globe, MessageCircle, Clapperboard, UtensilsCrossed, MapPin, Send];

export default function AppIcon({ index = 0, size = 16, className = "" }) {
  const Glyph = GLYPHS[index] || GLYPHS[0];
  return (
    <span className={`app-icon ${className}`.trim()} data-app={index} aria-hidden="true">
      <Glyph size={size} strokeWidth={2.1} />
    </span>
  );
}
