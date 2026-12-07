import { SITE } from "@/lib/site";

// Default chips (used as fallback when DB site_settings is not passed)
export const SERVICES = [
  { id: "erp", label: "Custom ERP", face: 0 },
  { id: "interactive", label: "Website", face: 1 },
  { id: "automation", label: "WhatsApp Automation", face: 2 },
  { id: "motion", label: "Product Film", face: 3 },
  { id: "webapp", label: "Web App", face: 4 },
  { id: "mobile", label: "Mobile App", face: 5 },
];

export const LIMITS = { name: 120, contact: 160, brief: 4000 };

const EMAIL_PATTERN = /^[^\s@,;<>()]+@[^\s@,;<>()]+\.[^\s@,;<>()]{2,}$/;
const EMAIL_IN_TEXT = /[^\s@,;<>()]+@[^\s@,;<>()]+\.[^\s@,;<>()]{2,}/;

export function findEmail(text) {
  const match = typeof text === "string" ? text.match(EMAIL_IN_TEXT) : null;
  if (!match) return null;
  const email = match[0].replace(/[.]+$/, "");
  return EMAIL_PATTERN.test(email) ? email : null;
}

export function hasPhone(text) {
  const digits = (typeof text === "string" ? text : "").replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const oneLine = (value, max) =>
  (typeof value === "string" ? value : "")
    .replace(CONTROL_CHARACTERS, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

export function checkEnquiry(input, allowedServices = SERVICES) {
  const source = input && typeof input === "object" ? input : {};
  const list = Array.isArray(allowedServices) && allowedServices.length ? allowedServices : SERVICES;
  const chosen = Array.isArray(source.services) ? source.services : [];
  const values = {
    name: oneLine(source.name, LIMITS.name),
    contact: oneLine(source.contact, LIMITS.contact),
    brief: (typeof source.brief === "string" ? source.brief : "")
      .replace(/\r\n?/g, "\n")
      .replace(CONTROL_CHARACTERS, "")
      .trim()
      .slice(0, LIMITS.brief),
    services: list.filter((service) => chosen.includes(service.id)).map((service) => service.id),
  };

  const errors = {};
  if (values.name.length < 2) errors.name = "Please tell us your name.";
  if (!values.contact) {
    errors.contact = "Please add an email address or a phone number.";
  } else if (!findEmail(values.contact) && !hasPhone(values.contact)) {
    errors.contact = "That does not look like an email address or a phone number.";
  }
  return { values, errors };
}

export function enquiryLines(values, allowedServices = SERVICES) {
  const list = Array.isArray(allowedServices) && allowedServices.length ? allowedServices : SERVICES;
  const wanted = list
    .filter((service) => values.services.includes(service.id))
    .map((service) => service.label);
  const lines = [`Name: ${values.name}`, `Contact: ${values.contact}`];
  if (wanted.length) lines.push(`Looking for: ${wanted.join(", ")}`);
  if (values.brief) lines.push("", values.brief);
  return lines;
}

export function composeEnquiry(values, { brandName = SITE.name, allowedServices = SERVICES } = {}) {
  return [
    `Hi ${brandName}, I would like to discuss a project.`,
    "",
    ...enquiryLines(values, allowedServices),
  ].join("\n");
}

export const enquirySubject = (values) => `Project enquiry: ${values.name}`;

export function whatsappLink(text, whatsappNumber = SITE.whatsapp) {
  return whatsappNumber ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}` : null;
}

export function mailtoLink(subject, body, email = SITE.email) {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
