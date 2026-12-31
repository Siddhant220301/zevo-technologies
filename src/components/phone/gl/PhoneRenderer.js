import { BODY, buildPhoneMesh } from "./phoneGeometry.js";
import { BODY_FRAGMENT, BODY_VERTEX, SHADOW_FRAGMENT, SHADOW_LAY, SHADOW_VERTEX } from "./phoneShaders.js";

// Tablet and laptop: deviceKits.js, fetched only when one is switched on
const PHONE_KIT = {
  build: buildPhoneMesh,
  fragment: BODY_FRAGMENT,
  size: { W: BODY.W, H: BODY.H, T: BODY.T },
};

// Distance of the eye from the page in CSS px. PhoneChassis sets the same
// number as CSS `perspective`, which keeps the live screen inside the body.
export const EYE = 1900;

// The shadow is worked out on a small picture of its own
const SOFT_W = 144;
const SOFT_H = 176;

const DEG = Math.PI / 180;
const mix = (a, b, t) => a + (b - a) * t;
const mixColour = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const glow = (colour, power) => colour.map((v) => v * power);

// The room in the light chapters (pale walls, bright boxes) and in the dark
// one (lights down, a cool edge light)
const DAY = {
  // Key, right edge, left edge, overhead (the order of LIGHTS in the shader)
  lights: [
    glow([1.0, 0.985, 0.955], 4.2),
    glow([0.95, 0.965, 1.0], 4.4),
    glow([1.0, 0.99, 0.97], 4.6),
    glow([1.0, 1.0, 1.0], 2.8),
  ],
  window: glow([1.0, 1.0, 1.0], 1.9),
  sky: glow([0.86, 0.85, 1.0], 0.62),
  floor: glow([0.5, 0.48, 0.72], 0.3),
};
const NIGHT = {
  lights: [
    glow([0.86, 0.9, 1.0], 2.0),
    glow([0.3, 0.42, 1.0], 6.4),
    glow([0.95, 0.97, 1.0], 4.2),
    glow([0.72, 0.8, 1.0], 1.7),
  ],
  window: glow([0.6, 0.7, 1.0], 0.9),
  sky: [0.05, 0.056, 0.1],
  floor: [0.008, 0.009, 0.018],
};
const SHADE = { day: [0.105, 0.085, 0.3], night: [0.0, 0.0, 0.012] };

// rotateY(yaw) rotateX(pitch) rotateZ(roll), the order the CSS transform uses.
// Returned column by column: where the phone's own x, y and z axes point.
export function poseMatrix(yaw, pitch, roll) {
  const cy = Math.cos(yaw * DEG);
  const sy = Math.sin(yaw * DEG);
  const cx = Math.cos(pitch * DEG);
  const sx = Math.sin(pitch * DEG);
  const cz = Math.cos(roll * DEG);
  const sz = Math.sin(roll * DEG);
  return [
    cy * cz + sy * sx * sz,
    cx * sz,
    -sy * cz + cy * sx * sz,
    -cy * sz + sy * sx * cz,
    cx * cz,
    sy * sz + cy * sx * cz,
    sy * cx,
    -sx,
    cy * cx,
  ];
}

// Column by column, like poseMatrix
const mul = (a, b) =>
  [0, 3, 6].flatMap((c) => [0, 1, 2].map((r) => a[r] * b[c] + a[r + 3] * b[c + 1] + a[r + 6] * b[c + 2]));
const turnZ = (deg) => {
  const c = Math.cos(deg * DEG);
  const s = Math.sin(deg * DEG);
  return [c, s, 0, -s, c, 0, 0, 0, 1];
};
const turnX = (deg) => {
  const c = Math.cos(deg * DEG);
  const s = Math.sin(deg * DEG);
  return [1, 0, 0, 0, c, s, 0, -s, c];
};
const place = (m, p, at) => [0, 1, 2].map((r) => m[r] * p[0] + m[r + 3] * p[1] + m[r + 6] * p[2] + at[r]);

