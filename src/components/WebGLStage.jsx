"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { getDeviceProfile } from "@/lib/device";
import { pickVisitFormation } from "@/lib/formation";
import { DEFAULT_CUBE_CONFIG, DEFAULT_DIE_FACE_COLORS } from "@/lib/cms/defaults";
import {
  createBigDieFaceController,
  createSmallCubeMaterial,
  createSmallCubeTextureCache,
} from "@/lib/cubeTextures";

export const faceRotations = [
  { x: 0, y: -Math.PI / 2, label: "01 // CUSTOM ERP" },
  { x: 0, y: Math.PI / 2, label: "02 // WEBSITES & 3D" },
  { x: Math.PI / 2, y: 0, label: "03 // WHATSAPP AUTOMATION" },
  { x: -Math.PI / 2, y: 0, label: "04 // PRODUCT FILMS" },
  { x: 0, y: 0, label: "05 // WEB APPS & SAAS" },
  { x: 0, y: Math.PI, label: "06 // MOBILE APPS" },
];

const FRAME_MS = 1000 / 60;
const CUBE_COUNT = 50;
const DEFAULT_CUBE_COUNT = 26;
const TRANSITION_MS = 1150;
const AMBIENT_SPIN = 0.0034;
const MIN_SCALE = 0.45;
const MAX_SCALE = 1.65;
const PATTERN_13 = [0, 1, 2, 3, 0, 4, 1, 0, 2, 3, 5, 1, 0];

const { clamp, lerp } = THREE.MathUtils;
const ease = (k, f) => 1 - Math.pow(1 - k, f);
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const cardinal = (p0, p1, p2, p3, e) => {
  const m1 = 0.35 * (p2 - p0);
  const m2 = 0.35 * (p3 - p1);
  const e2 = e * e;
  const e3 = e2 * e;
  return (2 * e3 - 3 * e2 + 1) * p1 + (e3 - 2 * e2 + e) * m1 + (-2 * e3 + 3 * e2) * p2 + (e3 - e2) * m2;
};

