/**
 * M-128K Vintage Workstation — Reusable 3D WebGL Component
 * Drop-in ES Module for Vanilla JS, React, Next.js, Vue, or Svelte.
 *
 * Dependencies: three (v0.160+)
 *
 * Quick Usage:
 *   import { createVintageWorkstation } from './vintage-workstation-3d.js';
 *
 *   const rig = createVintageWorkstation(document.getElementById('stage'), {
 *     view: 'threeq',
 *     wireframe: false,
 *     env: 'studio',
 *     turntable: 0.6,
 *   });
 *
 *   rig.setView('front');
 *   rig.setWireframe(true);
 *   rig.dispose(); // clean up on unmount
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const VIEWS = {
  front:  { p: [0.12, 0.72, 4.6],  t: [0.12, 0.60, 0.1] },
  left:   { p: [-4.4, 0.75, 0.1],  t: [0.12, 0.58, 0.1] },
  right:  { p: [4.6, 0.75, 0.1],   t: [0.12, 0.58, 0.1] },
  rear:   { p: [0.12, 0.85, -4.5], t: [0.12, 0.60, -0.1] },
  top:    { p: [0.12, 4.8, 0.42],  t: [0.12, 0.10, 0.1] },
  threeq: { p: [2.9, 1.75, 3.3],   t: [0.12, 0.58, 0.1] },
  hero:   { p: [2.99, 1.58, 3.87], t: [0.12, 0.56, 0.08] },
};

export const THEMES = {
  studio: {
    bg: 0xd4cdc2, floor: 0xc8c0b4, fog: 0.024, keyTint: 0xfff3e0, keyMul: 1.0,
    rim: 0xfff8ee, rimInt: 0.95, fill: 0xf4ece0, fillInt: 0.55,
    hemiSky: 0xfff8ec, hemiGnd: 0x8f887a, hemiInt: 0.65, exposure: 1.05,
    envInt: 0.58, dust: 0xfff8e8, dustOp: 0.24, shaft: 0xffe9c4, shaftOp: 0.05,
    grid: 0x6e675c, shadowOp: 0.42,
  },
  noir: {
    bg: 0x141210, floor: 0x1b1815, fog: 0.05, keyTint: 0xffd09a, keyMul: 0.95,
    rim: 0xff6a45, rimInt: 1.5, fill: 0xc9c0b2, fillInt: 0.28,
    hemiSky: 0x3b352d, hemiGnd: 0x0e0c0a, hemiInt: 0.35, exposure: 1.02,
    envInt: 0.42, dust: 0xffd9a0, dustOp: 0.45, shaft: 0xffbf78, shaftOp: 0.14,
    grid: 0x3b3630, shadowOp: 0.68,
  },
  phosphor: {
    bg: 0x0a120c, floor: 0x0d1710, fog: 0.055, keyTint: 0xbfffd9, keyMul: 0.85,
    rim: 0x37ff8b, rimInt: 2.2, fill: 0x2b8f5c, fillInt: 0.15,
    hemiSky: 0x1d3a2a, hemiGnd: 0x060a07, hemiInt: 0.25, exposure: 1.0,
    envInt: 0.35, dust: 0x7dffb0, dustOp: 0.5, shaft: 0x69f0a0, shaftOp: 0.16,
    grid: 0x2b4a36, shadowOp: 0.7,
  },
};

export const DEFAULT_OPTIONS = {
  view: 'threeq',
  power: true,
  mode: 'hello',        // 'hello' | 'desktop' | 'diag'
  message: 'hello.',
  brightness: 1.0,
  floppy: true,
  env: 'studio',        // 'studio' | 'noir' | 'phosphor'
  keyInt: 2.6,
  lightAng: 32,
  warmth: 0.65,
  glow: 0.55,
  atmo: 1.0,
  turntable: 0.6,
  fov: 38,
  explode: 0,
  quality: 'high',      // 'low' | 'medium' | 'high'
  wireframe: false,
  grid: false,
  grain: true,
  transparentBg: false, // set true to composite over your own page background
  enableZoom: true,     // set false when embedding in a scrolling page section
  viewOffsetX: 0,       // fractional horizontal frustum offset (number or (w,h)=>num)
  viewOffsetY: 0,       // fractional vertical frustum offset (number or (w,h)=>num)
  interactive: true,    // click 3D keys, mouse, floppy, power switch, screen
  keyboardInput: false, // capture physical keyboard typing into CRT screen
  onStateChange: null,  // optional callback(state)
};

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function canvasTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function radialTex(size, stops) {
  const [c, x] = makeCanvas(size, size);
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  return canvasTex(c);
}

function extrudeProfile(pts, depth, bevel) {
  const sh = new THREE.Shape();
  sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    steps: 1,
  });
  g.rotateY(-Math.PI / 2);
  g.translate(depth / 2, 0, 0);
  return g;
}

function bulgedPlane(w, h, bulge) {
  const g = new THREE.PlaneGeometry(w, h, 24, 18);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i) / (w / 2);
    const ny = p.getY(i) / (h / 2);
    p.setZ(i, bulge * Math.max(0, 1 - nx * nx * 0.85 - ny * ny * 0.85));
  }
  g.computeVertexNormals();
  return g;
}

function themeToObjects(t, o) {
  o.bg = new THREE.Color(t.bg);
  o.floor = new THREE.Color(t.floor);
  o.keyTint = new THREE.Color(t.keyTint);
  o.rim = new THREE.Color(t.rim);
  o.fill = new THREE.Color(t.fill);
  o.hemiSky = new THREE.Color(t.hemiSky);
  o.hemiGnd = new THREE.Color(t.hemiGnd);
  o.dust = new THREE.Color(t.dust);
  o.shaft = new THREE.Color(t.shaft);
  o.grid = new THREE.Color(t.grid);
  for (const k of ['fog', 'keyMul', 'rimInt', 'fillInt', 'hemiInt', 'exposure', 'envInt', 'dustOp', 'shaftOp', 'shadowOp']) {
    o[k] = t[k];
  }
}

export function createVintageWorkstation(container, userOptions = {}) {
  if (!container) throw new Error('createVintageWorkstation requires a valid DOM container element.');

  const S = { ...DEFAULT_OPTIONS, ...userOptions };
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches && userOptions.turntable === undefined) {
    S.turntable = 0;
  }

  // Create canvas inside container
  const canvas = document.createElement('canvas');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  canvas.style.touchAction = S.enableZoom ? 'none' : 'pan-y';
  canvas.style.cursor = 'grab';
  container.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: S.transparentBg,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (S.transparentBg) renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const initTheme = THEMES[S.env] || THEMES.studio;
  if (!S.transparentBg) {
    scene.background = new THREE.Color(initTheme.bg);
    scene.fog = new THREE.FogExp2(initTheme.bg, initTheme.fog);
  }

  const themeCur = {};
  const themeTgt = {};
  themeToObjects(initTheme, themeCur);
  themeToObjects(initTheme, themeTgt);
  let themeTransition = 0;

  const camera = new THREE.PerspectiveCamera(S.fov, 1, 0.1, 60);
  const initView = VIEWS[S.view] || VIEWS.threeq;
  camera.position.set(...initView.p);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(...initView.t);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enableZoom = S.enableZoom;
  controls.enablePan = S.enableZoom;
  controls.minDistance = 1.4;
  controls.maxDistance = 10;
  controls.maxPolarAngle = 1.52;
  controls.minPolarAngle = 0.04;
  controls.autoRotate = S.turntable > 0.01;
  controls.autoRotateSpeed = S.turntable;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();

  // Lights
  const keyLight = new THREE.SpotLight(0xffffff, S.keyInt, 0, 0.55, 0.55, 0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.bias = -0.0002;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 14;
  keyLight.target.position.set(0, 0.6, 0);
  scene.add(keyLight, keyLight.target);

  const rimLight = new THREE.DirectionalLight(initTheme.rim, initTheme.rimInt);
  rimLight.position.set(-3, 2.6, -4);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(initTheme.fill, initTheme.fillInt);
  fillLight.position.set(3.5, 1.2, 2.5);
  scene.add(fillLight);

  const hemi = new THREE.HemisphereLight(initTheme.hemiSky, initTheme.hemiGnd, initTheme.hemiInt);
  scene.add(hemi);

  let shadowDirty = true;

  // Textures
  const [badgeC, badgeX] = makeCanvas(64, 64);
  ['#61bb46', '#fdb827', '#f5821f', '#e03a3e', '#963d97', '#009ddc'].forEach((col, i) => {
    badgeX.fillStyle = col;
    badgeX.fillRect(0, (i * 64) / 6, 64, 64 / 6 + 1);
  });
  const badgeTex = canvasTex(badgeC);

  function plateTex(main, sub) {
    const [c, x] = makeCanvas(512, 112);
    x.fillStyle = '#e4ddcb';
    x.fillRect(0, 0, 512, 112);
    x.fillStyle = 'rgba(34,30,23,.12)';
    x.fillRect(0, 0, 512, 3);
    x.fillRect(0, 109, 512, 3);
    x.fillStyle = '#6b6558';
    x.font = '700 44px system-ui, sans-serif';
    x.textAlign = 'center';
    x.fillText(main, 256, sub ? 52 : 72);
    if (sub) {
      x.font = '500 24px ui-monospace, monospace';
      x.fillStyle = '#8d8677';
      x.fillText(sub, 256, 92);
    }
    return canvasTex(c);
  }
  const compPlate = plateTex('M-128K', 'personal computer');
  const kbPlate = plateTex('M-128K', 'keyboard');

  const [stickC, stickX] = makeCanvas(512, 256);
  stickX.fillStyle = '#f2efe6';
  stickX.fillRect(0, 0, 512, 256);
  stickX.strokeStyle = '#9a958a';
  stickX.lineWidth = 3;
  stickX.strokeRect(4, 4, 504, 248);
  stickX.fillStyle = '#3a352c';
  stickX.font = '700 30px system-ui, sans-serif';
  stickX.fillText('M-128K PERSONAL COMPUTER', 24, 44);
  stickX.font = '500 20px ui-monospace, monospace';
  stickX.fillStyle = '#5c564a';
  ['MODEL M128K · 128K RAM · 400K FDD', '120V ~ 60Hz 1.0A · EST. 1984', 'SERIAL NO. 0001984 · MADE ON EARTH'].forEach((l, i) =>
    stickX.fillText(l, 24, 84 + i * 30)
  );
  for (let i = 0, x = 24; i < 58; i++) {
    const w = ((i * 7) % 3) + 1.5;
    stickX.fillRect(x, 186, w, 44);
    x += w + 3.5;
  }
  stickX.font = '600 18px ui-monospace, monospace';
  stickX.fillText('0 001984 128000 7', 330, 222);
  const stickTex = canvasTex(stickC);

  const [mLabC, mLabX] = makeCanvas(256, 192);
  mLabX.fillStyle = '#efece2';
  mLabX.fillRect(0, 0, 256, 192);
  mLabX.strokeStyle = '#9a958a';
  mLabX.lineWidth = 3;
  mLabX.strokeRect(3, 3, 250, 186);
  mLabX.fillStyle = '#3a352c';
  mLabX.font = '700 26px system-ui, sans-serif';
  mLabX.fillText('M-0100 POINTER', 18, 38);
  mLabX.font = '500 17px ui-monospace, monospace';
  mLabX.fillStyle = '#5c564a';
  ['MODEL M0100 · 1 BUTTON', 'MECHANICAL ENCODER', 'EST. 1984'].forEach((l, i) => mLabX.fillText(l, 18, 72 + i * 26));
  const mLabTex = canvasTex(mLabC);

  const [flabC, flabX] = makeCanvas(256, 160);
  flabX.fillStyle = '#f4f1e8';
  flabX.fillRect(0, 0, 256, 160);
  flabX.fillStyle = '#1a1815';
  flabX.fillRect(0, 0, 256, 26);
  flabX.fillStyle = '#f4f1e8';
  flabX.font = '700 18px system-ui, sans-serif';
  flabX.fillText('SYSTEM · 400K', 12, 19);
  flabX.strokeStyle = '#b3ab97';
  flabX.lineWidth = 2;
  [60, 90, 120].forEach((y) => {
    flabX.beginPath();
    flabX.moveTo(14, y);
    flabX.lineTo(242, y);
    flabX.stroke();
  });
  flabX.fillStyle = '#4c463a';
  flabX.font = 'italic 600 22px Georgia, serif';
  flabX.fillText('System + Paint', 16, 54);
  const flabTex = canvasTex(flabC);

  const contactTex = radialTex(256, [[0, 'rgba(0,0,0,.62)'], [0.55, 'rgba(0,0,0,.28)'], [1, 'rgba(0,0,0,0)']]);
  const floorTex = radialTex(512, [[0, '#ffffff'], [0.6, '#f2f2f2'], [1, '#c9c9c9']]);
  const dustTex = radialTex(64, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]);

  // Keycap Atlas
  const ATLAS_COLS = 16, ATLAS_ROWS = 8, CELL = 128;
  const [atlasC, atlasX] = makeCanvas(ATLAS_COLS * CELL, ATLAS_ROWS * CELL);
  const atlasTex = canvasTex(atlasC);

  function drawCmdGlyph(x, cx, cy, s) {
    x.strokeStyle = '#45413a';
    x.lineWidth = s * 0.14;
    x.lineCap = 'round';
    const r = s * 0.22, o = s * 0.28;
    x.strokeRect(cx - o, cy - o, o * 2, o * 2);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => {
      x.beginPath();
      x.arc(cx + dx * (o + r * 0.55), cy + dy * (o + r * 0.55), r, 0, Math.PI * 2);
      x.stroke();
    });
  }

  function drawAtlas(keyDefs) {
    atlasX.fillStyle = '#a9a396';
    atlasX.fillRect(0, 0, atlasC.width, atlasC.height);
    const cellRect = (i) => [(i % ATLAS_COLS) * CELL, Math.floor(i / ATLAS_COLS) * CELL];
    const g0 = atlasX.createLinearGradient(0, 0, 0, CELL);
    g0.addColorStop(0, '#b2ac9f');
    g0.addColorStop(1, '#9d978a');
    atlasX.fillStyle = g0;
    atlasX.fillRect(0, 0, CELL, CELL);

    keyDefs.forEach((k) => {
      const [cx, cy] = cellRect(k.cell);
      const g = atlasX.createLinearGradient(cx, cy, cx, cy + CELL);
      g.addColorStop(0, '#b6b0a3');
      g.addColorStop(1, '#a8a295');
      atlasX.fillStyle = g;
      atlasX.fillRect(cx, cy, CELL, CELL);
      atlasX.fillStyle = 'rgba(255,255,255,.28)';
      atlasX.fillRect(cx, cy, CELL, 3);
      atlasX.fillStyle = 'rgba(0,0,0,.1)';
      atlasX.fillRect(cx, cy + CELL - 4, CELL, 4);
      atlasX.fillStyle = '#45413a';
      atlasX.textAlign = 'center';
      if (k.cmd) {
        drawCmdGlyph(atlasX, cx + CELL / 2, cy + CELL / 2, 54);
        return;
      }
      if (k.shiftChar) {
        atlasX.font = '600 34px system-ui, sans-serif';
        atlasX.fillText(k.shiftChar, cx + CELL / 2, cy + 46);
        atlasX.font = '600 46px system-ui, sans-serif';
        atlasX.fillText(k.char, cx + CELL / 2, cy + 100);
      } else if (k.label) {
        const words = k.label.split(' ');
        if (words.length > 1) {
          atlasX.font = '600 26px system-ui, sans-serif';
          atlasX.fillText(words[0], cx + CELL / 2, cy + 56);
          atlasX.fillText(words[1], cx + CELL / 2, cy + 88);
        } else {
          atlasX.font = `600 ${k.label.length > 5 ? 24 : 30}px system-ui, sans-serif`;
          atlasX.fillText(k.label, cx + CELL / 2, cy + 76);
        }
      } else if (k.char) {
        atlasX.font = '600 54px system-ui, sans-serif';
        atlasX.fillText(k.char, cx + CELL / 2, cy + 82);
      }
    });
    atlasTex.needsUpdate = true;
  }

  const keyGeoCache = new Map();
  function keycapGeo(w, cell) {
    const ck = w + '_' + cell;
    if (keyGeoCache.has(ck)) return keyGeoCache.get(ck);
    const d = 0.084, h = 0.05, t = 0.74, wt = w * t, dt = d * t;
    const b = [[-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2]];
    const tp = [[-wt / 2, h, dt / 2], [wt / 2, h, dt / 2], [wt / 2, h, -dt / 2], [-wt / 2, h, -dt / 2]];
    const pos = [], uv = [];
    const cx = (cell % ATLAS_COLS) * CELL, cy = Math.floor(cell / ATLAS_COLS) * CELL;
    const u0 = cx / atlasC.width, u1 = (cx + CELL) / atlasC.width;
    const v1 = 1 - cy / atlasC.height, v0 = 1 - (cy + CELL) / atlasC.height;
    const bu0 = 2 / atlasC.width, bu1 = (CELL - 2) / atlasC.width;
    const bv0 = 1 - 2 / atlasC.height, bv1 = 1 - (CELL - 2) / atlasC.height;
    function quad(p0, p1, p2, p3, uvs) {
      pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
      uv.push(...uvs[0], ...uvs[1], ...uvs[2], ...uvs[0], ...uvs[2], ...uvs[3]);
    }
    const side = [[bu0, bv0], [bu1, bv0], [bu1, bv1], [bu0, bv1]];
    quad(b[0], b[1], tp[1], tp[0], side);
    quad(b[2], b[3], tp[3], tp[2], side);
    quad(b[1], b[2], tp[2], tp[1], side);
    quad(b[3], b[0], tp[0], tp[3], side);
    quad(tp[0], tp[1], tp[2], tp[3], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    keyGeoCache.set(ck, g);
    return g;
  }

  // Materials
  const M = {
    body: new THREE.MeshStandardMaterial({ color: 0xebe4d6, roughness: 0.5, metalness: 0 }),
    base: new THREE.MeshStandardMaterial({ color: 0xd0c8b8, roughness: 0.65 }),
    recess: new THREE.MeshStandardMaterial({ color: 0xdcd5c5, roughness: 0.6 }),
    frame: new THREE.MeshStandardMaterial({ color: 0x1c1916, roughness: 0.4 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x26221e, roughness: 0.55 }),
    vent: new THREE.MeshStandardMaterial({ color: 0x625c52, roughness: 0.8 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x9a9387, roughness: 0.35, metalness: 0.7 }),
    cable: new THREE.MeshStandardMaterial({ color: 0x827b70, roughness: 0.6 }),
    floppy: new THREE.MeshStandardMaterial({ color: 0xe8431d, roughness: 0.45 }),
    kbCase: new THREE.MeshStandardMaterial({ color: 0xebe4d6, roughness: 0.5 }),
    well: new THREE.MeshStandardMaterial({ color: 0x8c8578, roughness: 0.85 }),
    mouse: new THREE.MeshStandardMaterial({ color: 0xebe4d6, roughness: 0.5 }),
    mouseBtn: new THREE.MeshStandardMaterial({ color: 0xd1c9ba, roughness: 0.55 }),
    ball: new THREE.MeshStandardMaterial({ color: 0x35312c, roughness: 0.35 }),
    led: new THREE.MeshStandardMaterial({ color: 0x5c1a0a, emissive: 0xe8431d, emissiveIntensity: 2 }),
    wheel: new THREE.MeshStandardMaterial({ color: 0xb7b0a0, roughness: 0.6 }),
    switchAmber: new THREE.MeshStandardMaterial({ color: 0xe8431d, roughness: 0.48 }),
    keyBase: new THREE.MeshStandardMaterial({ map: atlasTex, roughness: 0.55, metalness: 0 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.08, envMapIntensity: 1.6 }),
    screenOff: new THREE.MeshStandardMaterial({ color: 0x1a1815, roughness: 0.25, metalness: 0.1 }),
  };
  Object.values(M).forEach((m) => {
    if ('envMapIntensity' in m && m !== M.glass) m.envMapIntensity = 0.55;
  });

  // CRT Screen Canvas
  const SW = 1024, SH = 684;
  const [scrC, scrX] = makeCanvas(SW, SH);
  const scrTex = canvasTex(scrC);
  const screenOnMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: scrTex,
    emissiveIntensity: S.brightness * 1.15,
    roughness: 0.4,
  });
  let caretOn = true, caretPhase = 0;

  function pinstripes(x, tx, ty, tw, th, title) {
    x.fillStyle = '#fff';
    x.fillRect(tx, ty, tw, th);
    x.font = '600 21px system-ui, sans-serif';
    const twd = x.measureText(title).width + 28, cx = tx + tw / 2;
    x.strokeStyle = '#1a1814';
    x.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const y = ty + 5 + i * 4.4;
      x.beginPath(); x.moveTo(tx + 34, y); x.lineTo(cx - twd / 2, y); x.stroke();
      x.beginPath(); x.moveTo(cx + twd / 2, y); x.lineTo(tx + tw - 8, y); x.stroke();
    }
    x.fillStyle = '#fff';
    x.fillRect(cx - twd / 2, ty, twd, th);
    x.fillStyle = '#1a1814';
    x.textAlign = 'center';
    x.fillText(title, cx, ty + th - 8);
    x.textAlign = 'left';
    x.strokeStyle = '#1a1814';
    x.lineWidth = 2;
    x.strokeRect(tx + 8, ty + 6, 18, 18);
  }

  function menubar(x) {
    x.fillStyle = '#fdfcf8';
    x.fillRect(0, 0, SW, 34);
    x.fillStyle = '#1a1814';
    x.fillRect(0, 33, SW, 2);
    ['#61bb46', '#fdb827', '#f5821f', '#e03a3e', '#963d97', '#009ddc'].forEach((c, i) => {
      x.fillStyle = c;
      x.fillRect(20, 7 + i * 3.4, 16, 3.6);
    });
    x.fillStyle = '#1a1814';
    x.font = '600 21px system-ui, sans-serif';
    let mx = 58;
    ['File', 'Edit', 'View', 'Special'].forEach((w) => {
      x.fillText(w, mx, 25);
      mx += x.measureText(w).width + 34;
    });
    x.textAlign = 'right';
    x.fillText('12:84 PM', SW - 18, 25);
    x.textAlign = 'left';
  }

  function scrollbars(x, wx, wy, ww, wh) {
    x.fillStyle = '#fdfcf8';
    x.strokeStyle = '#1a1814';
    x.lineWidth = 2;
    x.fillRect(wx + ww - 16, wy + 34, 16, wh - 50);
    x.strokeRect(wx + ww - 16, wy + 34, 16, wh - 50);
    x.fillRect(wx, wy + wh - 16, ww - 16, 16);
    x.strokeRect(wx, wy + wh - 16, ww - 16, 16);
    x.strokeRect(wx + ww - 15, wy + 60, 14, 26);
    x.strokeRect(wx + 30, wy + wh - 15, 40, 14);
  }

  function drawScreen() {
    const x = scrX;
    if (!S.power) { scrTex.needsUpdate = true; return; }
    x.textAlign = 'left';
    x.textBaseline = 'alphabetic';

    if (S.mode === 'hello') {
      x.fillStyle = '#f6f4ee';
      x.fillRect(0, 0, SW, SH);
      menubar(x);
      const wx = 110, wy = 64, ww = 804, wh = 580;
      x.fillStyle = '#fdfcf8';
      x.fillRect(wx, wy, ww, wh);
      x.strokeStyle = '#1a1814';
      x.lineWidth = 2.5;
      x.strokeRect(wx, wy, ww, wh);
      pinstripes(x, wx, wy, ww, 34, 'untitled.paint');
      x.strokeRect(wx + 8, wy + 42, 62, wh - 104);
      x.strokeStyle = '#1a1814';
      x.lineWidth = 2;
      x.strokeRect(wx + 78, wy + 42, ww - 96, wh - 104);
      scrollbars(x, wx, wy, ww, wh);
      const msg = S.message || ' ';
      x.fillStyle = '#141210';
      x.font = 'italic 700 132px Georgia, "Caveat", cursive';
      x.textAlign = 'center';
      const tx = wx + 78 + (ww - 96) / 2, ty = wy + 42 + (wh - 104) / 2 + 40;
      x.fillText(msg, tx, ty);
      if (caretOn) {
        const w = x.measureText(msg).width;
        x.fillRect(tx + w / 2 + 10, ty - 96, 5, 110);
      }
      x.textAlign = 'left';
    } else if (S.mode === 'desktop') {
      x.fillStyle = '#f6f4ee';
      x.fillRect(0, 0, SW, SH);
      x.fillStyle = '#8a877e';
      for (let a = 0; a < SW; a += 4) for (let b = 34; b < SH; b += 4) x.fillRect(a + ((b / 4) % 2) * 2, b, 2, 2);
      menubar(x);
      x.fillStyle = '#fdfcf8';
      x.fillRect(906, 64, 52, 54);
      x.strokeStyle = '#1a1814';
      x.lineWidth = 2.5;
      x.strokeRect(906, 64, 52, 54);
      x.fillStyle = '#1a1814';
      x.fillRect(918, 72, 28, 8);
      x.fillRect(912, 98, 40, 14);
      x.font = '600 20px system-ui, sans-serif';
      x.textAlign = 'center';
      x.fillStyle = '#f6f4ee';
      x.fillRect(896, 124, 72, 24);
      x.fillStyle = '#1a1814';
      x.fillText(S.floppy ? 'System' : '', 932, 142);

      const wx = 120, wy = 110, ww = 640, wh = 400;
      x.fillStyle = '#fdfcf8';
      x.fillRect(wx, wy, ww, wh);
      x.strokeRect(wx, wy, ww, wh);
      pinstripes(x, wx, wy, ww, 34, 'Read Me');
      x.textAlign = 'left';
      x.font = '500 25px ui-monospace, monospace';
      x.fillStyle = '#1a1814';
      [
        'M-128K PERSONAL WORKSTATION', '',
        'CPU ....... 68000 @ 8 MHz',
        'MEMORY .... 128K RAM',
        'DISPLAY ... 9" CRT · 512×342',
        'STORAGE ... 400K FLOPPY',
        'POINTER ... M-0100, 1 BUTTON', '',
        'EST. 1984 — HELLO AGAIN.',
      ].forEach((l, i) => x.fillText(l, wx + 28, wy + 80 + i * 32));
      scrollbars(x, wx, wy, ww, wh);
    } else {
      x.fillStyle = '#050805';
      x.fillRect(0, 0, SW, SH);
      x.fillStyle = '#57ff9a';
      x.font = '500 27px ui-monospace, monospace';
      const lines = [
        'M-128K DIAGNOSTIC ROM v1.84',
        '──────────────────────────────',
        'CPU 68000 @ 8MHz ......... OK',
        'RAM 131072 BYTES ......... OK',
        'FDD 400K ................. ' + (S.floppy ? 'READY' : 'EMPTY'),
        'VIDEO 512×342 1-BIT ...... OK',
        'POINTER M-0100 ........... OK',
        '',
        '> READY',
      ];
      lines.forEach((l, i) => x.fillText(l, 60, 90 + i * 46));
      if (caretOn) x.fillRect(60 + x.measureText('> READY').width + 14, 90 + 8 * 46 - 24, 18, 28);
      x.fillStyle = 'rgba(87,255,154,.06)';
      for (let y = 0; y < SH; y += 6) x.fillRect(0, y, SW, 2);
    }

    if (S.mode !== 'diag') {
      x.fillStyle = 'rgba(20,18,14,.045)';
      for (let y = 0; y < SH; y += 4) x.fillRect(0, y, SW, 1);
    }
    const vg = x.createRadialGradient(SW / 2, SH / 2, SH * 0.35, SW / 2, SH / 2, SH * 0.85);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.22)');
    x.fillStyle = vg;
    x.fillRect(0, 0, SW, SH);
    scrTex.needsUpdate = true;
  }

  // Helpers
  function mesh(geo, mat, x = 0, y = 0, z = 0, cast = true, recv = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    return m;
  }

  function contactShadow(w, d, op = 1) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: op })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.002;
    m.renderOrder = 1;
    m.userData.noWire = true;
    return m;
  }

  const interactives = [];

  // ---- COMPUTER ----
  const computer = new THREE.Group();
  computer.position.set(0, 0, -0.32);
  scene.add(computer);
  const FZ = 0.562;
  const bodyGeo = extrudeProfile([[0.55, 0.10], [0.55, 1.30], [0.50, 1.35], [-0.26, 1.35], [-0.50, 1.13], [-0.50, 0.10]], 0.96, 0.012);
  computer.add(mesh(bodyGeo, M.body));
  computer.add(mesh(new RoundedBoxGeometry(0.90, 0.12, 0.96, 2, 0.02), M.base, 0, 0.06, -0.02));
  computer.add(contactShadow(1.6, 1.7, 0.9));

  const screenAsm = new THREE.Group();
  computer.add(screenAsm);
  screenAsm.add(mesh(new RoundedBoxGeometry(0.74, 0.60, 0.05, 3, 0.012), M.recess, 0, 0.92, FZ - 0.012));
  screenAsm.add(mesh(new RoundedBoxGeometry(0.66, 0.53, 0.05, 3, 0.014), M.frame, 0, 0.92, FZ + 0.002));
  const screenMesh = mesh(bulgedPlane(0.575, 0.45, 0.03), screenOnMat, 0, 0.92, FZ + 0.028, false, false);
  screenMesh.userData = { type: 'screen', noWire: true };
  screenAsm.add(screenMesh);
  interactives.push(screenMesh);
  const glassMesh = mesh(bulgedPlane(0.60, 0.472, 0.032), M.glass, 0, 0.92, FZ + 0.034, false, false);
  glassMesh.userData.noWire = true;
  screenAsm.add(glassMesh);
  const wheel = mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 20), M.wheel, -0.30, 0.665, FZ + 0.004);
  wheel.rotation.z = Math.PI / 2;
  wheel.userData = { type: 'brightness' };
  screenAsm.add(wheel);
  interactives.push(wheel);

  computer.add(mesh(new THREE.BoxGeometry(0.46, 0.028, 0.03), M.dark, 0, 0.42, FZ + 0.002));
  computer.add(mesh(new THREE.PlaneGeometry(0.075, 0.075), new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.4 }), -0.36, 0.30, FZ + 0.004, false));
  computer.add(mesh(new THREE.PlaneGeometry(0.24, 0.052), new THREE.MeshStandardMaterial({ map: compPlate, roughness: 0.55 }), 0.26, 0.30, FZ + 0.004, false));
  computer.add(mesh(new THREE.SphereGeometry(0.012, 12, 10), M.led, 0.42, 0.30, FZ + 0.006, false));

  // Floppy
  const floppyGrp = new THREE.Group();
  floppyGrp.position.set(0, 0.42, FZ);
  computer.add(floppyGrp);
  const diskMesh = mesh(new THREE.BoxGeometry(0.36, 0.012, 0.34), M.floppy, 0, 0, -0.17 + 0.075);
  diskMesh.userData = { type: 'floppy' };
  floppyGrp.add(diskMesh);
  interactives.push(diskMesh);
  const flab = mesh(new THREE.PlaneGeometry(0.30, 0.16), new THREE.MeshStandardMaterial({ map: flabTex, roughness: 0.6 }), 0, 0.0068, -0.17 + 0.075 + 0.06, false);
  flab.rotation.x = -Math.PI / 2;
  floppyGrp.add(flab);
  const shutter = mesh(new THREE.BoxGeometry(0.20, 0.0135, 0.05), M.metal, 0, 0, -0.17 + 0.075 - 0.14);
  floppyGrp.add(shutter);
  let floppyOut = S.floppy ? 0.075 : 0.30;
  let floppyTgt = floppyOut;

  // Rear Panel
  const rear = new THREE.Group();
  computer.add(rear);
  rear.add(mesh(new RoundedBoxGeometry(0.82, 1.0, 0.04, 2, 0.015), M.recess, 0, 0.68, -0.505));
  rear.add(mesh(new THREE.BoxGeometry(0.10, 0.12, 0.02), M.dark, -0.28, 0.32, -0.527));
  [-0.02, 0, 0.02].forEach((dx) => rear.add(mesh(new THREE.BoxGeometry(0.012, 0.03, 0.022), M.metal, -0.28 + dx, 0.32, -0.528)));
  [-0.05, 0.16].forEach((px) => {
    rear.add(mesh(new THREE.BoxGeometry(0.18, 0.06, 0.02), M.metal, px, 0.30, -0.527));
    rear.add(mesh(new THREE.BoxGeometry(0.15, 0.035, 0.021), M.dark, px, 0.30, -0.528));
  });
  [[0.30, 0.42], [0.30, 0.34]].forEach(([px, py]) => {
    const p = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 16), M.dark, px, py, -0.527);
    p.rotation.x = Math.PI / 2;
    rear.add(p);
  });
  const pwrSwitch = mesh(new THREE.BoxGeometry(0.05, 0.08, 0.025), M.switchAmber, -0.30, 1.02, -0.527);
  pwrSwitch.userData = { type: 'power' };
  rear.add(pwrSwitch);
  interactives.push(pwrSwitch);
  const stick = mesh(new THREE.PlaneGeometry(0.36, 0.18), new THREE.MeshStandardMaterial({ map: stickTex, roughness: 0.7 }), 0.10, 0.66, -0.528, false);
  stick.rotation.y = Math.PI;
  rear.add(stick);
  {
    const slats = [];
    for (let i = 0; i < 12; i++) { const g = new THREE.BoxGeometry(0.52, 0.007, 0.012); g.translate(-0.08, 0.16 + i * 0.016, -0.527); slats.push(g); }
    for (let i = 0; i < 10; i++) { const g = new THREE.BoxGeometry(0.07, 0.007, 0.012); g.translate(0.34, 0.50 + i * 0.04, -0.527); slats.push(g); }
    rear.add(mesh(BGU.mergeGeometries(slats), M.vent, 0, 0, 0, false));
    slats.forEach((g) => g.dispose());
    const top = [];
    for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 8; i++) { const g = new THREE.BoxGeometry(0.15, 0.004, 0.012); g.translate(s * 0.30, 1.363, -0.02 - i * 0.024); top.push(g); }
    computer.add(mesh(BGU.mergeGeometries(top), M.vent, 0, 0, 0, false));
    top.forEach((g) => g.dispose());
  }
  computer.add(mesh(new THREE.BoxGeometry(0.42, 0.025, 0.15), M.dark, 0, 1.352, -0.16, false));
  computer.add(mesh(new THREE.BoxGeometry(0.38, 0.018, 0.035), M.body, 0, 1.360, -0.10));
  [[-0.30, 0.30], [0.30, 0.26]].forEach(([px, py]) => {
    const p = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 14), M.dark, px, py, -0.522);
    p.rotation.x = Math.PI / 2;
    computer.add(p);
  });

  // ---- KEYBOARD ----
  const keyboard = new THREE.Group();
  keyboard.position.set(0, 0, 0.78);
  scene.add(keyboard);
  keyboard.add(mesh(extrudeProfile([[0.30, 0.008], [0.30, 0.10], [-0.30, 0.22], [-0.30, 0.008]], 1.28, 0.008), M.kbCase));
  keyboard.add(contactShadow(1.55, 0.9, 0.85));
  const slopeA = Math.atan2(0.12, 0.60);
  const well = mesh(new THREE.PlaneGeometry(1.12, 0.50), M.well, 0, 0.170, 0, false);
  well.rotation.x = -Math.PI / 2 + slopeA;
  keyboard.add(well);
  const keysGroup = new THREE.Group();
  keysGroup.position.set(0, 0.173, 0);
  keysGroup.rotation.x = slopeA;
  keyboard.add(keysGroup);
  keyboard.add(mesh(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.4 }), -0.52, 0.058, 0.309, false));
  keyboard.add(mesh(new THREE.PlaneGeometry(0.26, 0.056), new THREE.MeshStandardMaterial({ map: kbPlate, roughness: 0.55 }), 0.36, 0.058, 0.309, false));

  const U = 0.0725;
  const keyDefs = [];
  let cellIdx = 1;
  function K(char, shiftChar, w = 1, label = null, physKey = null, cmd = false) {
    keyDefs.push({ char, shiftChar, w, label, cell: cellIdx++, physKey: physKey || char, cmd });
  }
  [['`', '~'], ['1', '!'], ['2', '@'], ['3', '#'], ['4', '$'], ['5', '%'], ['6', '^'], ['7', '&'], ['8', '*'], ['9', '('], ['0', ')'], ['-', '_'], ['=', '+']].forEach(([c, s]) => K(c, s));
  K(null, null, 1.5, 'backspace', 'Backspace');
  K(null, null, 1.5, 'tab', 'Tab');
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'].forEach((c) => K(c, null));
  K('[', '{'); K(']', '}'); K('\\', '|');
  K(null, null, 1.75, 'caps lock', 'CapsLock');
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'].forEach((c) => K(c, null));
  K(';', ':'); K("'", '"');
  K(null, null, 1.75, 'return', 'Enter');
  K(null, null, 2.25, 'shift', 'Shift');
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'].forEach((c) => K(c, null));
  K(',', '<'); K('.', '>'); K('/', '?');
  K(null, null, 2.25, 'shift', 'Shift');
  K(null, null, 1.5, 'option', 'Alt');
  K(null, null, 1.5, null, 'Meta', true);
  K(' ', null, 8, null, ' ');
  K(null, null, 1.5, 'enter', 'Enter');
  K(null, null, 1.5, 'option', 'Alt');
  drawAtlas(keyDefs);

  const physMap = {};
  {
    const rows = [keyDefs.slice(0, 14), keyDefs.slice(14, 28), keyDefs.slice(28, 41), keyDefs.slice(41, 53), keyDefs.slice(53, 58)];
    const offsets = [0, 0.018, 0.032, 0.055, 0.01];
    rows.forEach((row, ri) => {
      const total = row.reduce((a, k) => a + k.w * U, 0);
      let x = -total / 2 + offsets[ri];
      const z = -0.19 + ri * 0.095;
      row.forEach((k) => {
        const w = k.w * U - 0.011;
        const mat = M.keyBase.clone();
        mat.envMapIntensity = 0.45;
        const km = new THREE.Mesh(keycapGeo(w, k.cell), mat);
        km.position.set(x + w / 2, 0, z);
        km.castShadow = true;
        km.receiveShadow = true;
        km.userData = { type: 'key', def: k, baseY: 0, mat };
        keysGroup.add(km);
        interactives.push(km);
        if (k.physKey && !physMap[k.physKey]) physMap[k.physKey] = km;
        if (k.char && /[a-z]/.test(k.char)) physMap[k.char.toUpperCase()] = km;
        if (k.shiftChar && !physMap[k.shiftChar]) physMap[k.shiftChar] = km;
        x += k.w * U;
      });
    });
    physMap['Control'] = physMap['Alt'];
  }

  // ---- MOUSE ----
  const mouseGrp = new THREE.Group();
  mouseGrp.position.set(1.02, 0, 0.72);
  scene.add(mouseGrp);
  mouseGrp.add(mesh(new RoundedBoxGeometry(0.26, 0.13, 0.40, 4, 0.03), M.mouse, 0, 0.065, 0));
  mouseGrp.add(contactShadow(0.5, 0.62, 0.8));
  const mouseBtnMesh = mesh(new RoundedBoxGeometry(0.15, 0.018, 0.11, 2, 0.006), M.mouseBtn, 0, 0.128, 0.115);
  mouseBtnMesh.userData = { type: 'mousebtn', baseY: 0.128 };
  mouseGrp.add(mouseBtnMesh);
  interactives.push(mouseBtnMesh);
  mouseGrp.add(mesh(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.4 }), 0, 0.075, 0.2015, false));
  mouseGrp.add(mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.01, 20), M.dark, 0, 0.004, -0.02, false));
  mouseGrp.add(mesh(new THREE.SphereGeometry(0.03, 16, 12), M.ball, 0, 0.032, -0.02, false));
  const mlab = mesh(new THREE.PlaneGeometry(0.16, 0.12), new THREE.MeshStandardMaterial({ map: mLabTex, roughness: 0.7 }), 0, 0.0016, 0.07, false);
  mlab.rotation.x = Math.PI / 2;
  mouseGrp.add(mlab);

  // ---- CABLES ----
  let kbCableMesh = null, mouseCableMesh = null, cablesDirty = true;
  function coilCurve(start, end, coils, radius, sag) {
    const dir = end.clone().sub(start), L = dir.length();
    dir.normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const p1 = new THREE.Vector3().crossVectors(dir, up).normalize();
    const p2 = new THREE.Vector3().crossVectors(dir, p1).normalize();
    const pts = [];
    for (let i = 0; i <= 240; i++) {
      const t = i / 240;
      const p = start.clone().addScaledVector(dir, L * t);
      p.y -= sag * Math.sin(Math.PI * t);
      if (t > 0.14 && t < 0.86) {
        const env = Math.min(1, (t - 0.14) / 0.06, (0.86 - t) / 0.06);
        const ph = ((t - 0.14) / 0.72) * coils * Math.PI * 2;
        p.addScaledVector(p1, Math.cos(ph) * radius * env).addScaledVector(p2, Math.sin(ph) * radius * env);
      }
      pts.push(p);
    }
    return new THREE.CatmullRomCurve3(pts);
  }

  function buildCables() {
    if (kbCableMesh) { scene.remove(kbCableMesh); kbCableMesh.geometry.dispose(); }
    if (mouseCableMesh) { scene.remove(mouseCableMesh); mouseCableMesh.geometry.dispose(); }
    const ks = new THREE.Vector3(-0.18, 0.14, -0.308).add(keyboard.position);
    const ke = new THREE.Vector3(-0.30, 0.30, -0.32 - 0.522);
    kbCableMesh = new THREE.Mesh(new THREE.TubeGeometry(coilCurve(ks, ke, 11, 0.05, 0.11), 360, 0.013, 8), M.cable);
    kbCableMesh.castShadow = true;
    scene.add(kbCableMesh);

    const mp = mouseGrp.position;
    const mpts = [
      new THREE.Vector3(mp.x, 0.09, mp.z + 0.21),
      new THREE.Vector3(mp.x + 0.10, 0.05, mp.z - 0.15),
      new THREE.Vector3(mp.x + 0.03, 0.04, mp.z - 0.85),
      new THREE.Vector3(0.7, 0.05, -0.65),
      new THREE.Vector3(0.34, 0.2, -0.82),
      new THREE.Vector3(0.30, 0.26, -0.845),
    ];
    mouseCableMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mpts), 200, 0.011, 8), M.cable);
    mouseCableMesh.castShadow = true;
    scene.add(mouseCableMesh);
    shadowDirty = true;
  }

  // ---- FLOOR / GRID / DUST / LIGHT SHAFT ----
  const floorMat = new THREE.MeshStandardMaterial({ color: initTheme.floor, map: floorTex, roughness: 0.95 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(18, 48), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.visible = !S.transparentBg;
  floor.userData.noWire = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(12, 24, initTheme.grid, initTheme.grid);
  grid.material.transparent = true;
  grid.material.opacity = 0.35;
  grid.position.y = 0.0015;
  grid.visible = S.grid;
  grid.userData.noWire = true;
  scene.add(grid);

  const DUST_N = 350;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(DUST_N * 3), dustSeed = new Float32Array(DUST_N);
  for (let i = 0; i < DUST_N; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 6;
    dustPos[i * 3 + 1] = Math.random() * 3.2;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 6;
    dustSeed[i] = Math.random() * 100;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    size: 0.035, map: dustTex, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, opacity: initTheme.dustOp * S.atmo, color: initTheme.dust,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.visible = !S.transparentBg;
  dust.userData.noWire = true;
  scene.add(dust);

  // NaN-safe volumetric light shaft shader
  const shaftMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(initTheme.shaft) }, uOp: { value: initTheme.shaftOp * S.atmo } },
    vertexShader: `
      varying vec2 vUv; varying vec3 vN, vV;
      void main() {
        vUv = uv;
        vN = normalMatrix * normal;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOp;
      varying vec2 vUv; varying vec3 vN, vV;
      void main() {
        float y = max(vUv.y, 0.0001);
        float a = pow(y, 1.7) * smoothstep(0.0, 0.15, vUv.y);
        float nLen = length(vN);
        float vLen = length(vV);
        float ndv = (nLen > 0.0001 && vLen > 0.0001) ? abs(dot(vN / nLen, vV / vLen)) : 0.0;
        float f = pow(max(ndv, 0.0001), 1.6);
        gl_FragColor = vec4(uColor, clamp(a * f * uOp, 0.0, 1.0));
      }
    `,
  });
  const shaft = new THREE.Mesh(new THREE.ConeGeometry(1.7, 5.0, 32, 1, true), shaftMat);
  shaft.visible = !S.transparentBg;
  shaft.userData.noWire = true;
  scene.add(shaft);

  function updateShaft() {
    const tgt = new THREE.Vector3(0, 0.7, 0);
    const D = keyLight.position.clone().sub(tgt).normalize();
    shaft.position.copy(tgt).addScaledVector(D, 2.7);
    shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D);
  }

  function placeKeyLight() {
    const az = (S.lightAng * Math.PI) / 180, el = (40 * Math.PI) / 180, R = 5.5;
    keyLight.position.set(Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R + 0.7, Math.cos(az) * Math.cos(el) * R);
    updateShaft();
    shadowDirty = true;
  }

  // Collect wireframe-able materials
  const solidMats = new Set();
  scene.traverse((o) => {
    if (o.isMesh && !o.userData.noWire) {
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => solidMats.add(m));
    }
  });
  solidMats.add(M.cable);

  // ---- POSTPROCESSING (Safe FBO without multisampled HalfFloat bug) ----
  const initW = Math.max(container.clientWidth || 640, 2);
  const initH = Math.max(container.clientHeight || 480, 2);
  const canHalfFloat = renderer.capabilities.isWebGL2 && !!renderer.extensions.get('EXT_color_buffer_float');
  const rt = new THREE.WebGLRenderTarget(initW, initH, {
    type: canHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
    samples: 0,
  });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(initW, initH), S.glow, 0.55, 0.8);
  composer.addPass(bloom);
  const grainPass = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, amount: { value: S.grain ? 0.055 : 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float time, amount; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7))+time*43.7)*43758.5453); }
      void main(){
        vec4 c = texture2D(tDiffuse, vUv);
        c.rgb += (hash(vUv * vec2(1920.0, 1080.0)) - 0.5) * amount;
        float d = distance(vUv, vec2(0.5));
        c.rgb *= mix(1.0, smoothstep(0.85, 0.30, d), 0.32);
        gl_FragColor = c;
      }
    `,
  });
  composer.addPass(grainPass);
  composer.addPass(new OutputPass());

  // ---- RESIZE & QUALITY ----
  function qualitySettings() {
    const dpr = window.devicePixelRatio || 1;
    if (S.quality === 'low') return { pr: Math.min(dpr, 1), shadow: 1024 };
    if (S.quality === 'medium') return { pr: Math.min(dpr, 1.5), shadow: 2048 };
    return { pr: Math.min(dpr, 2), shadow: 2048 };
  }

  let lastW = 0, lastH = 0;
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    lastW = w;
    lastH = h;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.setSize(w, h);
    camera.aspect = w / h;
    // Only widen FOV on square/narrow containers so desktop keeps full crisp scale while mobile avoids clipping
    const minAspect = 1.05;
    if (camera.aspect < minAspect) {
      const halfBase = THREE.MathUtils.degToRad(S.fov / 2);
      const halfScaled = Math.atan(Math.tan(halfBase) * (minAspect / Math.max(camera.aspect, 0.45)));
      camera.fov = Math.min(62, THREE.MathUtils.radToDeg(halfScaled * 2));
    } else {
      camera.fov = S.fov;
    }
    const ox = typeof S.viewOffsetX === 'function' ? S.viewOffsetX(w, h) : (Number(S.viewOffsetX) || 0);
    const oy = typeof S.viewOffsetY === 'function' ? S.viewOffsetY(w, h) : (Number(S.viewOffsetY) || 0);
    if (ox !== 0 || oy !== 0) camera.setViewOffset(w, h, ox * w, oy * h, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  function applyQuality() {
    const q = qualitySettings();
    renderer.setPixelRatio(q.pr);
    composer.setPixelRatio(q.pr);
    if (keyLight.shadow.mapSize.x !== q.shadow) {
      keyLight.shadow.mapSize.set(q.shadow, q.shadow);
      if (keyLight.shadow.map) { keyLight.shadow.map.dispose(); keyLight.shadow.map = null; }
    }
    shadowDirty = true;
    resize();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  window.addEventListener('resize', resize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  requestAnimationFrame(resize);

  // ---- STATE & CONTROLS API ----
  let camTween = null;
  let powerAnim = null;
  const presses = [];

  function emit() {
    if (typeof S.onStateChange === 'function') S.onStateChange({ ...S });
  }

  function setView(name, instant = false) {
    const v = VIEWS[name];
    if (!v) return;
    S.view = name;
    if (instant) {
      camTween = null;
      camera.position.set(...v.p);
      controls.target.set(...v.t);
      controls.update();
    } else {
      camTween = {
        t0: performance.now(),
        dur: 900,
        fp: camera.position.clone(),
        tp: new THREE.Vector3(...v.p),
        ft: controls.target.clone(),
        tt: new THREE.Vector3(...v.t),
      };
    }
    emit();
  }

  function setWireframe(enabled) {
    S.wireframe = !!enabled;
    solidMats.forEach((m) => { m.wireframe = S.wireframe; });
    emit();
  }

  function setPower(on) {
    S.power = !!on;
    powerAnim = { t0: performance.now(), dir: S.power ? 1 : -1 };
    drawScreen();
    emit();
  }

  function setScreenMode(mode) {
    if (!['hello', 'desktop', 'diag'].includes(mode)) return;
    S.mode = mode;
    drawScreen();
    emit();
  }

  function setMessage(text) {
    S.message = String(text ?? '').slice(0, 24);
    caretOn = true;
    caretPhase = performance.now();
    drawScreen();
    emit();
  }

  function setFloppy(inserted) {
    S.floppy = !!inserted;
    floppyTgt = S.floppy ? 0.075 : 0.30;
    drawScreen();
    emit();
  }

  function setEnvironment(name) {
    if (!THEMES[name]) return;
    S.env = name;
    themeToObjects(THEMES[name], themeTgt);
    themeTransition = 1;
    emit();
  }

  function setExplode(amount) {
    S.explode = Math.max(0, Math.min(1, Number(amount) || 0));
    keyboard.position.z = 0.78 + 0.55 * S.explode;
    mouseGrp.position.x = 1.02 + 0.5 * S.explode;
    mouseGrp.position.z = 0.72 + 0.15 * S.explode;
    screenAsm.position.z = 0.5 * S.explode;
    rear.position.z = -0.4 * S.explode;
    cablesDirty = true;
    shadowDirty = true;
    emit();
  }

  function setTurntable(speed) {
    S.turntable = Math.max(0, Number(speed) || 0);
    controls.autoRotate = S.turntable > 0.01;
    controls.autoRotateSpeed = S.turntable;
    emit();
  }

  function setGrid(visible) {
    S.grid = !!visible;
    grid.visible = S.grid;
    emit();
  }

  function setBrightness(val) {
    S.brightness = Math.max(0.1, Math.min(2, Number(val) || 1));
    screenOnMat.emissiveIntensity = S.brightness * 1.15;
    emit();
  }

  function setBloom(strength) {
    S.glow = Math.max(0, Math.min(2, Number(strength) || 0));
    bloom.strength = S.glow;
    emit();
  }

  function setFov(fov) {
    S.fov = Math.max(20, Math.min(80, Number(fov) || 38));
    camera.fov = S.fov;
    camera.updateProjectionMatrix();
    emit();
  }

  function setGrain(enabled) {
    S.grain = !!enabled;
    grainPass.uniforms.amount.value = S.grain ? 0.055 : 0;
    emit();
  }

  function applyAtmo() {
    if (scene.fog) scene.fog.density = themeCur.fog * (0.4 + 0.6 * S.atmo);
    dustMat.opacity = themeCur.dustOp * S.atmo;
    shaftMat.uniforms.uOp.value = themeCur.shaftOp * S.atmo;
  }

  function update(opts = {}) {
    if ('view' in opts) setView(opts.view);
    if ('wireframe' in opts) setWireframe(opts.wireframe);
    if ('power' in opts) setPower(opts.power);
    if ('mode' in opts) setScreenMode(opts.mode);
    if ('message' in opts) setMessage(opts.message);
    if ('floppy' in opts) setFloppy(opts.floppy);
    if ('env' in opts) setEnvironment(opts.env);
    if ('explode' in opts) setExplode(opts.explode);
    if ('turntable' in opts) setTurntable(opts.turntable);
    if ('grid' in opts) setGrid(opts.grid);
    if ('brightness' in opts) setBrightness(opts.brightness);
    if ('glow' in opts) setBloom(opts.glow);
    if ('fov' in opts) setFov(opts.fov);
    if ('grain' in opts) setGrain(opts.grain);
    if ('keyInt' in opts) S.keyInt = Number(opts.keyInt);
    if ('warmth' in opts) S.warmth = Number(opts.warmth);
    if ('lightAng' in opts) { S.lightAng = Number(opts.lightAng); placeKeyLight(); }
    if ('atmo' in opts) { S.atmo = Number(opts.atmo); applyAtmo(); }
    if ('quality' in opts) { S.quality = opts.quality; applyQuality(); }
  }

  // ---- INTERACTION ----
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let downPos = null, downTime = 0, hovered = null, lastHover = 0;

  function pick(ev) {
    const r = canvas.getBoundingClientRect();
    ptr.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    ptr.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObjects(interactives, false);
    return hits.length ? hits[0].object : null;
  }

  function pressKey(km) {
    presses.push({ m: km, t0: performance.now(), base: km.userData.baseY ?? km.position.y });
  }

  function activate(o) {
    const t = o.userData.type;
    if (t === 'key') {
      pressKey(o);
      const k = o.userData.def;
      if (k.physKey === 'Backspace') setMessage(S.message.slice(0, -1));
      else if (k.char) {
        if (S.mode !== 'hello') setScreenMode('hello');
        if (S.message.length < 24) setMessage(S.message + k.char);
      }
    } else if (t === 'mousebtn') {
      presses.push({ m: o, t0: performance.now(), base: o.userData.baseY });
      const modes = ['hello', 'desktop', 'diag'];
      setScreenMode(modes[(modes.indexOf(S.mode) + 1) % 3]);
    } else if (t === 'screen') {
      const modes = ['hello', 'desktop', 'diag'];
      setScreenMode(modes[(modes.indexOf(S.mode) + 1) % 3]);
    } else if (t === 'floppy') {
      setFloppy(!S.floppy);
    } else if (t === 'power') {
      setPower(!S.power);
    } else if (t === 'brightness') {
      const steps = [0.4, 0.8, 1.2, 1.6];
      const i = steps.findIndex((v) => v > S.brightness + 0.01);
      setBrightness(steps[i === -1 ? 0 : i]);
    }
  }

  const onControlStart = () => { camTween = null; controls.autoRotate = false; canvas.style.cursor = 'grabbing'; };
  const onControlEnd = () => { controls.autoRotate = S.turntable > 0.01; canvas.style.cursor = 'grab'; };
  controls.addEventListener('start', onControlStart);
  controls.addEventListener('end', onControlEnd);

  const onPointerDown = (ev) => { downPos = [ev.clientX, ev.clientY]; downTime = performance.now(); };
  const onPointerUp = (ev) => {
    if (!S.interactive || !downPos) return;
    if (Math.hypot(ev.clientX - downPos[0], ev.clientY - downPos[1]) < 6 && performance.now() - downTime < 400) {
      const o = pick(ev);
      if (o) activate(o);
    }
    downPos = null;
  };
  const onPointerMove = (ev) => {
    if (!S.interactive) return;
    const now = performance.now();
    if (now - lastHover < 60) return;
    lastHover = now;
    const o = pick(ev);
    if (hovered && hovered !== o) {
      if (hovered.userData.mat) hovered.userData.mat.emissive.setHex(0);
      hovered = null;
    }
    if (o && o !== hovered) {
      hovered = o;
      if (o.userData.mat) o.userData.mat.emissive.setHex(0x201c14);
    }
    canvas.style.cursor = o ? 'pointer' : 'grab';
  };
  const onKeyDown = (e) => {
    if (!S.keyboardInput) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey) return;
    const km = physMap[e.key] || physMap[e.key.toLowerCase?.()];
    if (km) pressKey(km);
    if (e.key === 'Backspace') { e.preventDefault(); setMessage(S.message.slice(0, -1)); }
    else if (e.key === ' ') { e.preventDefault(); if (S.message.length < 24) setMessage(S.message + ' '); }
    else if (e.key.length === 1 && /[a-zA-Z0-9.,!?'-]/.test(e.key)) {
      if (S.mode !== 'hello') setScreenMode('hello');
      if (S.message.length < 24) setMessage(S.message + e.key);
    }
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('keydown', onKeyDown);

  // ---- MAIN LOOP ----
  const clock = new THREE.Clock();
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const coolC = new THREE.Color(0xdfe8ff), warmC = new THREE.Color(0xffd9a8), tmpC = new THREE.Color();
  const contactMats = [];
  scene.traverse((o) => { if (o.isMesh && o.material.map === contactTex) contactMats.push(o.material); });

  let rafId = 0;
  let disposed = false;

  function animate() {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime, now = performance.now();

    if (themeTransition > 0) {
      const k = 1 - Math.exp(-dt * 5);
      let maxd = 0;
      for (const key of ['bg', 'floor', 'keyTint', 'rim', 'fill', 'hemiSky', 'hemiGnd', 'dust', 'shaft', 'grid']) {
        themeCur[key].lerp(themeTgt[key], k);
        maxd = Math.max(maxd, Math.abs(themeCur[key].r - themeTgt[key].r));
      }
      for (const key of ['fog', 'keyMul', 'rimInt', 'fillInt', 'hemiInt', 'exposure', 'envInt', 'dustOp', 'shaftOp', 'shadowOp']) {
        themeCur[key] += (themeTgt[key] - themeCur[key]) * k;
      }
      if (!S.transparentBg && scene.background) scene.background.copy(themeCur.bg);
      if (scene.fog) scene.fog.color.copy(themeCur.bg);
      floorMat.color.copy(themeCur.floor);
      hemi.color.copy(themeCur.hemiSky);
      hemi.groundColor.copy(themeCur.hemiGnd);
      hemi.intensity = themeCur.hemiInt;
      rimLight.color.copy(themeCur.rim);
      rimLight.intensity = themeCur.rimInt;
      fillLight.color.copy(themeCur.fill);
      fillLight.intensity = themeCur.fillInt;
      renderer.toneMappingExposure = themeCur.exposure;
      dustMat.color.copy(themeCur.dust);
      shaftMat.uniforms.uColor.value.copy(themeCur.shaft);
      grid.material.color.copy(themeCur.grid);
      solidMats.forEach((m) => { if ('envMapIntensity' in m) m.envMapIntensity = themeCur.envInt; });
      contactMats.forEach((m) => { m.opacity = themeCur.shadowOp; });
      applyAtmo();
      if (maxd < 0.004) themeTransition = 0;
    }

    tmpC.copy(coolC).lerp(warmC, S.warmth).lerp(themeCur.keyTint, 0.45);
    keyLight.color.copy(tmpC);
    keyLight.intensity = S.keyInt * themeCur.keyMul;

    if (camTween) {
      const p = Math.min(1, (now - camTween.t0) / camTween.dur), e = easeIO(p);
      camera.position.lerpVectors(camTween.fp, camTween.tp, e);
      controls.target.lerpVectors(camTween.ft, camTween.tt, e);
      if (p >= 1) camTween = null;
    }
    controls.update();

    if (Math.abs(floppyOut - floppyTgt) > 0.0005) {
      floppyOut += (floppyTgt - floppyOut) * (1 - Math.exp(-dt * 9));
      diskMesh.position.z = -0.17 + floppyOut;
      flab.position.z = -0.17 + floppyOut + 0.06;
      shutter.position.z = -0.17 + floppyOut - 0.14;
      shadowDirty = true;
    }

    for (let i = presses.length - 1; i >= 0; i--) {
      const p = presses[i], k = (now - p.t0) / 140;
      if (k >= 1) { p.m.position.y = p.base; presses.splice(i, 1); }
      else p.m.position.y = p.base - Math.sin(Math.PI * k) * 0.012;
    }

    if (powerAnim) {
      const k = (now - powerAnim.t0) / (powerAnim.dir > 0 ? 550 : 200);
      if (powerAnim.dir > 0) {
        screenMesh.material = screenOnMat;
        screenMesh.scale.y = Math.max(0.02, Math.min(1, k * 2.2));
        const flick = k < 0.7 ? 0.4 + Math.random() * 0.6 : 1;
        screenOnMat.emissiveIntensity = S.brightness * 1.15 * Math.min(1, k * 1.4) * flick;
        M.led.emissiveIntensity = 2;
        if (k >= 1) { screenMesh.scale.y = 1; screenOnMat.emissiveIntensity = S.brightness * 1.15; powerAnim = null; drawScreen(); }
      } else {
        screenMesh.scale.y = Math.max(0.02, 1 - k);
        screenOnMat.emissiveIntensity = S.brightness * (1 + k * 3);
        if (k >= 1) { screenMesh.material = M.screenOff; screenMesh.scale.y = 1; M.led.emissiveIntensity = 0; powerAnim = null; }
      }
    }

    if (S.power && (S.mode === 'hello' || S.mode === 'diag')) {
      const on = Math.floor((now - caretPhase) / 500) % 2 === 0;
      if (on !== caretOn) { caretOn = on; drawScreen(); }
    }

    const dp = dustGeo.attributes.position.array;
    for (let i = 0; i < DUST_N; i++) {
      dp[i * 3 + 1] += dt * (0.02 + (dustSeed[i] % 7) * 0.004);
      dp[i * 3] += Math.sin(t * 0.3 + dustSeed[i]) * 0.0006;
      if (dp[i * 3 + 1] > 3.2) dp[i * 3 + 1] = 0;
    }
    dustGeo.attributes.position.needsUpdate = true;

    if (cablesDirty) { buildCables(); cablesDirty = false; }
    if (shadowDirty) { renderer.shadowMap.needsUpdate = true; shadowDirty = false; }
    if (container.clientWidth !== lastW || container.clientHeight !== lastH) resize();
    grainPass.uniforms.time.value = t;

    if (S.transparentBg) renderer.render(scene, camera);
    else composer.render();
  }

  // Initial sync
  placeKeyLight();
  setExplode(S.explode);
  setWireframe(S.wireframe);
  screenMesh.material = S.power ? screenOnMat : M.screenOff;
  M.led.emissiveIntensity = S.power ? 2 : 0;
  solidMats.forEach((m) => { if ('envMapIntensity' in m) m.envMapIntensity = initTheme.envInt; });
  contactMats.forEach((m) => { m.opacity = initTheme.shadowOp; });
  applyQuality();
  drawScreen();
  animate();

  // ---- CLEANUP ----
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(rafId);
    ro.disconnect();
    window.removeEventListener('resize', resize);
    if (window.visualViewport) window.visualViewport.removeEventListener('resize', resize);
    controls.removeEventListener('start', onControlStart);
    controls.removeEventListener('end', onControlEnd);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('keydown', onKeyDown);
    controls.dispose();

    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          for (const k in m) {
            if (m[k] && m[k].isTexture) m[k].dispose();
          }
          m.dispose();
        });
      }
    });
    keyGeoCache.forEach((g) => g.dispose());
    envRT.dispose();
    rt.dispose();
    composer.dispose();
    renderer.dispose();
    if (canvas.parentNode === container) container.removeChild(canvas);
  }

  const hitTargets = [computer, keyboard, mouseGrp];
  function hitTest(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    ptr.x = ((clientX - r.left) / r.width) * 2 - 1;
    ptr.y = -((clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObjects(hitTargets, true);
    return hits.some((h) => !h.object.userData.noWire || h.object.userData.type === 'screen');
  }

  return {
    setView,
    setWireframe,
    setPower,
    setScreenMode,
    setMessage,
    setFloppy,
    setEnvironment,
    setExplode,
    setTurntable,
    setGrid,
    setBrightness,
    setBloom,
    setFov,
    setGrain,
    update,
    hitTest,
    canvas,
    getState: () => ({ ...S }),
    exportPNG: () => { composer.render(); return renderer.domElement.toDataURL('image/png'); },
    dispose,
  };
}
