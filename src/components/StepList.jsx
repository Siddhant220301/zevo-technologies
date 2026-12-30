import { stepNumber, tidyLabel } from "@/lib/labels";

// Steps that follow one another. Each lights up as it is read (the class
// is-lit comes from MotionDirector) and the line between them fills.
export default function StepList({ steps = [] }) {
  return (
    <ol className="step-list interactive-zone">
      {steps.map((step, i) => (
        <li key={`${step.code}-${i}`} className="mission-step">
          <span className="step-node" aria-hidden="true">
            {stepNumber(step.code, i + 1)}
          </span>
          <div className="step-text">
            <span className="step-name">{tidyLabel(step.code)}</span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
