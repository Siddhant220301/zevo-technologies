import { BODY, buildPhoneMesh } from "./phoneGeometry.js";
import { BODY_FRAGMENT, BODY_VERTEX, SHADOW_FRAGMENT, SHADOW_VERTEX } from "./phoneShaders.js";

// Distance of the eye from the page in CSS px. PhoneChassis sets the same
// number as CSS `perspective`, which keeps the live screen inside the body.
export const EYE = 1900;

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
 * Draws the phone's body, its reflections and its shadow on a transparent
 * canvas that lies over the live HTML screen. Plain WebGL 2, no library.
 */
export default class PhoneRenderer {
  constructor(canvas, { letters = [], onLost, onReady, onFail } = {}) {
    this.canvas = canvas;
    this.letters = letters;
    this.onReady = onReady;
    this.onFail = onFail;
    this.ready = false;
    this.disposed = false;
    this.view = [1, 1];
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
    this.parallel = gl.getExtension("KHR_parallel_shader_compile");
    this.body = this.compile(BODY_VERTEX, BODY_FRAGMENT);
    this.shadow = this.compile(SHADOW_VERTEX, SHADOW_FRAGMENT);

    const mesh = buildPhoneMesh();
    this.indexCount = mesh.indices.length;
    this.bodyShape = gl.createVertexArray();
    gl.bindVertexArray(this.bodyShape);
    this.vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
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
    this.indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    this.shadowShape = gl.createVertexArray();
    gl.bindVertexArray(this.shadowShape);
    this.quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    this.logo = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.logo);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawLogoMask(this.letters));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);

    this.poll();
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
    return { program, shaders, uniforms: {} };
  }

  // Shaders compile on another thread where the browser allows it; the page
  // is never held up waiting for them
  poll() {
    if (this.disposed) return;
    const { gl, parallel } = this;
    const all = [this.body, this.shadow];
    if (parallel && !all.every((p) => gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR))) {
      this.pollId = requestAnimationFrame(() => this.poll());
      return;
    }
    if (gl.isContextLost()) return;
    const broken = all.find((p) => !gl.getProgramParameter(p.program, gl.LINK_STATUS));
    if (broken) {
      const log = broken.shaders.map((s) => gl.getShaderInfoLog(s)).join("\n") || gl.getProgramInfoLog(broken.program);
      this.onFail?.(new Error(`Phone shader: ${log}`));
      return;
    }
    all.forEach((p) => {
      p.shaders.forEach((s) => gl.deleteShader(s));
      const total = gl.getProgramParameter(p.program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < total; i++) {
        const { name } = gl.getActiveUniform(p.program, i);
        p.uniforms[name] = gl.getUniformLocation(p.program, name);
      }
    });
    this.ready = true;
    // Shaders the browser has cached are ready at once, while this object is
    // still being constructed: so it passes itself along
    this.onReady?.(this);
  }

  /** Size of the canvas in the phone's own px, and real pixels per px */
  resize(width, height, density) {
    const { canvas, gl } = this;
    this.view = [width / 2, height / 2];
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const w = Math.max(2, Math.round(width * density));
    const h = Math.max(2, Math.round(height * density));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
  }

  draw(pose) {
    if (!this.ready) return false;
    const { gl, body, shadow, view } = this;
    const { x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0 } = pose;
    const night = pose.night || 0;
    const m = poseMatrix(yaw, pitch, roll);

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    /* Shadow first: the body is then written over it */
    const strength = (pose.shadow ?? 1) * mix(1, 0.9, night);
    if (strength > 0.01) {
      const near = EYE / (EYE - z);
      const l = Math.hypot(m[3], m[4]) || 1;
      const up = [m[3] / l, m[4] / l];
      const across = [up[1], -up[0]];
      const along = (i, d) => Math.abs(m[i] * d[0] + m[i + 1] * d[1]);
      const halfW = ((BODY.W / 2) * along(0, across) + BODY.T * along(6, across)) * near;
      const halfH = ((BODY.H / 2) * along(3, up) + BODY.T * along(6, up)) * near;
      const lift = pose.lift ?? 1;
      const u = shadow.uniforms;
      gl.useProgram(shadow.program);
      gl.bindVertexArray(this.shadowShape);
      gl.disable(gl.DEPTH_TEST);
      gl.uniform2f(u.uView, view[0], view[1]);
      gl.uniform2f(u.uCentre, x * near, y * near);
      gl.uniform2f(u.uHalf, halfW, halfH);
      gl.uniform2f(u.uAxis, up[0], up[1]);
      gl.uniform3fv(u.uTint, mixColour(SHADE.day, SHADE.night, night));
      gl.uniform1f(u.uStrength, strength);
      gl.uniform1f(u.uLift, lift);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    const u = body.uniforms;
    gl.useProgram(body.program);
    gl.bindVertexArray(this.bodyShape);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.uniformMatrix3fv(u.uRot, false, m);
    gl.uniform3f(u.uPos, x, y, z);
    gl.uniform2f(u.uView, view[0], view[1]);
    gl.uniform1f(u.uEye, EYE);
    gl.uniform1f(u.uFinish, pose.finish || 0);
    gl.uniform1f(u.uScreenOn, pose.screenOn ?? 1);
    gl.uniform1f(u.uGlass, pose.glass ?? 0.1);
    gl.uniform2f(u.uSway, pose.swayX || 0, pose.swayY || 0);
    gl.uniform3fv(u["uLight[0]"], DAY.lights.flatMap((day, i) => mixColour(day, NIGHT.lights[i], night)));
    gl.uniform3fv(u.uWindow, mixColour(DAY.window, NIGHT.window, night));
    gl.uniform3fv(u.uSky, mixColour(DAY.sky, NIGHT.sky, night));
    gl.uniform3fv(u.uFloor, mixColour(DAY.floor, NIGHT.floor, night));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.logo);
    gl.uniform1i(u.uLogo, 0);
    gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);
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
    [this.vertexBuffer, this.indexBuffer, this.quadBuffer].forEach((b) => gl.deleteBuffer(b));
    [this.bodyShape, this.shadowShape].forEach((a) => gl.deleteVertexArray(a));
    gl.deleteTexture(this.logo);
    [this.body, this.shadow].forEach((p) => p && gl.deleteProgram(p.program));
  }
}
