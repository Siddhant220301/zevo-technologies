"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  createBigDieFaceController,
  createSmallCubeMaterial,
  createSmallCubeTextureCache,
} from "@/lib/cubeTextures";
import { DEFAULT_CUBE_CONFIG, DEFAULT_DIE_FACE_COLORS } from "@/lib/cms/defaults";
import { FORMATIONS, FORMATION_IDS, normalizeRotation } from "@/lib/formation";

const FACE_EULERS = [
  [0, -Math.PI / 2, 0],
  [0, Math.PI / 2, 0],
  [Math.PI / 2, 0, 0],
  [-Math.PI / 2, 0, 0],
  [0, 0, 0],
  [0, Math.PI, 0],
];

const PATTERN_13 = [0, 1, 2, 3, 0, 4, 1, 0, 2, 3, 5, 1, 0];

/**
 * Live interactive 3D preview widget for Big & Small Cube Studio inside /admin/theme.
 */
// The big die's own movement for each animation when "Movement Style" is Auto
const DIE_ROLE = Object.fromEntries(FORMATIONS.map((f) => [f.id, f.die]));

// Which animation the preview shows: the one being previewed, otherwise the
// first one switched on in the rotation
function previewForm(small, override) {
  if (override && FORMATION_IDS.includes(override)) return override;
  return normalizeRotation(small.rotation)[0];
}

