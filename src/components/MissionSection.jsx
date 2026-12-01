import { PROJECT_STEPS } from "@/lib/services";

// Vision, mission and the four steps every project follows. The steps come
// from lib/services.js, the same list the service pages show.
export default function MissionSection() {
  return (
    <section className="section-wrap content-grid" id="mission">
      <div className="section-header-right">
        <span className="section-tag">{"// 02 — HOW WE WORK"}</span>
        <h2 className="section-title">
          From first call to <em>launch</em>, step by step.
        </h2>
        <p className="section-subtext">
          No long contracts and no vague timelines. You see progress every two weeks and pay one
          milestone at a time.
        </p>
      </div>

      <div className="mission-grid interactive-zone">
        <div className="mission-card tilt-card">
          <div>
            <span className="mission-num">OUR VISION</span>
            <h3>Software that fits every business</h3>
            <p>
              Every growing business, from a college to a caterer to a clinic, should run on software
              shaped around its work, not the other way round.
            </p>
          </div>
        </div>

        <div className="mission-card tilt-card">
          <div>
            <span className="mission-num">OUR MISSION</span>
            <h3>Turn daily hassle into simple tools</h3>
            <p>
              We replace registers, spreadsheets and rented tools with fast, simple systems that
              people enjoy using, and we launch them one milestone at a time.
            </p>
          </div>
        </div>

        <div className="mission-divider">{"// HOW A PROJECT RUNS"}</div>

        {/* Each step lights up as it is scrolled to (MotionDirector) */}
        {PROJECT_STEPS.map((step) => (
          <div key={step.code} className="mission-card mission-step tilt-card">
            <div>
              <span className="mission-num">{step.code}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