function drawLogoMask(letters) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 1024, 256);
  // 400 x 100 drawing, with a small margin so its edges never touch the rim
  ctx.setTransform(2.5, 0, 0, 2.5, 12, 3);
  letters.forEach((letter, i) => {
    ctx.save();
    ctx.translate(i * 100, 0);
    // Red: polished letters. Green: the blue cuts.
    ctx.fillStyle = "#f00";
    ctx.fill(new Path2D(letter.main), letter.evenOdd ? "evenodd" : "nonzero");
    if (letter.accent) {
      ctx.fillStyle = "#0f0";
      ctx.fill(new Path2D(letter.accent));
    }
    ctx.restore();
  });
  return canvas;
}

/**
 * Draws the body of the device on show, its reflections and its shadow on a
 * transparent canvas that lies over the live HTML screen. Plain WebGL 2, no
 * library.
 *
 *   first    the device to be ready with ("phone", "tablet" or "laptop")
 *   prepare  gets another one ready in the background; has(id) tells when
 */
export default class PhoneRenderer {
  constructor(canvas, { letters = [], first = "phone", onLost, onReady, onFail, onKit } = {}) {
    this.canvas = canvas;
    this.letters = letters;
    this.first = first;
    this.onReady = onReady;
    this.onFail = onFail;
    this.onKit = onKit;
    this.ready = false;
    this.disposed = false;
    this.wanted = new Set([first]);
    this.kits = {};
    // Bodies that are ready but have never been drawn (see draw)
    this.unused = [];
    this.run = 0;
    this.view = [1, 1];
    this.area = [0, 0, 1, 1];
    this.pollId = 0;
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      depth: true,
      stencil: false,
      premultipliedAlpha: true,
      // A software renderer would be slower than the plain CSS body
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl) throw new Error("WebGL 2 is not available");
    this.gl = gl;