export default function CubePreviewCanvas({ dieFaceSpecs, cubeConfig, darkBg = false, previewFormation = null }) {
  const hostRef = useRef(null);
  const configRef = useRef({ dieFaceSpecs, cubeConfig, previewFormation });
  const [activeFace, setActiveFace] = useState(0);
  const targetFaceRef = useRef(0);
  const rebuildMaterialsRef = useRef(null);

  useEffect(() => {
    configRef.current = { dieFaceSpecs, cubeConfig, previewFormation };
    if (rebuildMaterialsRef.current) {
      rebuildMaterialsRef.current();
    }
  }, [dieFaceSpecs, cubeConfig, previewFormation]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 300;
    let disposed = false;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(0, 0.2, 9.2);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      return undefined;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.toneMapping = THREE.NeutralToneMapping;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.85;

    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(6, 10, 8);
    scene.add(keyLight);
    const accentLight = new THREE.PointLight(0x1e3aff, 2.0, 22);
    accentLight.position.set(-5, 4, 5);
    scene.add(accentLight);

    const cluster = new THREE.Group();
    scene.add(cluster);

    let faceControllers = [];
    let smallTexCache = null;

    const dieGeo = new RoundedBoxGeometry(2.3, 2.3, 2.3, 4, 0.12);
    const mainDie = new THREE.Mesh(dieGeo, []);
    cluster.add(mainDie);

    const cageGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.45, 2.45, 2.45));
    const cageMat = new THREE.LineBasicMaterial({ color: "#1E3AFF", transparent: true, opacity: 0.55 });
    const cage = new THREE.LineSegments(cageGeo, cageMat);
    mainDie.add(cage);

    const subGeo = new RoundedBoxGeometry(0.46, 0.46, 0.46, 2, 0.04);
    const subCubes = [];
    for (let i = 0; i < 50; i += 1) {
      const mesh = new THREE.Mesh(subGeo, new THREE.MeshStandardMaterial());
      mesh.userData = {
        phase: i * 0.42,
        rotSpeed: { x: ((i % 3) - 1) * 0.012 + 0.005, y: ((i % 5) - 2) * 0.01 },
      };
      cluster.add(mesh);
      subCubes.push(mesh);
    }

    const rebuildVisuals = () => {
      const specs =
        Array.isArray(configRef.current.dieFaceSpecs) && configRef.current.dieFaceSpecs.length === 6
          ? configRef.current.dieFaceSpecs
          : DEFAULT_DIE_FACE_COLORS;
      const cfg = configRef.current.cubeConfig || DEFAULT_CUBE_CONFIG;
      const big = { ...DEFAULT_CUBE_CONFIG.bigCube, ...(cfg.bigCube || {}) };
      const small = { ...DEFAULT_CUBE_CONFIG.smallCubes, ...(cfg.smallCubes || {}) };
      const palette =
        Array.isArray(small.palette) && small.palette.length > 0
          ? small.palette
          : DEFAULT_CUBE_CONFIG.smallCubes.palette;

      faceControllers.forEach((c) => c.dispose());
      if (Array.isArray(mainDie.material)) mainDie.material.forEach((m) => m.dispose());

      faceControllers = specs.map((spec) =>
        createBigDieFaceController(
          spec,
          {
            texSize: 512,
            signatureText: big.signatureText,
            facePrefix: big.facePrefix,
            showPips: big.showPips,
            showLiveBars: false,
          },
          renderer,
          {}
        )
      );

      mainDie.material = faceControllers.map(
        (c) =>
          new THREE.MeshPhysicalMaterial({
            map: c.tex,
            roughness: 0.28,
            metalness: 0,
            clearcoat: 1,
            clearcoatRoughness: 0.06,
          })
      );
      mainDie.visible = Boolean(big.visible);
      cageMat.color.set(big.cageColor || "#1E3AFF");
      cageMat.opacity = Number(big.cageOpacity ?? 0.55);
      cage.visible = cageMat.opacity > 0.01;

      if (smallTexCache) smallTexCache.disposeAll();
      smallTexCache = createSmallCubeTextureCache(palette, Boolean(small.showTextOnCubes), {});
      const perAnimation = small.counts?.[previewForm(small, configRef.current.previewFormation)];
      const baseCount = Number.isFinite(perAnimation) ? perAnimation : small.count ?? 26;
      const count = small.visible ? Math.min(50, Math.max(0, Math.round(baseCount))) : 0;

      for (let i = 0; i < subCubes.length; i += 1) {
        const mesh = subCubes[i];
        mesh.visible = i < count;
        if (i < count) {
          const slot = palette[PATTERN_13[i % PATTERN_13.length] % palette.length] || palette[0];
          const nextMat = createSmallCubeMaterial(
            slot,
            Number(small.glowIntensity ?? 0.06),
            smallTexCache.getForSlot(slot),
            false
          );
          if (mesh.material) mesh.material.dispose();
          mesh.material = nextMat;
        }
      }
    };

    rebuildVisuals();
    rebuildMaterialsRef.current = rebuildVisuals;

    const targetQuat = new THREE.Quaternion();
    const targetEuler = new THREE.Euler();
    const dragOffset = { x: 0, y: 0, dragging: false, lastX: 0, lastY: 0 };

    const onDown = (e) => {
      dragOffset.dragging = true;
      dragOffset.lastX = e.clientX;
      dragOffset.lastY = e.clientY;
    };
    const onMove = (e) => {
      if (!dragOffset.dragging) return;
      dragOffset.y += (e.clientX - dragOffset.lastX) * 0.008;
      dragOffset.x += (e.clientY - dragOffset.lastY) * 0.008;
      dragOffset.lastX = e.clientX;
      dragOffset.lastY = e.clientY;
    };
    const onUp = () => {
      dragOffset.dragging = false;
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    let tAcc = 0;
    let last = performance.now();
    let raf = 0;
    const axisY = new THREE.Vector3(0, 1, 0);

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const cfg = configRef.current.cubeConfig || DEFAULT_CUBE_CONFIG;
      const big = { ...DEFAULT_CUBE_CONFIG.bigCube, ...(cfg.bigCube || {}) };
      const small = { ...DEFAULT_CUBE_CONFIG.smallCubes, ...(cfg.smallCubes || {}) };
      const form = previewForm(small, configRef.current.previewFormation);
      // Same as the live site: the die moves in its animation's own style
      const movement = DIE_ROLE[form] || "tumble";

      const smallSpeed = Number(small.speed ?? 1);
      const bigSpeed = Number(big.speed ?? 1);
      tAcc += dt * smallSpeed;

      mainDie.scale.setScalar(Number(big.scale ?? 1));
      const fRot = FACE_EULERS[targetFaceRef.current % 6];

      if (movement === "static-face") {
        targetEuler.set(fRot[0] + dragOffset.x, fRot[1] + dragOffset.y, 0);
        targetQuat.setFromEuler(targetEuler);
        mainDie.quaternion.slerp(targetQuat, 0.14);
        mainDie.position.y = 0;
      } else if (movement === "float") {
        mainDie.position.y = Math.sin(now * 0.002 * Math.max(0.25, bigSpeed)) * 0.16;
        targetEuler.set(fRot[0] + dragOffset.x + Math.sin(now * 0.0012) * 0.12, fRot[1] + dragOffset.y + Math.cos(now * 0.0009) * 0.16, 0);
        targetQuat.setFromEuler(targetEuler);
        mainDie.quaternion.slerp(targetQuat, 0.12);
      } else if (movement === "bounce") {
        const pulse = 1 + 0.08 * Math.sin(now * 0.003 * Math.max(0.25, bigSpeed));
        mainDie.scale.setScalar(Number(big.scale ?? 1) * pulse);
        mainDie.position.y = Math.sin(now * 0.0025 * Math.max(0.25, bigSpeed)) * 0.22;
        mainDie.rotation.y += dt * 0.65 * bigSpeed;
        mainDie.rotation.x = Math.sin(now * 0.0015) * 0.35;
      } else if (movement === "orbit-tilt") {
        mainDie.position.y = 0;
        mainDie.rotation.y += dt * 0.8 * bigSpeed;
        mainDie.rotation.x += dt * 0.48 * bigSpeed;
        mainDie.rotation.z = 0.28 * Math.sin(now * 0.0012 * Math.max(0.25, bigSpeed));
      } else if (movement === "twister") {
        mainDie.position.y = 0;
        const spin = now * 0.0024 * Math.max(0.25, bigSpeed);
        targetEuler.set(0.32 * Math.cos(spin * 0.45), spin, 0.32 * Math.sin(spin * 0.45), "YXZ");
        mainDie.quaternion.setFromEuler(targetEuler);
      } else if (movement === "surf") {
        const swell = now * 0.0011 * Math.max(0.25, bigSpeed);
        mainDie.position.y = Math.sin(swell * 1.25) * 0.2;
        mainDie.rotation.set(0.24 * Math.sin(swell * 0.8 + 1.1), swell * 0.7, 0.3 * Math.sin(swell));
      } else if (movement === "click") {
        const qStep = Math.floor(now * 0.0008 * Math.max(0.2, bigSpeed)) * (Math.PI / 2);
        targetEuler.set(0.35 + dragOffset.x, qStep + dragOffset.y, 0);
        targetQuat.setFromEuler(targetEuler);
        mainDie.quaternion.slerp(targetQuat, 0.18);
      } else {
        mainDie.position.y = 0;
        if (!dragOffset.dragging) {
          mainDie.rotation.y += dt * 0.55 * bigSpeed;
          mainDie.rotation.x += dt * 0.28 * bigSpeed;
        } else {
          mainDie.rotation.y += dragOffset.y * 0.04;
          mainDie.rotation.x += dragOffset.x * 0.04;
          dragOffset.x *= 0.85;
          dragOffset.y *= 0.85;
        }
      }

      const smallScale = Number(small.scale ?? 1);
      const floatMult = Number(small.floatIntensity ?? 1);
      const spinMult = Number(small.spinSpeed ?? 1);
      const formCount = small.counts?.[form];
      const activeCount = Math.max(1, Math.min(50, Math.round(Number.isFinite(formCount) ? formCount : small.count ?? 26)));

      for (let i = 0; i < subCubes.length; i += 1) {
        const cube = subCubes[i];
        if (!cube.visible) continue;
        if (form === "saturn") {
          const ring = i % 3;
          const r = 2.15 + ring * 0.55;
          const a = (i / activeCount) * Math.PI * 2 + tAcc * (0.45 - ring * 0.1);
          cube.position.set(Math.cos(a) * r, Math.sin(a * 2) * 0.12 * floatMult, Math.sin(a) * r);
          cube.quaternion.setFromAxisAngle(axisY, -a);
        } else if (form === "helix") {
          const steps = Math.max(2, Math.ceil(activeCount / 2));
          const strand = i % 2;
          const u = ((i - strand) / 2 + tAcc * 0.55) % steps;
          const a = u * 0.85 + strand * Math.PI + tAcc * 0.3;
          cube.position.set(Math.cos(a) * 1.85, (u - steps / 2) * 0.42, Math.sin(a) * 1.85);
          cube.quaternion.setFromAxisAngle(axisY, -a);
        } else if (form === "grid") {
          const gx = (i % 3) - 1;
          const gy = (Math.floor(i / 3) % 3) - 1;
          const gz = (Math.floor(i / 9) % 3) - 1;
          const ringScale = i >= 27 ? 2.25 : 1.55;
          const stepAngle = tAcc * 0.35;
          const rx = gx * Math.cos(stepAngle) - gz * Math.sin(stepAngle);
          const rz = gx * Math.sin(stepAngle) + gz * Math.cos(stepAngle);
          cube.position.set(rx * ringScale, gy * ringScale, rz * ringScale);
          cube.rotation.set(0, stepAngle, 0);
        } else if (form === "vortex") {
          const u = ((i / activeCount) + tAcc * 0.16) % 1;
          const r = 1.6 + u * 2.0;
          const a = u * Math.PI * 6 + tAcc * 0.9 + i * 0.12;
          cube.position.set(Math.cos(a) * r, (u - 0.5) * 4.4, Math.sin(a) * r);
          cube.quaternion.setFromAxisAngle(axisY, -a);
        } else if (form === "constellation") {
          const y = 1 - (2 * (i + 0.5)) / activeCount;
          const rXZ = Math.sqrt(Math.max(0, 1 - y * y));
          const theta = 2.399963 * i + tAcc * 0.38;
          const rad = 2.65 + 0.2 * Math.sin(tAcc + i * 0.4);
          cube.position.set(Math.cos(theta) * rXZ * rad, y * rad * 0.85, Math.sin(theta) * rXZ * rad);
          cube.quaternion.setFromAxisAngle(axisY, theta);
        } else if (form === "wave") {
          const a = (i / activeCount) * Math.PI * 2 + tAcc * 0.34;
          const r = 2.55 + 0.52 * Math.sin(a * 3 + tAcc * 1.1);
          const y = 1.15 * Math.sin(a * 2 - tAcc * 1.25);
          cube.position.set(Math.cos(a) * r, y, Math.sin(a) * r * 0.85);
          cube.rotation.set(Math.sin(a + tAcc) * 0.4, -a, 0);
        } else if (form === "burst") {
          const band = i % 2;
          const a = (i / activeCount) * Math.PI * 2 + tAcc * (band === 0 ? 0.38 : -0.3);
          const r = 2.4 + 0.7 * Math.sin(tAcc * 1.5 + (i % 4) * 0.65);
          const y = band === 0 ? Math.sin(a * 2) * 0.75 : -Math.cos(a * 2) * 0.75;
          cube.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
          cube.quaternion.setFromAxisAngle(axisY, -a);
        } else {
          const layer = i % 3;
          const r = 2.0 + layer * 0.55;
          const a = (i / activeCount) * Math.PI * 2 + tAcc * [0.28, -0.2, 0.14][layer];
          cube.position.set(
            Math.cos(a) * r,
            ((i % 5) - 2) * 0.68 + Math.sin(now * 0.0014 + cube.userData.phase) * 0.14 * floatMult,
            Math.sin(a) * r * 0.72
          );
          cube.rotation.x += cube.userData.rotSpeed.x * spinMult;
          cube.rotation.y += cube.userData.rotSpeed.y * spinMult;
        }
        cube.scale.setScalar(smallScale);
      }

      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 300;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      faceControllers.forEach((c) => c.dispose());
      if (smallTexCache) smallTexCache.disposeAll();
      dieGeo.dispose();
      cageGeo.dispose();
      cageMat.dispose();
      subGeo.dispose();
      subCubes.forEach((m) => m.material?.dispose());
      if (Array.isArray(mainDie.material)) mainDie.material.forEach((m) => m.dispose());
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="adm-stack" style={{ gap: 10 }}>
      <div
        ref={hostRef}
        style={{
          width: "100%",
          height: 310,
          borderRadius: 12,
          overflow: "hidden",
          cursor: "grab",
          background: darkBg
            ? "radial-gradient(circle at 50% 35%, #161E38 0%, #070910 100%)"
            : "radial-gradient(circle at 50% 35%, #FFFFFF 0%, #E8EEF9 100%)",
          border: "1px solid var(--adm-border)",
        }}
      />
      <div className="adm-row" style={{ justifyContent: "space-between" }}>
        <span className="adm-hint">Drag canvas to spin · Click a face to aim:</span>
        <div className="adm-row" style={{ gap: 4 }}>
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <button
              key={idx}
              type="button"
              className={`adm-btn adm-btn-sm ${activeFace === idx ? "adm-btn-primary" : ""}`}
              style={{ padding: "3px 8px", fontSize: 11 }}
              onClick={() => {
                setActiveFace(idx);
                targetFaceRef.current = idx;
              }}
            >
              0{idx + 1}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
