import Image from "next/image";
import { TEAM_PHOTO } from "@/lib/photos";

// Who the studio is: how it works with you, who it builds for, and the kinds
// of business it already knows (each one backed by a project in lib/work.js).
export default function AboutSection() {
  return (
    <section className="section-wrap content-grid" id="about">
      <div className="section-header-left">
        <span className="section-tag">{"// 01 — WHO WE ARE"}</span>
        <h2 className="section-title">
          You talk to the people who <em>build</em> it.
        </h2>
        <p className="section-subtext">
          Zevo Technologies is a small software studio. The same engineers and designers plan, design
          and build every project, so nothing gets lost between a salesperson and a developer.
        </p>
      </div>

      <div className="about-cards-deck interactive-zone">
        {TEAM_PHOTO.src && (
          <figure className="about-photo">
            <div className="photo-frame">
              <Image src={TEAM_PHOTO.src} alt={TEAM_PHOTO.alt} fill sizes="(max-width: 1024px) 100vw, 60vw" />
            </div>
            {TEAM_PHOTO.caption && <figcaption>{TEAM_PHOTO.caption}</figcaption>}
          </figure>
        )}

        <div className="about-card tilt-card">
          <span className="about-badge">01 // NO MIDDLEMEN</span>
          <h3>Straight to the builders</h3>
          <p>
            No account managers and no sales layers. You explain the problem once, to the people who
            write the code, and they keep you posted as your software takes shape.
          </p>
        </div>

        <div className="about-card tilt-card">
          <span className="about-badge">02 // MADE FOR INDIA</span>
          <h3>Built for how work happens here</h3>
          <p>
            GST invoices, WhatsApp updates, screens in English and Hindi, and teams working from
            their phones: we design around the way Indian businesses actually run.
          </p>
        </div>

        <div className="about-card tilt-card">
          <span className="about-badge">03 // FAST ON ANY PHONE</span>
          <h3>Quick on every device</h3>
          <p>
            What we build loads fast on basic phones and patchy networks, and it can install like an
            app, the way IPS ERP does for its students and staff.
          </p>
        </div>
      </div>

      {/* The kinds of business we have built for, each one a real project */}
      <div className="about-creds-strip interactive-zone tilt-card">
        <div>
          <strong>Education</strong>
          <span>College &amp; university ERP</span>
        </div>
        <div>
          <strong>Catering</strong>
          <span>Events, menus &amp; stock</span>
        </div>
        <div>
          <strong>Restaurants</strong>
          <span>QR ordering &amp; GST billing</span>
        </div>
        <div>
          <strong>Healthcare</strong>
          <span>Hospital &amp; clinic websites</span>
        </div>
      </div>
    </section>
  );
}