    this.handleLost = (e) => {
      e.preventDefault();
      this.ready = false;
      onLost?.();
    };
    this.handleRestored = () => {
      if (!this.disposed) this.start();
    };
    canvas.addEventListener("webglcontextlost", this.handleLost);
    canvas.addEventListener("webglcontextrestored", this.handleRestored);
    this.start();
  }

  start() {
    const { gl } = this;
    this.run += 1;
    this.kits = {};
    this.unused = [];
    this.parallel = gl.getExtension("KHR_parallel_shader_compile");
    this.shadow = this.compile(SHADOW_VERTEX, SHADOW_FRAGMENT);
    this.lay = this.compile(SHADOW_VERTEX, SHADOW_LAY);
    this.soft = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.soft);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, SOFT_W, SOFT_H);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.softTarget = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.softTarget);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.soft, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    this.shadowShape = gl.createVertexArray();
    gl.bindVertexArray(this.shadowShape);
    this.quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    this.logo = this.texture(drawLogoMask(this.letters), 4);
    this.wanted.forEach((id) => this.load(id));
  }

  prepare(id) {
    if (this.wanted.has(id)) return;
    this.wanted.add(id);
    this.load(id);
  }

  has(id) {
    return Boolean(this.kits[id]?.ready);
  }

  load(id) {
    if (id === "phone") {
      this.build(id, PHONE_KIT);
      return;
    }
    const { run } = this;
    import("./deviceKits.js")
      .then(({ KITS }) => {
        if (!this.disposed && run === this.run && KITS[id]) this.build(id, KITS[id]);
      })
      .catch((error) => {
        if (id === this.first) this.onFail?.(error);
      });
  }

  build(id, spec) {
    const { gl } = this;
    const kit = { id, spec, ...this.compile(BODY_VERTEX, spec.fragment) };
    const mesh = spec.build();
    kit.parts = mesh.parts;
    kit.shape = gl.createVertexArray();
    gl.bindVertexArray(kit.shape);
    kit.vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, kit.vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
    const stride = 9 * 4;
    [
      [0, 3, 0],
      [1, 3, 12],
      [2, 2, 24],
      [3, 1, 32],
    ].forEach(([slot, size, offset]) => {
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, size, gl.FLOAT, false, stride, offset);
    });
    kit.indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, kit.indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    kit.art = spec.art ? this.texture(spec.art(), 8) : null;
    this.kits[id] = kit;
    this.poll();
  }

  texture(image, sharpness) {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, sharpness);
    return texture;
  }

  compile(vertexSource, fragmentSource) {
    const { gl } = this;
    const program = gl.createProgram();
    const shaders = [
      [gl.VERTEX_SHADER, vertexSource],
      [gl.FRAGMENT_SHADER, fragmentSource],
    ].map(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      return shader;
    });
    gl.linkProgram(program);
    return { program, shaders, uniforms: {}, ready: false, failed: false };
  }

  // Shaders compile on another thread where the browser allows it; the page
  // is never held up waiting for them
  poll() {
    cancelAnimationFrame(this.pollId);
    if (this.disposed) return;
    const { gl, parallel } = this;
    const all = [this.shadow, this.lay, ...Object.values(this.kits)];
    all.forEach((p) => {
      if (p.ready || p.failed) return;
      if (parallel && !gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR)) return;
      if (gl.isContextLost()) return;
      if (!gl.getProgramParameter(p.program, gl.LINK_STATUS)) {
        p.failed = true;
        const log = p.shaders.map((s) => gl.getShaderInfoLog(s)).join("\n") || gl.getProgramInfoLog(p.program);
        if (!p.id || p.id === this.first) this.onFail?.(new Error(`Device shader: ${log}`));
        return;
      }
      p.shaders.forEach((s) => gl.deleteShader(s));
      const total = gl.getProgramParameter(p.program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < total; i++) {
        const { name } = gl.getActiveUniform(p.program, i);
        p.uniforms[name] = gl.getUniformLocation(p.program, name);
      }
      p.ready = true;
      if (this.ready && p.id) {
        this.unused.push(p);
        this.onKit?.(p.id);
      }
    });
    if (!this.ready && this.shadow.ready && this.lay.ready && this.has(this.first)) {
      this.ready = true;
      // Shaders the browser has cached are ready at once, while this object is
      // still being constructed: so it passes itself along
      this.onReady?.(this);
    }
    if (!gl.isContextLost() && all.some((p) => !p.ready && !p.failed)) {
      this.pollId = requestAnimationFrame(() => this.poll());
    }
  }

  /**
   * Size of the picture in the device's own px, and real pixels per px.
   *
   * Building a new drawing surface holds the page up for a moment, and the
   * device changes size at almost every section. So the surface is built once,
   * for the largest size it will get (most), and a smaller picture is drawn in
   * the middle of it; the rest stays transparent.
   */
  resize(width, height, density, most = density) {
    const { canvas, gl } = this;
    this.view = [width / 2, height / 2];
    let w = Math.max(2, Math.round(width * density));
    let h = Math.max(2, Math.round(height * density));
    const tooSmall = canvas.width < w || canvas.height < h;
    if (tooSmall || canvas.width * canvas.height > w * h * 6) {
      const spare = Math.max(1, most / density) * 1.02;
      canvas.width = Math.ceil((w * spare) / 2) * 2;
      canvas.height = Math.ceil((h * spare) / 2) * 2;
    }
    // Same number of spare pixels on both sides
    w -= (canvas.width - w) % 2;
    h -= (canvas.height - h) % 2;
    canvas.style.width = `${(canvas.width * width) / w}px`;
    canvas.style.height = `${(canvas.height * height) / h}px`;
    this.area = [(canvas.width - w) / 2, (canvas.height - h) / 2, w, h];
  }

  // Where the shadow falls: its middle, half its size and which way is up.
  // One box for a slab (phone, tablet), two for a laptop: lid and base.
  shadows(kit, { m, at, lid }, tumble) {
    const { W, H, T } = kit.spec.size;
    if (!lid) {
      const near = EYE / (EYE - at[2]);
      const l = Math.hypot(m[3], m[4]) || 1;
      const up = [m[3] / l, m[4] / l];
      const across = [up[1], -up[0]];
      const along = (i, d) => Math.abs(m[i] * d[0] + m[i + 1] * d[1]);
      return [
        {
          up,
          centre: [at[0] * near, at[1] * near],
          half: [((W / 2) * along(0, across) + T * along(6, across)) * near, ((H / 2) * along(3, up) + T * along(6, up)) * near],
        },
      ];
    }
    const up = [-Math.sin(tumble * DEG), Math.cos(tumble * DEG)];
    const across = [up[1], -up[0]];
    const box = (corners) => {
      const flat = corners.map((p) => {
        const near = EYE / (EYE - p[2]);
        return [(p[0] * across[0] + p[1] * across[1]) * near, (p[0] * up[0] + p[1] * up[1]) * near];
      });
      const [low, high] = [Math.min, Math.max].map((pick) => [0, 1].map((i) => pick(...flat.map((q) => q[i]))));
      const [a, u] = [0, 1].map((i) => (low[i] + high[i]) / 2);
      return {
        up,
        centre: [across[0] * a + up[0] * u, across[1] * a + up[1] * u],
        half: [Math.max(16, (high[0] - low[0]) / 2), Math.max(16, (high[1] - low[1]) / 2)],
      };
    };
    return [
      box(kit.spec.lid.map((p) => place(lid.m, p, lid.at))),
      box(kit.spec.base.map((p) => place(m, p, at))),
    ];
  }

  // Where the body and, on a laptop, its lid are: how they are turned and
  // their position
  stand(kit, { x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0, tumble = 0, rise = 0, lid = 109 }) {
    const m = tumble ? mul(turnZ(tumble), poseMatrix(yaw, pitch, roll)) : poseMatrix(yaw, pitch, roll);
    const at = rise ? place(m, [0, -rise, 0], [x, y, z]) : [x, y, z];
    const { hinge } = kit.spec;
    return { m, at, lid: hinge ? { m: mul(m, turnX(lid - 90)), at: place(m, [0, hinge.Y, hinge.Z], at) } : null };
  }

  body(kit, { m, at, lid }, pose) {
    const { gl, view } = this;
    const night = pose.night || 0;
    const u = kit.uniforms;
    gl.useProgram(kit.program);
    gl.bindVertexArray(kit.shape);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.uniform2f(u.uView, view[0], view[1]);
    gl.uniform1f(u.uEye, EYE);
    gl.uniform1f(u.uFinish, pose.finish || 0);
    gl.uniform1f(u.uScreenOn, pose.screenOn ?? 1);
    gl.uniform1f(u.uGlass, pose.glass ?? 0.1);
    const [sx, sy] = [pose.swayX || 0, pose.swayY || 0];
    gl.uniform4f(u.uSway, Math.cos(sx), Math.sin(sx), Math.cos(sy), Math.sin(sy));
    gl.uniform3fv(u["uLight[0]"], DAY.lights.flatMap((day, i) => mixColour(day, NIGHT.lights[i], night)));
    gl.uniform3fv(u.uWindow, mixColour(DAY.window, NIGHT.window, night));
    gl.uniform3fv(u.uSky, mixColour(DAY.sky, NIGHT.sky, night));
    gl.uniform3fv(u.uFloor, mixColour(DAY.floor, NIGHT.floor, night));
    if (kit.art) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, kit.art);
      gl.uniform1i(u.uArt, 1);
      gl.uniform1f(u.uGlow, (pose.screenOn ?? 1) * mix(0.55, 1, night));
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.logo);
    gl.uniform1i(u.uLogo, 0);
    kit.parts.forEach((part) => {
      const moved = part.name === "lid" && lid;
      gl.uniformMatrix3fv(u.uRot, false, moved ? lid.m : m);
      gl.uniform3fv(u.uPos, moved ? lid.at : at);
      gl.drawElements(gl.TRIANGLES, part.count, gl.UNSIGNED_SHORT, part.first * 2);
    });
  }

  /**
   * One frame. pose: x y z yaw pitch roll as in the CSS transform, plus
   *   device  which body            tumble  turn of the whole thing on screen
   *   lid     how far a laptop is open, in degrees
   *   rise    how far it is lifted along its own height (px)
   */
  draw(pose) {
    if (!this.ready) return false;
    const { gl, shadow, view } = this;
    const kit = this.kits[pose.device || this.first];
    if (!kit?.ready) return false;
    const { tumble = 0, night = 0 } = pose;
    const stance = this.stand(kit, pose);

    // The graphics chip finishes a shader only when it is first used, which can
    // take a good part of a second. So a new body is drawn once on a single
    // pixel, wiped below, while the device before it is still on show.
    if (this.unused.length > 0) {
      gl.viewport(0, 0, 1, 1);
      this.unused.splice(0).forEach((other) => this.body(other, this.stand(other, pose), pose));
    }

    gl.clearColor(0, 0, 0, 0);

    /* The shadow, small and soft */
    const strength = (pose.shadow ?? 1) * mix(1, 0.9, night);
    if (strength > 0.01) {
      const u = shadow.uniforms;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.softTarget);
      gl.viewport(0, 0, SOFT_W, SOFT_H);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(shadow.program);
      gl.bindVertexArray(this.shadowShape);
      gl.disable(gl.DEPTH_TEST);
      gl.uniform2f(u.uView, view[0], view[1]);
      gl.uniform1f(u.uLift, pose.lift ?? 1);
      this.shadows(kit, stance, tumble).forEach(({ up, centre, half }, i, all) => {
        if (i > 0) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        }
        gl.uniform1f(u.uStrength, all.length > 1 ? strength * 0.7 : strength);
        gl.uniform2f(u.uCentre, centre[0], centre[1]);
        gl.uniform2f(u.uHalf, half[0], half[1]);
        gl.uniform2f(u.uAxis, up[0], up[1]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(...this.area);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    this.body(kit, stance, pose);

    /* The shadow is laid down last, behind it: only where the body left the
       page free */
    if (strength > 0.01) {
      const to = this.lay.uniforms;
      gl.useProgram(this.lay.program);
      gl.bindVertexArray(this.shadowShape);
      gl.uniform2f(to.uView, view[0], view[1]);
      gl.uniform3fv(to.uTint, mixColour(SHADE.day, SHADE.night, night));
      gl.bindTexture(gl.TEXTURE_2D, this.soft);
      gl.uniform1i(to.uSoft, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.bindVertexArray(null);
    return true;
  }

  dispose() {
    this.disposed = true;
    this.ready = false;
    cancelAnimationFrame(this.pollId);
    this.canvas.removeEventListener("webglcontextlost", this.handleLost);
    this.canvas.removeEventListener("webglcontextrestored", this.handleRestored);
    const { gl } = this;
    Object.values(this.kits).forEach((kit) => {
      gl.deleteBuffer(kit.vertexBuffer);
      gl.deleteBuffer(kit.indexBuffer);
      gl.deleteVertexArray(kit.shape);
      if (kit.art) gl.deleteTexture(kit.art);
      gl.deleteProgram(kit.program);
    });
    gl.deleteBuffer(this.quadBuffer);
    gl.deleteVertexArray(this.shadowShape);
    gl.deleteTexture(this.logo);
    gl.deleteTexture(this.soft);
    gl.deleteFramebuffer(this.softTarget);
    [this.shadow, this.lay].forEach((p) => p && gl.deleteProgram(p.program));
  }
}
