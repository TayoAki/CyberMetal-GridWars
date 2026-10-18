import * as THREE from 'three';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';

// GridWars Daily's 3D stage: a clean cel-shaded scene with ink outlines, in the spirit of the original's
// crisp sprites: flat, saturated colours, two-tone shading, no glow or bloom, so every move reads at a
// glance. The 6x3 grid sits at the origin, columns along x (the player's side at -x), rows along z (row 0
// at the back), and the camera looks on from the front, so the two navis face each other in profile.
//
// One look for everything (toon shading and outlines) is what lets a player's own model stand beside a
// procedural boss without looking out of place.

export const PANEL_W = 1.5;
export const PANEL_D = 1.1;
export const cellX = (c) => (c - 2.5) * PANEL_W;
export const cellZ = (r) => (r - 1) * PANEL_D;

// Toon shading: three bands, the darkest still well lit, so colours stay full.
let gradient = null;
export function toonGradient() {
  if (gradient) return gradient;
  const data = new Uint8Array([155, 215, 255]);
  gradient = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;
  return gradient;
}

export function toon(params = {}) {
  return new THREE.MeshToonMaterial({ gradientMap: toonGradient(), ...params });
}

// Flat colour: unlit, for eyes, cores, trims and effects. No outline unless asked for.
export function glow(color, params = {}) {
  const m = new THREE.MeshBasicMaterial({ color, ...params });
  m.userData.outlineParameters = { visible: false };
  return m;
}

export class Stage {
  constructor(canvas, { quality = 'high' } = {}) {
    this.canvas = canvas;
    this.quality = quality;
    const renderer = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true }));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 400);
    this.lookAt = new THREE.Vector3(0, 0.75, 0.1);
    this.view = { elevation: 0.5, azimuth: 0, distance: 10, extra: 0 }; // radians, units
    this.shake = 0;
    this.punch = 0;

    // Even, bright light: lit faces show their true colour, shaded ones a clear step darker.
    this.hemi = new THREE.HemisphereLight('#ffffff', '#b8c0dc', 1.65);
    this.key = new THREE.DirectionalLight('#ffffff', 1.55);
    this.key.position.set(-6, 12, 9);
    this.key.castShadow = true;
    this.key.shadow.intensity = 0.55;
    this.key.shadow.mapSize.set(quality === 'low' ? 1024 : 2048, quality === 'low' ? 1024 : 2048);
    Object.assign(this.key.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 40 });
    this.key.shadow.bias = -0.0008;
    this.key.shadow.normalBias = 0.02;
    this.scene.add(this.hemi, this.key, this.key.target);

    this.effect = new OutlineEffect(renderer, { defaultThickness: 0.0045, defaultColor: [0.04, 0.03, 0.08] });
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
  }

  resize() {
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality === 'low' ? 1 : 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // Center the picture on a part of the screen (CSS pixels from the top left), or on all of it (null).
  frameIn(cx = null, cy = null) {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (cx === null) this.camera.clearViewOffset();
    else this.camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h);
    this.camera.updateProjectionMatrix();
  }

  // How far back the camera must sit to fit the whole grid (and the navis standing on it).
  fitDistance() {
    const v = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const h = v * this.aspect;
    const halfWidth = 3 * PANEL_W + 0.6;
    return Math.max(halfWidth / h, 2.2 / v) + this.view.extra;
  }

  // Place the camera: the battle view, or a framing the caller sets (view.target, view.distance).
  aim(t) {
    const v = this.view;
    const dist = v.distance ?? this.fitDistance();
    const target = v.target ?? this.lookAt;
    const ce = Math.cos(v.elevation);
    const shake = this.shake > 0 ? this.shake * 0.05 : 0;
    this.camera.position.set(
      target.x + Math.sin(v.azimuth) * ce * dist + (shake ? Math.sin(t * 91) * shake : 0),
      target.y + Math.sin(v.elevation) * dist + (shake ? Math.cos(t * 73) * shake : 0),
      target.z + Math.cos(v.azimuth) * ce * dist - this.punch,
    );
    this.camera.lookAt(target);
    this.shake = Math.max(0, this.shake - 0.08);
    this.punch *= 0.85;
  }

  render(t) {
    this.aim(t);
    this.effect.render(this.scene, this.camera);
  }

  dispose() {
    this.ro.disconnect();
    this.renderer.dispose();
  }
}
