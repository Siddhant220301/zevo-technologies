// A damped spring solved exactly for each step, so it behaves the same at 30,
// 60 or 144 frames a second and can never blow up on a slow frame.
//   frequency  how quickly it answers (radians a second)
//   damping    1 = settles without overshoot, below 1 = a little life at the end
export class Spring {
  constructor(value = 0, frequency = 8, damping = 1) {
    this.value = value;
    this.velocity = 0;
    this.frequency = frequency;
    this.damping = damping;
  }

  step(dt, target) {
    if (dt <= 0) return this.value;
    const w = this.frequency;
    const z = this.damping;
    const x = this.value - target;
    const v = this.velocity;
    if (z >= 1) {
      const e = Math.exp(-w * dt);
      const k = v + w * x;
      this.value = target + (x + k * dt) * e;
      this.velocity = (v - w * k * dt) * e;
    } else {
      const wd = w * Math.sqrt(1 - z * z);
      const e = Math.exp(-z * w * dt);
      const c = Math.cos(wd * dt);
      const s = Math.sin(wd * dt);
      this.value = target + e * (x * c + ((v + z * w * x) / wd) * s);
      this.velocity = e * (v * c - ((z * w * v + w * w * x) / wd) * s);
    }
    return this.value;
  }

  // A push: changes the speed, never the position, so nothing jumps
  kick(velocity) {
    this.velocity += velocity;
  }

  set(value) {
    this.value = value;
    this.velocity = 0;
  }
}

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const mix = (a, b, t) => a + (b - a) * t;

// 0 to 1 with no jerk at either end
export const ease = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
