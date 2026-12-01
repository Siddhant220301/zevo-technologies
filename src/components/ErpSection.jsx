// Custom ERP: why an ERP built around your process beats rented software. The
// full list of what a custom ERP includes, and the real ERPs we have built,
// live on the service page this section links to.
export default function ErpSection() {
  return (
    <section className="section-wrap content-grid" id="erp">
      <div className="section-header-left">
        <span className="section-tag">{"// 04 — CUSTOM ERP"}</span>
        <h2 className="section-title">
          An ERP that works the way <em>you</em> do.
        </h2>
        <p className="section-subtext">
          Rented ERP software makes your team change how it works, then charges for every user,
          every month. We build the ERP around your process instead.
        </p>
      </div>

      <div className="erp-cards-deck interactive-zone">
        {/* As the cards come into view the drawbacks are struck through, then
            the custom ERP's points check in (MotionDirector adds .is-told) */}
        <div className="erp-card tilt-card">
          <span className="erp-pill-badge">RENTED ERP SOFTWARE</span>
          <h3>Rigid &amp; costly</h3>
          <ul>
            <li><span className="erp-point">— A fee for every user, every month</span></li>
            <li><span className="erp-point">— Months of setup and customisation</span></li>
            <li><span className="erp-point">— Screens your staff avoid using</span></li>
          </ul>
        </div>

        <div className="erp-card zevo-card tilt-card">
          <span className="erp-pill-badge">ZEVO CUSTOM ERP</span>
          <h3>Made for you</h3>
          <ul>
            <li><span className="erp-point">+ Pay once, add users for free</span></li>
            <li><span className="erp-point">+ Live in weeks, one milestone at a time</span></li>
            <li><span className="erp-point">+ Screens designed with your team</span></li>
          </ul>
        </div>
      </div>

      <a href="/services/custom-erp-software" className="btn-action-secondary erp-more-link interactive-zone" data-cursor="ERP">
        <span>SEE WHAT A CUSTOM ERP INCLUDES</span>
      </a>
    </section>
  );
}
