// What we build, by the kind of business it is for. Each line names real work
// (lib/work.js) or a service, in the words people search with.
const ITEMS = [
  "COLLEGE & UNIVERSITY ERP",
  "CATERING MANAGEMENT SOFTWARE",
  "RESTAURANT QR ORDERING & BILLING",
  "HOSPITAL & CLINIC WEBSITES",
  "INVENTORY & GST BILLING",
  "WHATSAPP AUTOMATION",
  "PRODUCT FILMS",
];

// Seamless ticker: the full list is rendered twice, so the -50% shift in the
// marquee-drift keyframes lands exactly on the seam and the loop never jumps.
export default function EnterpriseMarquee() {
  return (
    <div className="enterprise-marquee-wrap">
      <div className="marquee-track">
        {[0, 1].map((copy) =>
          ITEMS.map((item) => (
            <span key={`${copy}-${item}`} className="marquee-item" aria-hidden={copy === 1}>
              <span>{item}</span>
              <span className="bullet">{"///"}</span>
            </span>
          ))
        )}
      </div>
    </div>
  );
}