export default function WebGLStage({
  onReadoutChange,
  stageRef,
  layout = "home",
  face = 0,
  dieFaceSpecs = null,
  cubeConfig = null,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const cfg = {
      bigCube: { ...DEFAULT_CUBE_CONFIG.bigCube, ...(cubeConfig?.bigCube || {}) },
      smallCubes: {
        ...DEFAULT_CUBE_CONFIG.smallCubes,
        ...(cubeConfig?.smallCubes || {}),
        palette:
          Array.isArray(cubeConfig?.smallCubes?.palette) && cubeConfig.smallCubes.palette.length > 0
            ? cubeConfig.smallCubes.palette
            : DEFAULT_CUBE_CONFIG.smallCubes.palette,
      },
      performance: { ...DEFAULT_CUBE_CONFIG.performance, ...(cubeConfig?.performance || {}) },
    };

    const bigCfg = cfg.bigCube;
    const smallCfg = cfg.smallCubes;
    const perfCfg = cfg.performance;

    const profile = getDeviceProfile();
    const coarsePointer = profile.coarse;
    let cachedW = window.innerWidth;
    let cachedH = window.innerHeight;
    let disposed = false;

    const effectiveQuality =
      perfCfg.qualityPreset === "ultra"
        ? { maxDpr: 2, texSize: 1024, dieSeg: 5, subSeg: 3, lightMat: false, liveFace: true, particles: Math.min(300, perfCfg.maxParticles) }
        : perfCfg.qualityPreset === "balanced"
          ? { maxDpr: 1.5, texSize: 768, dieSeg: 4, subSeg: 2, lightMat: false, liveFace: profile.tier >= 3, particles: Math.min(180, perfCfg.maxParticles) }
          : perfCfg.qualityPreset === "eco"
            ? { maxDpr: 1, texSize: 512, dieSeg: 3, subSeg: 2, lightMat: true, liveFace: false, particles: Math.min(90, perfCfg.maxParticles) }
            : {
                maxDpr: profile.maxDpr,
                texSize: profile.tier >= 3 ? 1024 : profile.tier === 2 ? 768 : 512,
                dieSeg: profile.tier >= 2 ? 5 : 3,
                subSeg: profile.tier >= 3 ? 3 : 2,
                lightMat: profile.tier <= 1,
                liveFace: profile.tier >= 3,
                particles: Math.min(profile.tier >= 3 ? 300 : profile.tier === 2 ? 180 : 90, perfCfg.maxParticles),
              };

    /* =========================================================================
       1. RENDERER, ENVIRONMENT & LIGHTS
       ========================================================================= */
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, cachedW / cachedH, 0.1, 100);
    camera.position.set(0, 0, 13);
    const VIEW_HEIGHT = 2 * 13 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: perfCfg.qualityPreset !== "eco",
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      canvas.style.display = "none";
      return undefined;
    }
    renderer.setSize(cachedW, cachedH);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, effectiveQuality.maxDpr));
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.85;

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    keyLight.position.set(8, 12, 10);
    scene.add(keyLight);

    const kleinLight = new THREE.PointLight(0x1e3aff, 2.4, 28);
    kleinLight.position.set(-7, 5, 7);
    scene.add(kleinLight);

    const vermilionLight = new THREE.PointLight(0xff331f, 1.3, 28);
    vermilionLight.position.set(7, -5, 6);
    scene.add(vermilionLight);

    const goldLight = new THREE.PointLight(0xd4ff00, 0.5, 25);
    goldLight.position.set(0, -6, 5);
    scene.add(goldLight);

    const cursorLight = new THREE.PointLight(0xffffff, 1.6, 16);
    cursorLight.position.set(0, 0, 5);
    scene.add(cursorLight);

    const cluster = new THREE.Group();
    scene.add(cluster);

    /* =========================================================================
       2. BIG DIE FACES (CACHED TWO-LAYER CANVAS TEXTURES)
       ========================================================================= */
    const faceSpecs =
      Array.isArray(dieFaceSpecs) && dieFaceSpecs.length === 6 ? dieFaceSpecs : DEFAULT_DIE_FACE_COLORS;
    const activeReadoutLabel = (idx) =>
      (faceSpecs[idx] && faceSpecs[idx].readoutLabel) ||
      (faceRotations[idx] && faceRotations[idx].label) ||
      "01 // CUSTOM ERP";

    const rootStyle = getComputedStyle(document.documentElement);
    const MONO = rootStyle.getPropertyValue("--font-mono").trim() || "monospace";
    const SANS = rootStyle.getPropertyValue("--font-sans").trim() || "sans-serif";
    const fontConfig = { mono: MONO, sans: SANS };

    const faceControllers = faceSpecs.map((spec) =>
      createBigDieFaceController(
        spec,
        {
          texSize: effectiveQuality.texSize,
          signatureText: bigCfg.signatureText,
          facePrefix: bigCfg.facePrefix,
          showPips: bigCfg.showPips,
          showLiveBars: bigCfg.showLiveBars,
        },
        renderer,
        fontConfig
      )
    );

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (disposed) return;
        faceControllers.forEach((ctrl) => ctrl.repaintStaticAndBars(0.8));
      });
    }

    /* =========================================================================
       3. THE BIG DIE AND ITS SMALL SATELLITE CUBES
       ========================================================================= */
    const diceMaterials = faceControllers.map((ctrl) => {
      const matParams = {
        map: ctrl.tex,
        roughness: 0.28,
        metalness: 0,
        emissive: new THREE.Color(ctrl.spec.accent || "#1E3AFF").multiplyScalar(0.05),
      };
      if (effectiveQuality.lightMat) {
        return new THREE.MeshStandardMaterial(matParams);
      }
      return new THREE.MeshPhysicalMaterial({
        ...matParams,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
      });
    });

    const mainDie = new THREE.Mesh(
      new RoundedBoxGeometry(2.65, 2.65, 2.65, effectiveQuality.dieSeg, 0.14),
      diceMaterials
    );
    mainDie.visible = Boolean(bigCfg.visible);
    cluster.add(mainDie);

    const cageEdgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.82, 2.82, 2.82));
    const cageOpacityBase = clamp(Number(bigCfg.cageOpacity ?? 0.55), 0, 1);
    const mainCage = new THREE.LineSegments(
      cageEdgesGeo,
      new THREE.LineBasicMaterial({
        color: bigCfg.cageColor || "#1E3AFF",
        transparent: true,
        opacity: cageOpacityBase,
      })
    );
    mainCage.visible = cageOpacityBase > 0.01;
    mainDie.add(mainCage);

    // This visit's animation may have its own cube count (Admin → Theme → Small Cubes)
    const visitCount = smallCfg.counts?.[pickVisitFormation(smallCfg.rotation)];
    const activeCubeCount = smallCfg.visible
      ? clamp(Math.round(Number.isFinite(visitCount) ? visitCount : smallCfg.count ?? DEFAULT_CUBE_COUNT), 0, CUBE_COUNT)
      : 0;
    const palette = smallCfg.palette;
    const smallTexCache = createSmallCubeTextureCache(palette, Boolean(smallCfg.showTextOnCubes), fontConfig);
    const adaptiveSubSeg = activeCubeCount > 34 ? Math.min(effectiveQuality.subSeg, 2) : effectiveQuality.subSeg;
    const subGeo = new RoundedBoxGeometry(0.58, 0.58, 0.58, adaptiveSubSeg, 0.05);
    const subCubes = [];
    const baseGlow = clamp(Number(smallCfg.glowIntensity ?? 0.06), 0, 1);

    for (let i = 0; i < activeCubeCount; i++) {
      const slotIdx = PATTERN_13[i % PATTERN_13.length] % palette.length;
      const slot = palette[slotIdx] || palette[0];
      const mapTex = smallTexCache.getForSlot(slot);
      const mat = createSmallCubeMaterial(slot, baseGlow, mapTex, effectiveQuality.lightMat);
      const cube = new THREE.Mesh(subGeo, mat);
      cube.userData = {
        index: i,
        name: slot.name || `CUBE ${i + 1}`,
        restGlow: baseGlow,
        emphasis: 1,
        anchor: new THREE.Vector3(),
        from: new THREE.Vector3(),
        transStart: 0,
        transDur: TRANSITION_MS,
        rotSpeed: { x: (Math.random() - 0.5) * 0.015, y: (Math.random() - 0.5) * 0.015 },
        spinAxis: new THREE.Vector3(0, 1, 0),
        spinSpeed: 0,
        deflectX: 0,
        deflectY: 0,
        phase: i * 0.38 + Math.random() * 0.1,
      };
      cluster.add(cube);
      subCubes.push(cube);
    }

    /* =========================================================================
       4. FORMATIONS & SPEED CONTROLS
       ========================================================================= */
    const X_AXIS = new THREE.Vector3(1, 0, 0);
    const Y_AXIS = new THREE.Vector3(0, 1, 0);
    const Z_AXIS = new THREE.Vector3(0, 0, 1);
    const AXES = [X_AXIS, Y_AXIS, Z_AXIS];

    let energy = 0;
    let motionTime = 0;

    const SWIRL = [];
    const swirlTotal = Math.max(activeCubeCount, 1);
    for (let i = 0; i < CUBE_COUNT; i++) {
      const layer = i % 3;
      SWIRL.push({
        angle: (i / swirlTotal) * Math.PI * 2,
        radius: 2.45 + layer * 0.72,
        height: ((i % 5) - 2) * 0.95,
        speed: [0.2, -0.14, 0.09][layer],
      });
    }
    const placeSwirl = (i, t, pos) => {
      const s = SWIRL[i];
      const a = s.angle + t * s.speed;
      pos.set(
        Math.cos(a) * s.radius,
        s.height + Math.sin(a * 2 + i) * 0.22,
        Math.sin(a) * s.radius * 0.75
      );
    };

    const voxelCoord = [];
    const voxelQuat = [];
    // First 26 slots: classic 3x3x3 shell around core
    for (let y = 1; y >= -1; y--) {
      for (let z = -1; z <= 1; z++) {
        for (let x = -1; x <= 1; x++) {
          if (x !== 0 || y !== 0 || z !== 0) {
            voxelCoord.push(new THREE.Vector3(x, y, z));
            voxelQuat.push(new THREE.Quaternion());
          }
        }
      }
    }
    // Outer ring slots (27..50) on outer ±2 lattice planes so up to 50 cubes never overflow
    const outerSlots = [];
    for (let y = 2; y >= -2; y -= 2) {
      for (let z = -2; z <= 2; z += 2) {
        for (let x = -2; x <= 2; x += 2) {
          if (Math.abs(x) === 2 || Math.abs(y) === 2 || Math.abs(z) === 2) {
            outerSlots.push(new THREE.Vector3(x, y, z));
          }
        }
      }
    }
    for (let i = 0; voxelCoord.length < CUBE_COUNT && i < outerSlots.length; i++) {
      voxelCoord.push(outerSlots[i]);
      voxelQuat.push(new THREE.Quaternion());
    }
    const turn = { active: false, axis: 1, layer: 1, dir: 1, start: 0, dur: 0.62, nextAt: 0.6, angle: 0 };
    const turnQuat = new THREE.Quaternion();
    const dieGridQuat = new THREE.Quaternion();
    const dieTurnQuat = new THREE.Quaternion();

    function updateVoxelTurns(t) {
      if (!turn.active) {
        if (t >= turn.nextAt) {
          turn.active = true;
          turn.axis = Math.floor(Math.random() * 3);
          turn.layer = Math.random() < 0.4 ? 0 : Math.random() < 0.5 ? -1 : 1;
          turn.dir = Math.random() < 0.5 ? 1 : -1;
          turn.start = t;
          turn.angle = 0;
        }
        return;
      }
      const p = (t - turn.start) / turn.dur;
      if (p < 1) {
        turn.angle = turn.dir * (Math.PI / 2) * easeInOut(p);
        return;
      }
      turnQuat.setFromAxisAngle(AXES[turn.axis], (turn.dir * Math.PI) / 2);
      for (let i = 0; i < Math.min(activeCubeCount, voxelCoord.length); i++) {
        const coord = Math.round(voxelCoord[i].getComponent(turn.axis));
        if (coord === turn.layer || (Math.abs(coord) === 2 && Math.sign(coord) === turn.layer)) {
          voxelCoord[i].applyQuaternion(turnQuat).round();
          voxelQuat[i].premultiply(turnQuat).normalize();
        }
      }
      dieTurnQuat.setFromAxisAngle(
        AXES[turn.axis],
        ((turn.layer === 0 ? turn.dir : -turn.dir) * Math.PI) / 2
      );
      dieGridQuat.premultiply(dieTurnQuat).normalize();
      turn.active = false;
      turn.angle = 0;
      turn.nextAt = t + 0.34;
    }

    const placeVoxel = (i, t, pos, quat) => {
      const idx = i % voxelCoord.length;
      pos.copy(voxelCoord[idx]).multiplyScalar(activeCubeCount > 26 ? 1.55 : 2.0);
      quat.copy(voxelQuat[idx]);
      const coord = Math.round(voxelCoord[idx].getComponent(turn.axis));
      if (turn.active && (coord === turn.layer || (Math.abs(coord) === 2 && Math.sign(coord) === turn.layer))) {
        turnQuat.setFromAxisAngle(AXES[turn.axis], turn.angle);
        pos.applyQuaternion(turnQuat);
        quat.premultiply(turnQuat);
      }
    };

    const HELIX_STEPS = Math.max(2, Math.ceil((activeCubeCount || DEFAULT_CUBE_COUNT) / 2));
    const HELIX_RISE = 0.62;
    const HELIX_TWIST = 0.82;
    const placeHelix = (i, t, pos, quat) => {
      const strand = i % 2;
      const index = (i - strand) / 2;
      const u = (index + t * 0.55) % HELIX_STEPS;
      const a = u * HELIX_TWIST + strand * Math.PI + t * 0.3;
      const r = 2.05 + 0.14 * Math.sin(u * 0.9 - t * 2.2);
      pos.set(Math.cos(a) * r, (u - HELIX_STEPS / 2) * HELIX_RISE, Math.sin(a) * r);
      quat.setFromAxisAngle(Y_AXIS, -a);
      return Math.min(1, u / 1.3) * Math.min(1, (HELIX_STEPS - u) / 1.3);
    };

    const ringCount0 = activeCubeCount === 26 ? 7 : Math.max(1, Math.round(activeCubeCount * 0.27));
    const ringCount1 = activeCubeCount === 26 ? 9 : Math.max(1, Math.round(activeCubeCount * 0.35));
    const ringCount2 = Math.max(1, activeCubeCount - ringCount0 - ringCount1);
    const RINGS = [
      { start: 0, count: ringCount0, radius: 2.75, speed: 0.46 },
      { start: ringCount0, count: ringCount1, radius: 3.4, speed: 0.31 },
      { start: ringCount0 + ringCount1, count: ringCount2, radius: 4.05, speed: 0.22 },
    ];
    const ringOf = (i) => (i < ringCount0 ? 0 : i < ringCount0 + ringCount1 ? 1 : 2);
    const placeRing = (i, t, pos, quat) => {
      const k = ringOf(i);
      const ring = RINGS[k];
      const a = ((i - ring.start) / Math.max(1, ring.count)) * Math.PI * 2 + k * 0.7 + t * ring.speed;
      const r = ring.radius * (1 + 0.03 * Math.sin(t * 0.8 + k * 2));
      pos.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      quat.setFromAxisAngle(Y_AXIS, -a);
    };

    // --- 05 CYBER VORTEX --------------------------------------------------
    const placeVortex = (i, t, pos, quat) => {
      const n = Math.max(activeCubeCount, 1);
      const u = ((i / n) + t * 0.14) % 1;
      const r = 1.9 + u * 2.35;
      const a = u * Math.PI * 6 + t * 0.85 + i * 0.12;
      pos.set(Math.cos(a) * r, (u - 0.5) * 5.6, Math.sin(a) * r);
      quat.setFromAxisAngle(Y_AXIS, -a);
      return Math.min(1, u * 5.5) * Math.min(1, (1 - u) * 5.5);
    };

    // --- 06 CONSTELLATION HALO (Fibonacci sphere) -------------------------
    const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
    const placeConstellation = (i, t, pos, quat) => {
      const n = Math.max(activeCubeCount, 1);
      const y = 1 - (2 * (i + 0.5)) / n;
      const rXZ = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = GOLDEN_ANGLE * i + t * 0.34;
      const radius = 3.25 + 0.25 * Math.sin(t * 0.9 + i * 0.4);
      const px = Math.cos(theta) * rXZ * radius;
      const pz = Math.sin(theta) * rXZ * radius;
      const py = y * radius * 0.82;
      pos.set(px, py, pz);
      quat.setFromAxisAngle(Y_AXIS, theta);
    };

    // --- 07 HARMONIC RIBBON WAVE ------------------------------------------
    const placeWave = (i, t, pos, quat) => {
      const n = Math.max(activeCubeCount, 1);
      const a = (i / n) * Math.PI * 2 + t * 0.32;
      const r = 3.15 + 0.65 * Math.sin(a * 3 + t * 1.1);
      const y = 1.35 * Math.sin(a * 2 - t * 1.25);
      pos.set(Math.cos(a) * r, y, Math.sin(a) * r * 0.85);
      quat.setFromAxisAngle(Z_AXIS, Math.sin(a + t) * 0.45);
    };

    // --- 08 RADIAL PULSE CROWN --------------------------------------------
    const placeBurst = (i, t, pos, quat) => {
      const n = Math.max(activeCubeCount, 1);
      const band = i % 2;
      const a = (i / n) * Math.PI * 2 + t * (band === 0 ? 0.36 : -0.28);
      const r = 2.85 + 0.85 * Math.sin(t * 1.45 + (i % 4) * 0.65);
      const y = band === 0 ? Math.sin(a * 2) * 0.9 : -Math.cos(a * 2) * 0.9;
      pos.set(Math.cos(a) * r, y, Math.sin(a) * r);
      quat.setFromAxisAngle(Y_AXIS, -a);
    };

    const FORMATIONS = {
      dice: { extent: { w: 8.2, h: 5.6 }, dieScale: 1, cubeScale: 1, float: 1, aligned: false, die: "tumble", place: placeSwirl },
      grid: { extent: { w: 6.9, h: 6.4 }, dieScale: 0.78, cubeScale: 1.4, float: 0, aligned: true, die: "click", place: placeVoxel },
      helix: { extent: { w: 5.1, h: 8.4 }, dieScale: 0.74, cubeScale: 0.85, float: 0.2, aligned: true, die: "spindle", place: placeHelix },
      saturn: { extent: { w: 8.7, h: 5.0 }, dieScale: 1, cubeScale: 0.8, float: 0.15, aligned: true, die: "planet", place: placeRing },
      vortex: { extent: { w: 7.4, h: 6.4 }, dieScale: 0.9, cubeScale: 0.9, float: 0.2, aligned: true, die: "twister", place: placeVortex },
      constellation: { extent: { w: 8.4, h: 6.8 }, dieScale: 0.92, cubeScale: 0.86, float: 0.35, aligned: true, die: "orbit-tilt", place: placeConstellation },
      wave: { extent: { w: 8.4, h: 5.4 }, dieScale: 0.94, cubeScale: 0.88, float: 0.25, aligned: true, die: "surf", place: placeWave },
      burst: { extent: { w: 8.6, h: 5.8 }, dieScale: 0.92, cubeScale: 0.88, float: 0.15, aligned: true, die: "bounce", place: placeBurst },
    };

    const visitFormation =
      // Always the per-visit rotation (Admin → Theme → Small Cubes); a single
      // animation means only that one is ticked there
      pickVisitFormation(smallCfg.rotation);
    const formationKey = FORMATIONS[visitFormation] ? visitFormation : "dice";
    const formation = FORMATIONS[formationKey];
    // The big die always moves in its animation's own style (the voxel matrix
    // turns like a Rubik's cube, Saturn tilts like a planet, and so on)
    const effectiveDieMovement = formation.die;

    const scratchPos = new THREE.Vector3();
    const scratchVec = new THREE.Vector3();
    const scratchWorldAxis = new THREE.Vector3();
    const scratchCubeQuat = new THREE.Quaternion();
    const scratchQuatA = new THREE.Quaternion();
    const scratchQuatB = new THREE.Quaternion();
    const scratchQuatC = new THREE.Quaternion();
    const scratchQuatD = new THREE.Quaternion();
    const scratchRollStart = new THREE.Quaternion();
    const scratchTumbleQuat = new THREE.Quaternion();
    const scratchBlend = new THREE.Quaternion();
    const scratchEuler = new THREE.Euler();
    const ROLL_TUMBLE_AXIS = new THREE.Vector3(0.6, 1, 0.25).normalize();

    subCubes.forEach((cube, i) => {
      const u = cube.userData;
      placeSwirl(i, 0, u.from);
      u.from.multiplyScalar(3.4);
      u.from.y += Math.sin(i * 2.3) * 3;
      u.anchor.copy(u.from);
      cube.position.copy(u.anchor);
    });

    /* =========================================================================
       5. SECTION TRACKING
       ========================================================================= */
    let activeSectionId = "hero";

    function settleCubeGlow() {
      subCubes.forEach((cube) => {
        gsap.to(cube.material, {
          emissiveIntensity: cube.userData.restGlow,
          duration: 0.5,
          overwrite: "auto",
        });
      });
    }

    /* =========================================================================
       6. THE SCROLL PATH (Reads [data-die-stop] & [data-die-face])
       ========================================================================= */
    let path = [];
    let sections = [];
    let compactLayout = cachedW <= 1024;

    function buildPath() {
      const W = cachedW;
      const H = cachedH;
      compactLayout = W <= 1024;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - H);

      const topOf = (id) => {
        const el = document.getElementById(id);
        return el ? el.getBoundingClientRect().top + window.scrollY : null;
      };
      const centreOf = (selector) => {
        const el = document.querySelector(selector);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        if (r.width < 8 || r.height < 8) return null;
        return { x: r.left + r.width / 2, y: r.top + window.scrollY + r.height / 2 };
      };

      const keys = [];
      const add = (s, nx, ny, z, scale, opacity, ride) => {
        if (s === null || Number.isNaN(s)) return;
        keys.push({ s: clamp(s, 0, maxScroll), nx, ny, z, scale, opacity, ride });
      };
      const at = (id, lead) => {
        const t = topOf(id);
        return t === null ? null : t - lead * H;
      };
      const pin = (selector, where, z, scale, opacity, ride, fallback) => {
        const c = centreOf(selector);
        if (!c) {
          if (fallback) fallback();
          return;
        }
        const s = c.y - where * H;
        add(s, (c.x - W / 2) / (W / 2), -((c.y - s - H / 2) / (H / 2)), z, scale, opacity, ride);
      };
      const workStops = (place) => {
        const scroller = document.querySelector("#cases .work-scroller");
        const sticky = scroller ? scroller.querySelector(".work-sticky") : null;
        if (!sticky || getComputedStyle(sticky).position !== "sticky") return;
        const range = scroller.offsetHeight - sticky.offsetHeight;
        if (range < 60) return;
        const last = Math.max(1, scroller.querySelectorAll(".work-panel").length - 1);
        const top = scroller.getBoundingClientRect().top + window.scrollY;
        for (let k = 0; k <= last; k++) place(top + (range * k) / last, k);
      };

      if (layout === "article") {
        const closing = centreOf("#closing-stage");
        const lastRail = (closing ? closing.y - 0.5 * H : maxScroll) - 0.7 * H;
        const dynamicStops = Array.from(document.querySelectorAll("[data-die-stop]"));
        if (!compactLayout) {
          add(0, 0.5, 0.06, 0, 0.98, 1, 0.1);
          const customRailStops = dynamicStops.filter((el) => {
            const rail = el.dataset.dieRail;
            return rail === "left" || rail === "right";
          });
          if (customRailStops.some((el) => el.dataset.dieRail === "left")) {
            customRailStops.forEach((el, idx) => {
              if (idx === 0) return;
              const top = el.getBoundingClientRect().top + window.scrollY;
              const rail = el.dataset.dieRail;
              add(top - 0.2 * H, rail === "left" ? -0.52 : 0.48, 0.02, 0.2, 0.95, 1, 0.1);
            });
          } else {
            for (let k = 1; k * H < lastRail; k++) {
              const odd = k % 2 === 1;
              add(k * H, odd ? 0.54 : 0.47, odd ? -0.08 : 0.06, odd ? 0.4 : -0.2, odd ? 0.92 : 0.98, 1, 0.1);
            }
          }
          pin("#closing-stage", 0.5, 0.3, 0.95, 1, 0.6, () => add(maxScroll, 0.5, -0.1, 0.3, 0.95, 1, 0.3));
        } else {
          pin(".stage-slot--hero", 0.24, 0, 0.78, 1, 0.9, () => add(0, 0.5, 0.55, 0, 0.78, 1, 0.9));
          for (let k = 1; k * 0.9 * H < lastRail; k++) {
            add(k * 0.9 * H, 0.96, k % 2 ? -0.16 : 0.2, -0.7, 0.8, 0.36, 0.15);
          }
          pin("#closing-stage", 0.5, 0.2, 0.8, 1, 0.8, () => add(maxScroll, 0, -0.2, 0.2, 0.8, 0.9, 0.3));
        }
      } else if (!compactLayout) {
        const CANONICAL_RAILS = {
          hero: "right",
          about: "right",
          mission: "left",
          capabilities: "left",
          erp: "right",
          cases: "left",
          faq: "right",
          contact: "right",
        };
        const stops = Array.from(document.querySelectorAll("[data-die-stop]"));
        if (stops.length === 0) {
          add(0, 0.44, 0.02, 0, 1.0, 1, 0.1);
          add(at("about", 0.2), 0.47, 0.0, 0.2, 0.96, 1, 0.1);
          add(at("mission", 0.2), -0.52, -0.02, 0.6, 1.0, 1, 0.1);
          add(at("capabilities", 0.2), -0.56, 0.02, 0.4, 1.04, 1, 0.1);
          add(at("erp", 0.2), 0.48, 0.02, -0.2, 0.98, 1, 0.1);
          pin("#cases > .stage-slot", 0.5, -0.3, 0.82, 1, 0.4, () =>
            add(at("cases", 0.15), -0.56, -0.1, -0.3, 0.82, 1, 0.3)
          );
          const workStage = document.querySelector("#cases .work-stage");
          if (workStage && workStage.offsetWidth > 8) {
            workStops((s, k) => {
              const box = workStage.offsetParent ? workStage.offsetParent.getBoundingClientRect() : { left: 0 };
              const cx = box.left + workStage.offsetLeft + workStage.offsetWidth / 2;
              const cy = workStage.offsetTop + workStage.offsetHeight / 2;
              const fit = clamp(workStage.offsetHeight / 540, 0.64, 0.86);
              const odd = k % 2 === 1;
              add(s, (cx - W / 2) / (W / 2) + (odd ? -0.05 : 0.02), -((cy - H / 2) / (H / 2)) + (odd ? -0.06 : 0.03), odd ? 0.35 : 0, fit * (odd ? 0.95 : 1), 1, 0.03);
            });
          }
          add(at("faq", 0.2), 0.5, 0.0, 0.1, 0.94, 1, 0.1);
          add(at("contact", 0.1), -0.52, -0.84, 0.1, 0.86, 1, 0.2);
        } else {
          stops.forEach((el, idx) => {
            const id = el.dataset.sectionId || el.id;
            const rail = el.dataset.dieRail || "right";
            if (rail === "none") return;
            const top = el.getBoundingClientRect().top + window.scrollY;
            const isDefaultSide = CANONICAL_RAILS[id] === rail;

            if (id === "hero" && idx === 0 && isDefaultSide) {
              add(0, 0.44, 0.02, 0, 1.0, 1, 0.1);
            } else if (id === "about" && isDefaultSide) {
              add(top - 0.2 * H, 0.47, 0.0, 0.2, 0.96, 1, 0.1);
            } else if (id === "mission" && isDefaultSide) {
              add(top - 0.2 * H, -0.52, -0.02, 0.6, 1.0, 1, 0.1);
            } else if (id === "capabilities" && isDefaultSide) {
              add(top - 0.2 * H, -0.56, 0.02, 0.4, 1.04, 1, 0.1);
            } else if (id === "erp" && isDefaultSide) {
              add(top - 0.2 * H, 0.48, 0.02, -0.2, 0.98, 1, 0.1);
            } else if (id === "cases") {
              pin("#cases > .stage-slot", 0.5, -0.3, 0.82, 1, 0.4, () =>
                add(top - 0.15 * H, rail === "left" ? -0.56 : 0.48, -0.1, -0.3, 0.82, 1, 0.3)
              );
              const workStage = document.querySelector("#cases .work-stage");
              if (workStage && workStage.offsetWidth > 8) {
                workStops((s, k) => {
                  const box = workStage.offsetParent ? workStage.offsetParent.getBoundingClientRect() : { left: 0 };
                  const cx = box.left + workStage.offsetLeft + workStage.offsetWidth / 2;
                  const cy = workStage.offsetTop + workStage.offsetHeight / 2;
                  const fit = clamp(workStage.offsetHeight / 540, 0.64, 0.86);
                  const odd = k % 2 === 1;
                  add(s, (cx - W / 2) / (W / 2) + (odd ? -0.05 : 0.02), -((cy - H / 2) / (H / 2)) + (odd ? -0.06 : 0.03), odd ? 0.35 : 0, fit * (odd ? 0.95 : 1), 1, 0.03);
                });
              }
            } else if (id === "faq" && isDefaultSide) {
              add(top - 0.2 * H, 0.5, 0.0, 0.1, 0.94, 1, 0.1);
            } else if (id === "contact" && isDefaultSide) {
              add(top - 0.1 * H, -0.52, -0.84, 0.1, 0.86, 1, 0.2);
            } else {
              const nx = rail === "left" ? -0.52 : 0.48;
              add(idx === 0 ? 0 : top - 0.2 * H, nx, 0.0, 0.2, 0.96, 1, 0.1);
            }
          });
        }
        pin("#closing-stage", 0.5, 0.3, 0.95, 1, 0.6, () => add(maxScroll, 0, -0.1, 0.3, 0.95, 1, 0.3));
      } else {
        pin(".stage-slot--hero", 0.24, 0, 0.78, 1, 0.9, () => add(0, 0.5, 0.55, 0, 0.78, 1, 0.9));
        const stops = Array.from(document.querySelectorAll("[data-die-stop]"));
        if (stops.length === 0) {
          [
            ["about", 1],
            ["mission", -1],
            ["capabilities", 1],
            ["erp", -1],
            ["cases", 1],
            ["faq", 1],
            ["contact", -1],
          ].forEach(([id, side]) => {
            add(at(id, 0.36), side * 0.4, 0.42, 0.3, 0.86, 0.9, 0.3);
            add(at(id, -0.3), side * 0.96, -0.12, -0.7, 0.8, 0.36, 0.15);
          });
        } else {
          stops.forEach((el, idx) => {
            const id = el.dataset.sectionId || el.id;
            const rail = el.dataset.dieRail || "right";
            if (idx === 0 && id === "hero") return;
            if (rail === "none") return;
            const top = el.getBoundingClientRect().top + window.scrollY;
            const side = rail === "left" ? -1 : 1;
            add(top - 0.36 * H, side * 0.4, 0.42, 0.3, 0.86, 0.9, 0.3);
            add(top + 0.3 * H, side * 0.96, -0.12, -0.7, 0.8, 0.36, 0.15);
          });
        }
        workStops((s, k) => add(s, 0.95, k % 2 ? 0.22 : -0.16, -0.7, 0.8, 0.4, 0.04));
        pin("#closing-stage", 0.5, 0.2, 0.8, 1, 0.8, () => add(maxScroll, 0, -0.2, 0.2, 0.8, 0.9, 0.3));
      }

      keys.sort((a, b) => a.s - b.s);
      for (let i = 1; i < keys.length; i++) {
        if (keys[i].s < keys[i - 1].s + 60) keys[i].s = keys[i - 1].s + 60;
      }
      path = keys;

      const dynamicSections = Array.from(document.querySelectorAll("[data-die-stop]"))
        .map((el) => ({
          id: el.dataset.sectionId || el.id,
          top: el.getBoundingClientRect().top + window.scrollY,
          dieFace: el.dataset.dieFace !== undefined && el.dataset.dieFace !== "" ? Number(el.dataset.dieFace) : null,
        }))
        .filter((entry) => entry.id && !Number.isNaN(entry.top));

      sections = dynamicSections.length
        ? dynamicSections
        : ["hero", "about", "mission", "capabilities", "erp", "cases", "faq", "contact"]
            .map((id) => ({ id, top: topOf(id), dieFace: null }))
            .filter((entry) => entry.top !== null);
    }

    const sample = { nx: 0.44, ny: 0, z: 0, scale: 1, opacity: 1 };

    function evalPath(s) {
      const n = path.length;
      if (n === 0) return;
      let i = 0;
      while (i < n - 2 && s >= path[i + 1].s) i++;
      const a = path[i];
      const b = path[Math.min(i + 1, n - 1)];
      const before = path[Math.max(i - 1, 0)];
      const after = path[Math.min(i + 2, n - 1)];
      const t = clamp((s - a.s) / Math.max(b.s - a.s, 1), 0, 1);
      const e = smoother(t);

      sample.nx = cardinal(before.nx, a.nx, b.nx, after.nx, e);
      sample.ny = cardinal(before.ny, a.ny, b.ny, after.ny, e);
      sample.ny += lerp(a.ride * (s - a.s), b.ride * (s - b.s), e) / (cachedH / 2);

      const arc = Math.sin(Math.PI * e);
      const reach = Math.min(Math.hypot(b.nx - a.nx, b.ny - a.ny), 1.2);
      sample.z = lerp(a.z, b.z, e) - arc * reach * 1.5;
      sample.ny += arc * reach * 0.12 * (i % 2 ? -1 : 1);
      sample.scale = lerp(a.scale, b.scale, e);
      sample.opacity = lerp(a.opacity, b.opacity, e);
    }

    const groupInverse = () => scratchQuatB.copy(cluster.quaternion).invert();
    const DRIFT_AXIS = new THREE.Vector3(0.25, 0.85, 0.18).normalize();
    const targetGroupQuat = new THREE.Quaternion();

    const pose = { x: 0, y: 0, z: 0, scale: 1, opacity: 1 };
    let poseReady = false;
    let smoothScroll = window.scrollY;
    let lastRawScroll = window.scrollY;
    let appliedOpacity = -1;

    const holdDuration = clamp(Number(bigCfg.holdMs ?? 2600), 400, 8000);
    const bigSpeed = clamp(Number(bigCfg.speed ?? 1), 0, 4);
    const scrollFollowMult = clamp(Number(bigCfg.scrollFollowSpeed ?? 1), 0.1, 3);
    const bigScaleMult = clamp(Number(bigCfg.scale ?? 1), 0.5, 1.6);
    const smallSpeed = clamp(Number(smallCfg.speed ?? 1), 0, 4);
    const smallSpinMult = clamp(Number(smallCfg.spinSpeed ?? 1), 0, 4);
    const smallFloatMult = clamp(Number(smallCfg.floatIntensity ?? 1), 0, 2.5);
    const smallScaleMult = clamp(Number(smallCfg.scale ?? 1), 0.4, 1.8);

    let dieMode = "hold";
    let holdUntil = performance.now() + holdDuration;
    let dieScaleNow = 0.05;

    function updatePose(f) {
      if (path.length === 0) return;
      const H = cachedH;

      const raw = window.scrollY;
      const speed = Math.abs(raw - lastRawScroll) / Math.max(f, 0.01);
      lastRawScroll = raw;
      energy += (clamp(speed / 55, 0, 1) - energy) * ease(0.08, f);

      smoothScroll += (raw - smoothScroll) * ease(clamp(0.14 * scrollFollowMult, 0.02, 0.48), f);
      evalPath(smoothScroll);

      const centre = raw + H / 2;
      let current = activeSectionId;
      let currentSectionEntry = null;
      for (let i = 0; i < sections.length; i++) {
        if (centre >= sections[i].top) {
          current = sections[i].id;
          currentSectionEntry = sections[i];
        }
      }
      if (current !== activeSectionId) {
        activeSectionId = current;
        settleCubeGlow();
        if (
          bigCfg.visible &&
          currentSectionEntry &&
          typeof currentSectionEntry.dieFace === "number" &&
          currentSectionEntry.dieFace >= 0 &&
          currentSectionEntry.dieFace <= 5 &&
          dieMode !== "drag"
        ) {
          rollMainDieToFace(currentSectionEntry.dieFace);
        }
      }

      const halfH = VIEW_HEIGHT / 2;
      const halfW = halfH * (cachedW / H);
      const tx = sample.nx * halfW;
      const ty = sample.ny * halfH;
      const ts = clamp(sample.scale, MIN_SCALE, MAX_SCALE);

      if (!poseReady) {
        pose.x = tx;
        pose.y = ty;
        pose.z = sample.z;
        pose.scale = ts;
        pose.opacity = sample.opacity;
        poseReady = true;
      }

      const k = ease(clamp(0.1 * scrollFollowMult, 0.02, 0.4), f);
      const prevX = pose.x;
      const prevY = pose.y;
      pose.x += (tx - pose.x) * k;
      pose.y += (ty - pose.y) * k;
      pose.z += (sample.z - pose.z) * k;
      pose.scale += (ts - pose.scale) * k;
      pose.opacity += (sample.opacity - pose.opacity) * k;
      cluster.position.set(pose.x, pose.y, pose.z);
      cluster.scale.setScalar(pose.scale);

      if (Math.abs(pose.opacity - appliedOpacity) > 0.01) {
        appliedOpacity = pose.opacity;
        canvas.style.opacity = pose.opacity.toFixed(2);
      }

      const turns = smoothScroll / H;
      let follow = 0.1;
      if (effectiveDieMovement === "click") {
        scratchEuler.set(0.5, Math.PI / 4 + Math.round(turns * 2) * (Math.PI / 2), 0, "XYZ");
        targetGroupQuat.setFromEuler(scratchEuler);
        follow = 0.16;
      } else if (effectiveDieMovement === "spindle" || effectiveDieMovement === "twister") {
        scratchEuler.set(0.12, turns * 3.0, 0.22 * Math.sin(turns * 1.4), "ZXY");
        targetGroupQuat.setFromEuler(scratchEuler);
      } else if (effectiveDieMovement === "planet" || effectiveDieMovement === "surf") {
        const tilt = 0.44 + 0.13 * Math.sin(turns * 1.2);
        const wobble = motionTime * 0.22;
        targetGroupQuat
          .setFromAxisAngle(X_AXIS, 0.18)
          .multiply(scratchQuatC.setFromAxisAngle(Y_AXIS, wobble))
          .multiply(scratchQuatD.setFromAxisAngle(X_AXIS, tilt))
          .multiply(scratchQuatC.setFromAxisAngle(Y_AXIS, -wobble + turns * 0.8));
      } else if (effectiveDieMovement === "static-face" || effectiveDieMovement === "float") {
        scratchEuler.set(0, turns * 0.35 * bigSpeed, 0, "XYZ");
        targetGroupQuat.setFromEuler(scratchEuler);
      } else {
        scratchEuler.set(turns * 2.1, turns * 2.65, turns * 0.84, "XYZ");
        targetGroupQuat.setFromEuler(scratchEuler);
      }
      cluster.quaternion.slerp(targetGroupQuat, ease(follow, f));

      if (dieMode === "spin" && effectiveDieMovement === "tumble" && bigSpeed > 0) {
        const radius = Math.max(1.325 * pose.scale * dieScaleNow, 0.05);
        const rollZ = clamp(-(pose.x - prevX) / radius, -0.3, 0.3) * bigSpeed;
        const rollX = clamp((pose.y - prevY) / radius, -0.3, 0.3) * bigSpeed;
        if (Math.abs(rollZ) > 0.0005) {
          mainDie.rotateOnWorldAxis(scratchVec.copy(Z_AXIS).applyQuaternion(groupInverse()), rollZ);
        }
        if (Math.abs(rollX) > 0.0005) {
          mainDie.rotateOnWorldAxis(scratchVec.copy(X_AXIS).applyQuaternion(groupInverse()), rollX);
        }
      }
    }

    /* =========================================================================
       7. THE BIG DIE'S OWN MOTION
       ========================================================================= */
    const faceQuats = faceRotations.map((r) =>
      new THREE.Quaternion().setFromEuler(new THREE.Euler(r.x, r.y, 0))
    );
    const restQuat = faceQuats[0].clone();
    const setDieWorldQuat = (q) => mainDie.quaternion.copy(groupInverse()).multiply(q);
    setDieWorldQuat(restQuat);

    let currentFaceIndex = 0;
    let spinSpeed = 0;
    let coastSpeed = 0;
    let spindleAngle = 0;
    let planetAngle = 0;
    const coastAxis = new THREE.Vector3(0, 1, 0);
    const faceTween = { t: 0 };
    const modeQuat = new THREE.Quaternion();

    function rollMainDieToFace(faceIndex, opts = {}) {
      const tumble = Boolean(opts.tumble);
      currentFaceIndex = faceIndex % faceRotations.length;
      const targetQuat = faceQuats[currentFaceIndex];
      mainDie.getWorldQuaternion(scratchRollStart);

      dieMode = "roll";
      gsap.killTweensOf(faceTween);
      faceTween.t = 0;

      gsap.to(faceTween, {
        t: 1,
        duration: tumble ? 1.5 : 1.05,
        ease: "power3.out",
        onUpdate: () => {
          scratchBlend.copy(scratchRollStart).slerp(targetQuat, faceTween.t);
          if (tumble) {
            scratchTumbleQuat.setFromAxisAngle(ROLL_TUMBLE_AXIS, (1 - faceTween.t) * Math.PI * 4);
            scratchBlend.multiply(scratchTumbleQuat);
          }
          setDieWorldQuat(scratchBlend);
        },
        onComplete: () => {
          restQuat.copy(targetQuat);
          dieMode = "hold";
          holdUntil = performance.now() + holdDuration;
          if (tumble && navigator.vibrate && navigator.userActivation?.hasBeenActive) {
            navigator.vibrate([10, 40, 18]);
          }
        },
      });

      if (tumble) {
        gsap.killTweensOf(mainDie.position);
        gsap.fromTo(
          mainDie.position,
          { y: 0 },
          { y: 0.55, duration: 0.42, ease: "power2.out", yoyo: true, repeat: 1 }
        );
      }

      if (onReadoutChange) onReadoutChange(activeReadoutLabel(currentFaceIndex));
    }

    function landOnNearestFace() {
      const world = mainDie.getWorldQuaternion(scratchQuatA);
      let best = 0;
      let bestAngle = Infinity;
      faceQuats.forEach((q, i) => {
        const angle = world.angleTo(q);
        if (angle < bestAngle) {
          bestAngle = angle;
          best = i;
        }
      });
      rollMainDieToFace(best);
    }

    function rippleCubes(peak, wave) {
      subCubes.forEach((cube, idx) => {
        gsap.to(cube.material, {
          emissiveIntensity: peak,
          duration: 0.22,
          delay: (idx % wave) * 0.02,
          yoyo: true,
          repeat: 1,
        });
        if (!formation.aligned) {
          const u = cube.userData;
          u.spinAxis.copy(Y_AXIS);
          u.spinSpeed = 0.16 * smallSpinMult;
        }
      });
    }

    function rollRandom() {
      rippleCubes(1.1, 6);
      rollMainDieToFace(Math.floor(Math.random() * 6), { tumble: true });
    }

    function updateDie(f, now, dt) {
      if (!bigCfg.visible) return;

      const wanted = clamp(
        formation.dieScale * bigScaleMult,
        MIN_SCALE / Math.max(pose.scale, MIN_SCALE),
        MAX_SCALE / Math.max(pose.scale, MIN_SCALE)
      );
      dieScaleNow += (wanted - dieScaleNow) * ease(0.07, f);
      mainDie.scale.setScalar(dieScaleNow);

      spindleAngle += dt * bigSpeed * (1.5 + 3.5 * energy);
      planetAngle += dt * bigSpeed * 0.55 * (1 + energy);

      if (dieMode === "roll" || dieMode === "drag") return;

      if (effectiveDieMovement === "static-face") {
        const sway = bigSpeed * 0.05;
        scratchEuler.set(Math.sin(now * 0.001) * sway, Math.sin(now * 0.0007) * sway * 1.4, 0, "XYZ");
        scratchQuatA.copy(restQuat).multiply(scratchQuatC.setFromEuler(scratchEuler));
        setDieWorldQuat(scratchQuatA);
        return;
      }

      if (effectiveDieMovement === "float") {
        mainDie.position.y = Math.sin(now * 0.0018 * Math.max(0.2, bigSpeed)) * 0.18;
        scratchEuler.set(
          Math.sin(now * 0.0011 * Math.max(0.2, bigSpeed)) * 0.16,
          Math.cos(now * 0.0008 * Math.max(0.2, bigSpeed)) * 0.22,
          0,
          "XYZ"
        );
        scratchQuatA.copy(restQuat).multiply(scratchQuatC.setFromEuler(scratchEuler));
        setDieWorldQuat(scratchQuatA);
        return;
      }

      if (dieMode === "hold") {
        scratchEuler.set(
          Math.sin(now * 0.0011) * 0.08 * Math.min(bigSpeed, 2),
          Math.sin(now * 0.0008) * 0.12 * Math.min(bigSpeed, 2),
          0,
          "XYZ"
        );
        scratchQuatA.copy(restQuat).multiply(scratchQuatC.setFromEuler(scratchEuler));
        setDieWorldQuat(scratchQuatA);
        if (now > holdUntil && bigSpeed > 0.01) {
          dieMode = "spin";
          spinSpeed = 0;
        }
        return;
      }

      if (dieMode === "coast") {
        coastSpeed *= Math.pow(0.952, f);
        mainDie.rotateOnWorldAxis(
          scratchVec.copy(coastAxis).applyQuaternion(groupInverse()),
          coastSpeed * f
        );
        if (coastSpeed < 0.006) landOnNearestFace();
        return;
      }

      if (effectiveDieMovement === "tumble") {
        spinSpeed += (AMBIENT_SPIN * bigSpeed * (1 + 2.5 * energy) - spinSpeed) * ease(0.03, f);
        mainDie.rotateOnWorldAxis(DRIFT_AXIS, spinSpeed * f);
        return;
      }

      if (effectiveDieMovement === "click") {
        modeQuat.copy(dieGridQuat);
        if (turn.active) {
          const dir = turn.layer === 0 ? 1 : -1;
          modeQuat.premultiply(scratchQuatC.setFromAxisAngle(AXES[turn.axis], turn.angle * dir));
        }
      } else if (effectiveDieMovement === "spindle") {
        modeQuat.setFromAxisAngle(Y_AXIS, spindleAngle);
      } else if (effectiveDieMovement === "bounce") {
        const pulse = 1 + 0.08 * Math.sin(now * 0.003 * Math.max(0.25, bigSpeed));
        mainDie.scale.setScalar(dieScaleNow * pulse);
        mainDie.position.y = Math.sin(now * 0.0025 * Math.max(0.25, bigSpeed)) * 0.24;
        modeQuat
          .setFromAxisAngle(X_AXIS, Math.sin(now * 0.0014) * 0.35)
          .multiply(scratchQuatC.setFromAxisAngle(Y_AXIS, spindleAngle * 0.65));
      } else if (effectiveDieMovement === "twister") {
        // Tornado core: a fast upright spin whose axis circles in a cone
        const coneTilt = 0.32 + 0.1 * energy;
        modeQuat
          .setFromAxisAngle(Y_AXIS, planetAngle * 2.2)
          .multiply(scratchQuatC.setFromAxisAngle(X_AXIS, coneTilt))
          .multiply(scratchQuatD.setFromAxisAngle(Y_AXIS, spindleAngle * 1.8));
      } else if (effectiveDieMovement === "surf") {
        // Riding the ribbon: rolls and pitches with the wave and bobs on it
        const swell = now * 0.0011 * Math.max(0.25, bigSpeed);
        mainDie.position.y = Math.sin(swell * 1.25) * 0.22;
        modeQuat
          .setFromAxisAngle(Z_AXIS, 0.3 * Math.sin(swell))
          .multiply(scratchQuatC.setFromAxisAngle(X_AXIS, 0.24 * Math.sin(swell * 0.8 + 1.1)))
          .multiply(scratchQuatD.setFromAxisAngle(Y_AXIS, planetAngle * 0.7));
      } else if (effectiveDieMovement === "orbit-tilt") {
        modeQuat
          .setFromAxisAngle(Z_AXIS, 0.28 * Math.sin(now * 0.001 * Math.max(0.25, bigSpeed)))
          .multiply(scratchQuatC.setFromAxisAngle(Y_AXIS, planetAngle * 1.4))
          .multiply(scratchQuatD.setFromAxisAngle(X_AXIS, spindleAngle * 0.55));
      } else {
        modeQuat
          .setFromAxisAngle(Z_AXIS, 0.12)
          .multiply(scratchQuatC.setFromAxisAngle(Y_AXIS, planetAngle));
      }
      mainDie.quaternion.slerp(modeQuat, ease(0.16, f));
    }

    function updateCubes(f, now) {
      if (subCubes.length === 0) return;
      if (formationKey === "grid") updateVoxelTurns(motionTime);

      const alignEase = ease(0.14, f);
      const sizeEase = ease(0.1, f);
      const deflectDecay = Math.pow(0.92, f);
      const bob = formation.float * smallFloatMult;
      const tumbleBoost = (1 + 3 * energy) * smallSpinMult;

      for (let i = 0; i < subCubes.length; i++) {
        const cube = subCubes[i];
        const u = cube.userData;
        const placeScale = formation.place(i, motionTime, scratchPos, scratchCubeQuat);

        if (u.transStart) {
          const p = (now - u.transStart) / u.transDur;
          if (p >= 1) {
            u.transStart = 0;
            u.anchor.copy(scratchPos);
          } else if (p <= 0) {
            u.anchor.copy(u.from);
          } else {
            u.anchor.copy(u.from).lerp(scratchPos, 1 - Math.pow(1 - p, 3));
          }
        } else {
          u.anchor.copy(scratchPos);
        }

        if (u.spinSpeed > 0.0004) {
          cube.rotateOnWorldAxis(
            scratchVec.copy(u.spinAxis).applyQuaternion(groupInverse()),
            u.spinSpeed * f
          );
          u.spinSpeed *= Math.pow(0.956, f);
        } else if (formation.aligned) {
          cube.quaternion.slerp(scratchCubeQuat, alignEase);
        } else {
          cube.rotation.x += u.rotSpeed.x * f * tumbleBoost;
          cube.rotation.y += u.rotSpeed.y * f * tumbleBoost;
        }

        if (u.deflectX || u.deflectY) {
          u.deflectX *= deflectDecay;
          u.deflectY *= deflectDecay;
          if (Math.abs(u.deflectX) < 0.0005) u.deflectX = 0;
          if (Math.abs(u.deflectY) < 0.0005) u.deflectY = 0;
        }

        const tNow = now * 0.001;
        cube.position.set(
          u.anchor.x + Math.cos(tNow * 0.83 + u.phase) * 0.045 * bob + u.deflectX,
          u.anchor.y + Math.sin(tNow * 1.12 + u.phase) * 0.08 * bob + u.deflectY,
          u.anchor.z + Math.sin(tNow * 0.76 + u.phase * 1.2) * 0.045 * bob
        );

        const wanted =
          formation.cubeScale *
          smallScaleMult *
          u.emphasis *
          (placeScale === undefined ? 1 : placeScale);
        const size =
          wanted < cube.scale.x && placeScale !== undefined
            ? wanted
            : cube.scale.x + (wanted - cube.scale.x) * sizeEase;
        cube.scale.setScalar(Math.max(size, 0.0001));
      }
    }

    /* =========================================================================
       8. SHADOW AND LIVE FACE TICK (BLIT-ONLY OPTIMIZATION)
       ========================================================================= */
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const shadowCtx = shadowCanvas.getContext("2d");
    const shadowGrad = shadowCtx.createRadialGradient(64, 64, 4, 64, 64, 64);
    shadowGrad.addColorStop(0, "rgba(255,255,255,1)");
    shadowGrad.addColorStop(1, "rgba(255,255,255,0)");
    shadowCtx.fillStyle = shadowGrad;
    shadowCtx.fillRect(0, 0, 128, 128);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(shadowCanvas),
      color: 0x090a0f,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      toneMapped: false,
    });
    const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
    shadowMesh.renderOrder = -1;
    shadowMesh.visible = Boolean(bigCfg.visible || activeCubeCount > 0);
    scene.add(shadowMesh);
    let shadowW = 8.2;
    let shadowDrop = 3.3;

    let targetShadowColor = new THREE.Color(0x090a0f);

    function updateShadow(f) {
      if (!shadowMesh.visible) return;
      const dark = document.body.classList.contains("dark-chapter");
      shadowMat.color.lerp(targetShadowColor, ease(0.08, f));
      shadowMat.opacity = dark ? 0.26 : 0.2;
      const k = ease(0.08, f);
      shadowW += (formation.extent.w - shadowW) * k;
      shadowDrop += (formation.extent.h / 2 + 0.5 - shadowDrop) * k;
      shadowMesh.position.set(pose.x, pose.y - shadowDrop * pose.scale, pose.z - 2);
      shadowMesh.scale.set(shadowW * pose.scale, 2.1 * pose.scale, 1);
    }

    const FACE_NORMALS = [
      new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0),
      new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1),
    ];
    const liveFaces = Boolean(effectiveQuality.liveFace && bigCfg.visible && bigCfg.showLiveBars);
    let lastLivePaint = 0;

    function updateLiveFace(now) {
      if (!liveFaces || now - lastLivePaint < 110 || faceControllers.length < 6) return;
      lastLivePaint = now;
      const world = mainDie.getWorldQuaternion(scratchQuatA);
      let front = 0;
      let bestZ = -Infinity;
      for (let i = 0; i < FACE_NORMALS.length; i++) {
        const z = scratchVec.copy(FACE_NORMALS[i]).applyQuaternion(world).z;
        if (z > bestZ) {
          bestZ = z;
          front = i;
        }
      }
      faceControllers[front].tickBars(now * 0.001);
    }

    /* =========================================================================
       9. PARTICLES AND THEME SYNC
       ========================================================================= */
    const particleCount = clamp(effectiveQuality.particles, 0, 300);
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(Math.max(particleCount, 1) * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      particlePositions[i] = (Math.random() - 0.5) * 26;
      particlePositions[i + 1] = (Math.random() - 0.5) * 22;
      particlePositions[i + 2] = (Math.random() - 0.5) * 16;
    }
    particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    const initialCssParticle = rootStyle.getPropertyValue("--webgl-particle").trim() || "#1E3AFF";
    const initialCssShadow = rootStyle.getPropertyValue("--webgl-shadow").trim() || "#090A0F";
    const particleMat = new THREE.PointsMaterial({
      color: new THREE.Color(initialCssParticle),
      size: 0.065,
      transparent: true,
      opacity: particleCount > 0 ? 0.5 : 0,
      blending: THREE.AdditiveBlending,
    });
    const particleSystem = new THREE.Points(particleGeo, particleMat);
    particleSystem.visible = particleCount > 0;
    scene.add(particleSystem);

    const targetParticleColor = new THREE.Color(initialCssParticle);
    targetShadowColor.set(initialCssShadow);

    const onThemeChange = (e) => {
      const detail = e?.detail || {};
      if (detail.particleColor) {
        try {
          targetParticleColor.set(detail.particleColor);
        } catch {
          // Ignore invalid color string
        }
      }
      if (detail.shadowTint) {
        try {
          targetShadowColor.set(detail.shadowTint);
        } catch {
          // Ignore invalid color string
        }
      }
    };
    window.addEventListener("zevo:themechange", onThemeChange);

    /* =========================================================================
       10. PUBLIC API
       ========================================================================= */
    if (stageRef) {
      stageRef.current = {
        rollToFace: rollMainDieToFace,
        rollRandom,
      };
    }

    const debugMode = new URLSearchParams(window.location.search).has("debug");
    if (debugMode) {
      window.__zevoStage = {
        state: () => {
          const p = scratchVec.copy(cluster.position).project(camera);
          return {
            x: Math.round(((p.x + 1) / 2) * cachedW),
            y: Math.round(((1 - p.y) / 2) * cachedH),
            ratio: Number(((pose.scale * mainDie.scale.x * 13) / (13 - pose.z)).toFixed(3)),
            clusterScale: Number(pose.scale.toFixed(3)),
            opacity: Number(pose.opacity.toFixed(2)),
            formation: formationKey,
            layout,
            section: activeSectionId,
            dieMode,
            pixelRatio: renderer.getPixelRatio(),
            smallCubeCount: subCubes.length,
            beganAt,
            settled: beganAt > 0 && subCubes.every((cube) => !cube.userData.transStart),
          };
        },
        path: () =>
          path.map((k) => ({
            s: Math.round(k.s),
            nx: Number(k.nx.toFixed(2)),
            ny: Number(k.ny.toFixed(2)),
            scale: k.scale,
            opacity: k.opacity,
          })),
        roll: (faceIndex) => rollMainDieToFace(faceIndex, { tumble: true }),
      };
    }

    /* =========================================================================
       11. POINTER INTERACTION (Respects bigCfg.interactive)
       ========================================================================= */
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2(-9999, -9999);
    const interactiveTargets = [...(bigCfg.visible ? [mainDie] : []), ...subCubes];
    let hoveredObject = null;
    let activeDragObject = null;
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let dragStartTime = 0;
    let lastMoveTime = 0;
    let totalDragDist = 0;
    let dragSpeed = 0;

    function resolveInteractiveTarget(hitObj) {
      if (!hitObj) return null;
      if (bigCfg.visible && (hitObj === mainDie || hitObj === mainCage || hitObj.parent === mainDie)) {
        return mainDie;
      }
      for (let i = 0; i < subCubes.length; i++) {
        if (hitObj === subCubes[i] || hitObj.parent === subCubes[i]) return subCubes[i];
      }
      return null;
    }

    function pick(e) {
      if (!bigCfg.interactive || interactiveTargets.length === 0) return null;
      pointerNDC.x = (e.clientX / cachedW) * 2 - 1;
      pointerNDC.y = -(e.clientY / cachedH) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(interactiveTargets, true);
      return hits.length > 0 ? resolveInteractiveTarget(hits[0].object) : null;
    }

    const cursorRing = document.getElementById("cursorRing");
    const cursorText = document.getElementById("cursorText");

    function setHovered(target) {
      if (hoveredObject === target) return;

      if (hoveredObject && hoveredObject !== mainDie) {
        gsap.to(hoveredObject.material, {
          emissiveIntensity: hoveredObject.userData.restGlow,
          duration: 0.3,
          ease: "power2.out",
          overwrite: "auto",
        });
      } else if (hoveredObject === mainDie) {
        gsap.to(mainCage.material, { opacity: cageOpacityBase, duration: 0.3, overwrite: "auto" });
      }

      hoveredObject = target;

      if (!target) {
        if (cursorRing && !isDragging) {
          cursorRing.classList.remove("has-label", "mode-drag", "mode-explore");
          if (cursorText) cursorText.textContent = "";
        }
        return;
      }

      if (target === mainDie) {
        gsap.to(mainCage.material, { opacity: Math.min(1, cageOpacityBase + 0.4), duration: 0.25, overwrite: "auto" });
        if (cursorRing) {
          cursorRing.classList.add("has-label", "mode-drag");
          cursorRing.classList.remove("mode-explore");
          if (cursorText) cursorText.textContent = "ROTATE";
        }
      } else {
        gsap.to(target.material, {
          emissiveIntensity: 1.2,
          duration: 0.22,
          ease: "power2.out",
          overwrite: "auto",
        });
        if (cursorRing) {
          cursorRing.classList.add("has-label", "mode-explore");
          cursorRing.classList.remove("mode-drag");
          if (cursorText) cursorText.textContent = `SATELLITE // ${target.userData.name}`;
        }
      }
    }

    function onPointerDown(e) {
      if (!bigCfg.interactive) return;
      const hitTarget = pick(e);
      if (e.pointerType === "touch" && !hitTarget) return;

      prevX = e.clientX;
      prevY = e.clientY;
      dragStartTime = performance.now();
      lastMoveTime = dragStartTime;
      totalDragDist = 0;
      dragSpeed = 0;

      activeDragObject = hitTarget || (bigCfg.visible ? mainDie : subCubes[0] || null);
      if (!activeDragObject) return;
      isDragging = true;
      if (activeDragObject === mainDie) {
        gsap.killTweensOf(faceTween);
        dieMode = "drag";
      }
      requestMotionAccess();

      if (cursorRing) {
        cursorRing.classList.add("has-label", "mode-drag");
        if (cursorText) {
          cursorText.textContent = activeDragObject === mainDie ? "SPINNING DIE" : "SPIN SATELLITE";
        }
      }
    }

    function onPointerMove(e) {
      if (isDragging && activeDragObject) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        const stepDist = Math.hypot(dx, dy);
        totalDragDist += stepDist;

        if (stepDist > 0.05) {
          scratchWorldAxis.set(dy, dx, 0).normalize().transformDirection(camera.matrixWorld);
          const sensitivity = activeDragObject === mainDie ? 0.0075 : 0.0135;
          const rawAngle = stepDist * sensitivity;

          activeDragObject.rotateOnWorldAxis(
            scratchVec.copy(scratchWorldAxis).applyQuaternion(groupInverse()),
            rawAngle
          );

          const moveNow = performance.now();
          const eventFrames = Math.min(Math.max((moveNow - lastMoveTime) / FRAME_MS, 0.25), 4);
          lastMoveTime = moveNow;
          const angle = rawAngle / eventFrames;

          if (activeDragObject === mainDie) {
            coastAxis.copy(scratchWorldAxis);
            dragSpeed = lerp(dragSpeed, angle, 0.65);
          } else {
            const u = activeDragObject.userData;
            u.spinAxis.copy(scratchWorldAxis);
            u.spinSpeed = Math.min(0.14, u.spinSpeed * 0.35 + angle * 1.5);
            u.deflectX = clamp(u.deflectX + dx * 0.0035, -0.9, 0.9);
            u.deflectY = clamp(u.deflectY - dy * 0.0035, -0.9, 0.9);
          }
        }

        prevX = e.clientX;
        prevY = e.clientY;
        return;
      }

      setHovered(pick(e));
    }

    function onPointerUp() {
      if (!isDragging) return;
      isDragging = false;
      const elapsed = performance.now() - dragStartTime;
      const tapped = totalDragDist < 7 && elapsed < 320;

      if (activeDragObject === mainDie) {
        if (tapped) {
          rippleCubes(1.0, 8);
          rollMainDieToFace((currentFaceIndex + 1) % 6, { tumble: true });
        } else {
          coastSpeed = Math.min(dragSpeed, 0.085);
          dieMode = "coast";
        }
      } else if (tapped && activeDragObject) {
        const cube = activeDragObject;
        const u = cube.userData;
        u.spinAxis.set(0.6, 1, 0).normalize();
        u.spinSpeed = 0.3 * Math.max(0.4, smallSpinMult);
        gsap.to(cube.material, { emissiveIntensity: 1.5, duration: 0.18, yoyo: true, repeat: 1 });

        if (onReadoutChange) {
          onReadoutChange(`SATELLITE // ${u.name} [PULSE]`);
          window.setTimeout(() => {
            if (!disposed) onReadoutChange(activeReadoutLabel(currentFaceIndex));
          }, 2400);
        }
      }

      if (cursorRing) cursorRing.classList.remove("mode-drag");
      if (!hoveredObject && cursorRing) {
        cursorRing.classList.remove("has-label");
        if (cursorText) cursorText.textContent = "";
      }
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    /* =========================================================================
       12. MOUSE / DEVICE-TILT PARALLAX AND SHAKE TO ROLL
       ========================================================================= */
    let mouseX = cachedW / 2;
    let mouseY = cachedH / 2;
    const onGlobalMouseMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };
    window.addEventListener("mousemove", onGlobalMouseMove, { passive: true });

    let motionAsked = false;
    let lastShake = 0;
    const onTilt = (e) => {
      if (e.gamma === null || e.beta === null) return;
      const gx = clamp(e.gamma, -25, 25) / 25;
      const gy = clamp(e.beta - 45, -25, 25) / 25;
      mouseX = cachedW / 2 + gx * cachedW * 0.5;
      mouseY = cachedH / 2 + gy * cachedH * 0.5;
    };
    const onShake = (e) => {
      const a = e.acceleration;
      if (!a || !bigCfg.interactive) return;
      const force = Math.abs(a.x || 0) + Math.abs(a.y || 0) + Math.abs(a.z || 0);
      const now = performance.now();
      if (force > 32 && now - lastShake > 1200 && dieMode !== "roll") {
        lastShake = now;
        rollRandom();
      }
    };
    function requestMotionAccess() {
      if (motionAsked || !coarsePointer) return;
      motionAsked = true;
      const attach = () => {
        window.addEventListener("deviceorientation", onTilt, { passive: true });
        window.addEventListener("devicemotion", onShake, { passive: true });
      };
      const DOE = window.DeviceOrientationEvent;
      if (DOE && typeof DOE.requestPermission === "function") {
        DOE.requestPermission()
          .then((res) => res === "granted" && attach())
          .catch(() => {});
      } else {
        attach();
      }
    }

    /* =========================================================================
       13. RENDER LOOP WITH VISIBILITY PAUSING & ADAPTIVE FPS GUARD
       ========================================================================= */
    buildPath();
    ScrollTrigger.addEventListener("refresh", buildPath);

    let measureFrame = 0;
    const bodyObserver = new ResizeObserver(() => {
      if (!measureFrame) {
        measureFrame = requestAnimationFrame(() => {
          measureFrame = 0;
          buildPath();
        });
      }
    });
    bodyObserver.observe(document.body);

    let animId = 0;
    let arrivalRoll = 0;
    let lastFrameTime = performance.now();
    let beganAt = 0;

    const MIN_PIXEL_RATIO = 0.75;
    let guardFrom = Infinity;
    let guardFrames = 0;
    let guardMs = 0;

    function watchFrameRate(now, elapsed) {
      if (now < guardFrom || elapsed > 250) return;
      guardFrames += 1;
      guardMs += elapsed;
      if (guardMs < 2000) return;
      const fps = (guardFrames * 1000) / guardMs;
      guardFrames = 0;
      guardMs = 0;
      const ratio = renderer.getPixelRatio();
      if (fps < 30 && ratio > MIN_PIXEL_RATIO) {
        renderer.setPixelRatio(Math.max(MIN_PIXEL_RATIO, ratio - 0.25));
        guardFrom = now + 600;
      }
    }

    function renderWebGL() {
      if (disposed) return;
      if (perfCfg.pauseOffscreen && document.hidden) {
        animId = 0;
        return;
      }

      const now = performance.now();
      const elapsed = now - lastFrameTime;
      const f = Math.min(elapsed / FRAME_MS, 3);
      lastFrameTime = now;
      watchFrameRate(now, elapsed);
      const dt = f / 60;
      motionTime += dt * smallSpeed * (1 + 2.2 * energy);

      updatePose(f);
      updateDie(f, now, dt);
      updateCubes(f, now);
      updateLiveFace(now);
      updateShadow(f);

      if (particleCount > 0) {
        particleSystem.rotation.y = now * 0.0000144;
        particleMat.color.lerp(targetParticleColor, ease(0.05, f));
      }

      const camEase = ease(0.04, f);
      camera.position.x += ((mouseX / cachedW - 0.5) * 1.1 - camera.position.x) * camEase;
      camera.position.y += (-(mouseY / cachedH - 0.5) * 0.8 - camera.position.y) * camEase;
      camera.lookAt(0, 0, 0);

      const lightEase = ease(0.08, f);
      cursorLight.position.x += ((mouseX / cachedW - 0.5) * 14 - cursorLight.position.x) * lightEase;
      cursorLight.position.y += (-(mouseY / cachedH - 0.5) * 10 - cursorLight.position.y) * lightEase;

      renderer.render(scene, camera);
      animId = requestAnimationFrame(renderWebGL);
    }

    const onVisibilityChange = () => {
      if (!perfCfg.pauseOffscreen || disposed) return;
      if (document.hidden) {
        if (animId) {
          cancelAnimationFrame(animId);
          animId = 0;
        }
      } else if (beganAt > 0 && !animId) {
        lastFrameTime = performance.now();
        guardFrom = lastFrameTime + 600;
        renderWebGL();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const begin = () => {
      if (disposed || animId) return;
      const startTime = performance.now();
      beganAt = startTime;
      subCubes.forEach((cube, i) => {
        const u = cube.userData;
        u.transStart = startTime + 60 + i * 12;
        u.transDur = 900;
      });
      holdUntil = startTime + Math.min(1200, holdDuration);
      lastFrameTime = startTime;
      guardFrom = startTime + 1500;
      renderWebGL();
      if (layout === "article" && bigCfg.visible) {
        arrivalRoll = window.setTimeout(() => {
          if (!disposed) rollMainDieToFace(face, { tumble: true });
        }, 1100);
      }
    };
    if (typeof renderer.compileAsync === "function") {
      renderer.compileAsync(scene, camera).then(begin, begin);
    } else {
      begin();
    }

    const onResize = () => {
      if (
        coarsePointer &&
        window.innerWidth === cachedW &&
        Math.abs(window.innerHeight - cachedH) < 140
      ) {
        return;
      }
      cachedW = window.innerWidth;
      cachedH = window.innerHeight;
      camera.aspect = cachedW / cachedH;
      camera.updateProjectionMatrix();
      renderer.setSize(cachedW, cachedH);
      buildPath();
    };
    window.addEventListener("resize", onResize);

    return () => {
      disposed = true;
      window.clearTimeout(arrivalRoll);
      cancelAnimationFrame(animId);
      cancelAnimationFrame(measureFrame);
      bodyObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onGlobalMouseMove);
      window.removeEventListener("deviceorientation", onTilt);
      window.removeEventListener("devicemotion", onShake);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);

      window.removeEventListener("zevo:themechange", onThemeChange);
      ScrollTrigger.removeEventListener("refresh", buildPath);
      gsap.killTweensOf(faceTween);
      gsap.killTweensOf(mainDie.position);
      subCubes.forEach((cube) => gsap.killTweensOf(cube.material));
      if (stageRef) stageRef.current = null;
      if (debugMode) delete window.__zevoStage;

      faceControllers.forEach((ctrl) => ctrl.dispose());
      smallTexCache.disposeAll();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      });
      envTexture.dispose();
      pmrem.dispose();
      renderer.resetState();
      renderer.dispose();
    };
  }, [onReadoutChange, stageRef, layout, face, dieFaceSpecs, cubeConfig]);

  return (
    <>
      <div className="structural-lines" aria-hidden="true">
        <div /><div /><div /><div /><div /><div />
      </div>
      <canvas
        id="webgl-stage"
        ref={canvasRef}
        aria-label="Interactive Architectural Dice Monolith"
      />
    </>
  );
}
