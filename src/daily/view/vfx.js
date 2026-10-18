import * as THREE from 'three';
import { cellX, cellZ, PANEL_W, PANEL_D, toon } from './stage.js';

// GridWars Daily's effects, drawn to be read at a glance like the original's sprites: solid shapes in flat,
// saturated element colours, outlined where they move, and nothing that glares over the fighters.
//
// - Telegraphs come first: a panel about to be hit blinks yellow, faster as the hit nears, and red at the
//   last moment, framed in ink so it stands out on red panels as well as blue; drops show a target on their
//   panel; claw marks score the panels they will strike.
// - Every spell gets a look from its shape (a shot along a row, a wave along the floor, a lob, a drop, a
//   zone), and the bosses' signature attacks their own (saw blades, torpedo fish, fire towers, beams).
// - Hits and blasts are short, crisp bursts: an impact star, a ring and a few solid chips.

export const PX = PANEL_W / 40; // one pixel of the 2D game's 40-px panels, in world units

// The original's element colours (src/render/battleView.js), and the bosses' signature ones.
const EL = { null: '#e8eeff', fire: '#ff8a4a', aqua: '#6ac8ff', elec: '#ffe85a', wood: '#7ae07a' };
const TYPE_COLOR = {
  voidwave: '#a05aff', voidbeam: '#a05aff', nullshot: '#a05aff', voidland: '#a05aff',
  sabrewave: '#ff4a6a', sawblade: '#e8eef8', piston: '#ffb04a', petals: '#ff8ac8', roots: '#7ae07a',
  arcbolt: '#ffe85a', tidebubble: '#6ac8ff', torpedofish: '#5ab0ff', tidegeyser: '#bff0ff',
  firetower2: '#ff6a2a', pyreflame: '#ff8a4a', flamejet: '#ff6a2a', pounce: '#ffffff', briarthorn: '#7ae07a',
  reflect: '#ff5ae0', buster: '#ffe85a',
};
const WARN = new THREE.Color('#ffe14a');
const DANGER = new THREE.Color('#ff3a3a');
const GROUND = new Set(['shockwave', 'voidwave', 'gloopwave', 'icewave', 'lavawave', 'mudwave', 'wave', 'eruption']);

// Flat colour, no lighting, no outline: telegraph tiles and bursts.
function flat(color, opacity = 1) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide });
  m.userData.outlineParameters = { visible: false };
  return m;
}
// A solid thing in the fight: toon shaded and outlined like the navis.
const solid = (color) => toon({ color });

// A tile's look: white with an ink frame, tinted by its material's colour (the frame stays ink).
let tileTex = null;
function tileTexture() {
  if (tileTex) return tileTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#140a20';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#ffffff';
  g.fillRect(5, 5, 54, 54);
  tileTex = new THREE.CanvasTexture(c);
  tileTex.colorSpace = THREE.SRGBColorSpace;
  return tileTex;
}

// ---------------------------------------------------------------- particles: solid chips

const PARTICLE_VERT = `attribute float size; attribute float alpha; attribute vec3 tint; varying float vAlpha; varying vec3 vTint;
void main() { vAlpha = alpha; vTint = tint; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * 300.0 / -mv.z; gl_Position = projectionMatrix * mv; }`;
const PARTICLE_FRAG = `varying float vAlpha; varying vec3 vTint;
void main() { vec2 p = gl_PointCoord - 0.5; if (max(abs(p.x), abs(p.y)) > 0.5) discard; if (vAlpha < 0.5) discard; gl_FragColor = vec4(vTint, 1.0); }`;

class Particles {
  constructor(scene, max = 1200) {
    this.max = max;
    this.n = 0;
    this.p = new Float32Array(max * 3);
    this.v = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.age = new Float32Array(max);
    this.size0 = new Float32Array(max);
    this.grav = new Float32Array(max);
    const geo = (this.geo = new THREE.BufferGeometry());
    this.pos = new THREE.BufferAttribute(new Float32Array(max * 3), 3);
    this.sizeA = new THREE.BufferAttribute(new Float32Array(max), 1);
    this.alphaA = new THREE.BufferAttribute(new Float32Array(max), 1);
    this.tintA = new THREE.BufferAttribute(new Float32Array(max * 3), 3);
    for (const a of [this.pos, this.sizeA, this.alphaA, this.tintA]) a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.pos);
    geo.setAttribute('size', this.sizeA);
    geo.setAttribute('alpha', this.alphaA);
    geo.setAttribute('tint', this.tintA);
    const mat = new THREE.ShaderMaterial({ vertexShader: PARTICLE_VERT, fragmentShader: PARTICLE_FRAG });
    mat.userData.outlineParameters = { visible: false };
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.c = new THREE.Color();
  }

  // Square chips that fly out and vanish (no fading glow).
  emit(x, y, z, { n = 6, speed = 2, up = 1, color = '#ffffff', size = 0.12, life = 0.35, gravity = 6, dir = null } = {}) {
    this.c.set(color);
    for (let i = 0; i < n; i++) {
      if (this.n >= this.max) return;
      const k = this.n++;
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.5 + Math.random() * 0.7);
      let vx = Math.cos(a) * s;
      let vz = Math.sin(a) * s * 0.5;
      let vy = up * (0.6 + Math.random());
      if (dir) {
        vx = dir[0] * s + (Math.random() - 0.5) * s * 0.4;
        vy = dir[1] * s + (Math.random() - 0.5) * s * 0.4;
        vz = dir[2] * s + (Math.random() - 0.5) * s * 0.4;
      }
      this.p.set([x, y, z], k * 3);
      this.v.set([vx, vy, vz], k * 3);
      this.life[k] = life * (0.7 + Math.random() * 0.5);
      this.age[k] = 0;
      this.size0[k] = size * (0.7 + Math.random() * 0.6);
      this.grav[k] = gravity;
      this.tintA.setXYZ(k, this.c.r, this.c.g, this.c.b);
    }
  }

  update(dt) {
    let w = 0;
    for (let i = 0; i < this.n; i++) {
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) continue;
      if (w !== i) {
        this.p.copyWithin(w * 3, i * 3, i * 3 + 3);
        this.v.copyWithin(w * 3, i * 3, i * 3 + 3);
        this.life[w] = this.life[i];
        this.age[w] = this.age[i];
        this.size0[w] = this.size0[i];
        this.grav[w] = this.grav[i];
        this.tintA.setXYZ(w, this.tintA.getX(i), this.tintA.getY(i), this.tintA.getZ(i));
      }
      const j = w * 3;
      this.v[j + 1] -= this.grav[w] * dt;
      this.p[j] += this.v[j] * dt;
      this.p[j + 1] = Math.max(0.02, this.p[j + 1] + this.v[j + 1] * dt);
      this.p[j + 2] += this.v[j + 2] * dt;
      const k = this.age[w] / this.life[w];
      this.pos.setXYZ(w, this.p[j], this.p[j + 1], this.p[j + 2]);
      this.sizeA.setX(w, this.size0[w] * (1 - k * 0.5));
      this.alphaA.setX(w, 1);
      w++;
    }
    this.n = w;
    this.geo.setDrawRange(0, w);
    for (const a of [this.pos, this.sizeA, this.alphaA, this.tintA]) a.needsUpdate = true;
  }
}

class Burst {
  constructor(obj, life, update) {
    this.obj = obj;
    this.life = life;
    this.age = 0;
    this.update = update;
  }
}

// ---------------------------------------------------------------- shapes

function starShape(points = 8, inner = 0.42) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2;
    const r = i % 2 ? inner : 1;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(s);
}

const geo = {
  orb: new THREE.SphereGeometry(1, 16, 12),
  ring: new THREE.RingGeometry(0.78, 1, 32),
  quad: new THREE.PlaneGeometry(1, 1),
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
  cone: new THREE.ConeGeometry(1, 1, 10),
  star: starShape(),
  saw: (() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = i % 2 ? 0.78 : 1;
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.25, 0, Math.PI * 2, true);
    s.holes.push(hole);
    return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false });
  })(),
  crescent: new THREE.RingGeometry(0.6, 1, 24, 1, -Math.PI / 2.2, Math.PI / 1.1),
  claw: (() => {
    // Three slash marks across a panel.
    const g = [];
    for (let i = -1; i <= 1; i++) {
      const b = new THREE.PlaneGeometry(0.1, PANEL_D * 0.8);
      b.rotateZ(0.5);
      b.translate(i * 0.32, 0, 0);
      g.push(b);
    }
    return mergeFlat(g);
  })(),
  reticle: (() => {
    const parts = [new THREE.RingGeometry(0.42, 0.5, 32)];
    for (const [w, h, x, y] of [[0.06, 0.32, 0, 0.62], [0.06, 0.32, 0, -0.62], [0.32, 0.06, 0.62, 0], [0.32, 0.06, -0.62, 0]]) parts.push(new THREE.PlaneGeometry(w, h).translate(x, y, 0));
    return mergeFlat(parts);
  })(),
};

// Merge flat geometries (positions only) into one.
function mergeFlat(list) {
  const pos = [];
  const idx = [];
  let base = 0;
  for (const g of list) {
    const ng = g.index ? g : g.toNonIndexed();
    const p = ng.attributes.position;
    for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i));
    if (ng.index) for (let i = 0; i < ng.index.count; i++) idx.push(base + ng.index.getX(i));
    else for (let i = 0; i < p.count; i++) idx.push(base + i);
    base += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setIndex(idx);
  return out;
}

function colorOf(s) {
  return TYPE_COLOR[s.type] ?? EL[s.element] ?? EL.null;
}

// A telegraph's blink: on/off, faster as the hit nears (from every 10 frames to every 3 or 4, never a
// strobe), red in the last quarter and solid at the very end.
function blink(k, t) {
  const rate = 3 + 6 * k; // blinks per second
  return { on: Math.floor(t * rate * 2) % 2 === 0 || k > 0.92, color: k > 0.75 ? DANGER : WARN };
}

// ---------------------------------------------------------------- spells

class SpellView {
  constructor(vfx, s) {
    this.vfx = vfx;
    this.group = new THREE.Group();
    vfx.scene.add(this.group);
    this.color = colorOf(s);
    this.kind = kindOf(s);
    this.mats = [];
    this.build(s);
  }

  mesh(geometry, material, parent = this.group) {
    const m = new THREE.Mesh(geometry, material);
    parent.add(m);
    this.mats.push(material);
    return m;
  }

  // A flat, ink-framed square over a panel (telegraphs and zones).
  tile(c, r, color, opacity) {
    const m = flat(color, opacity);
    m.map = tileTexture();
    const t = this.mesh(geo.quad, m, this.vfx.scene);
    t.rotation.x = -Math.PI / 2;
    t.scale.set(PANEL_W * 0.86, PANEL_D * 0.82, 1);
    t.position.set(cellX(c), 0.03, cellZ(r));
    (this.tiles ??= []).push(t);
    return t;
  }

  build(s) {
    const c = this.color;
    switch (this.kind) {
      case 'saw':
        this.core = this.mesh(geo.saw, solid('#dfe6f2'));
        this.core.scale.setScalar(0.32);
        break;
      case 'fish': {
        this.core = new THREE.Group();
        this.group.add(this.core);
        const body = this.mesh(geo.orb, solid('#3a8ad8'), this.core);
        body.scale.set(0.42, 0.16, 0.14);
        const fin = this.mesh(new THREE.ConeGeometry(0.12, 0.22, 4), solid('#ffd25a'), this.core);
        fin.rotation.z = Math.PI / 2;
        fin.position.x = -0.44;
        const eye = this.mesh(geo.orb, flat('#ffffff'), this.core);
        eye.scale.setScalar(0.035);
        eye.position.set(0.28, 0.04, 0.1);
        this.mark = this.tile(s.col, s.row, '#ffe14a', 0.88);
        break;
      }
      case 'pillar':
        this.core = this.mesh(geo.cone, solid('#ff6a2a'));
        this.inner = this.mesh(geo.cone, solid('#ffd25a'));
        this.mark = this.tile(s.col, s.row, '#ffe14a', 0.88);
        break;
      case 'beam':
        this.core = this.mesh(geo.box, solid(c));
        this.inner = this.mesh(geo.box, flat('#f0e0ff'));
        break;
      case 'crescent':
        this.core = this.mesh(geo.crescent, solid(c));
        this.core.scale.set(0.5, 0.7, 1);
        break;
      case 'ground':
        this.core = this.mesh(geo.cone, solid(c));
        this.core.scale.set(0.3, 0.6, 0.3);
        break;
      case 'lob':
        this.core = this.mesh(geo.orb, solid(c));
        this.core.scale.setScalar(0.16);
        if (s.data.target) {
          this.mark = this.mesh(geo.reticle, flat('#ffe14a'), this.vfx.scene);
          this.mark.rotation.x = -Math.PI / 2;
          this.mark.position.set(cellX(s.data.target.col), 0.04, cellZ(s.data.target.row));
        }
        break;
      case 'drop':
        this.tile(s.col, s.row, '#ffe14a', 0.88);
        this.mark = this.mesh(geo.reticle, flat('#ffffff'), this.vfx.scene);
        this.mark.rotation.x = -Math.PI / 2;
        this.mark.position.set(cellX(s.col), 0.05, cellZ(s.row));
        this.core = this.mesh(s.type === 'piston' ? geo.box : geo.orb, solid(s.type === 'piston' ? '#ffb04a' : c));
        this.core.visible = false;
        break;
      case 'warn':
        for (const [cc, rr] of s.data.cells ?? [[s.col, s.row]]) this.tile(cc, rr, '#ffe14a', 0.88);
        break;
      case 'zone':
        for (const [cc, rr] of s.data.cells ?? [[s.col, s.row]]) this.tile(cc, rr, c, 0.8);
        break;
      case 'claw':
        this.core = this.mesh(geo.claw, flat('#ff3a3a', 0.85), this.vfx.scene);
        this.core.rotation.x = -Math.PI / 2;
        this.core.position.set(cellX(s.col), 0.05, cellZ(s.row));
        break;
      case 'dash':
        this.core = this.mesh(geo.box, flat('#ffffff', 0.55));
        this.core.scale.set(1.2, 0.5, 0.25);
        break;
      default: {
        // A shot: a solid ball in its colour, a little long along its path.
        const big = /cannon|charge|plasma|bubble|tide|meteor|ball|bomb/.test(s.type);
        const r = big ? 0.15 : 0.1;
        this.core = this.mesh(geo.orb, solid(c));
        this.core.scale.set(r * 1.3, r, r);
        break;
      }
    }
  }

  update(s, t) {
    const x = cellX(s.x ?? s.col);
    const z = cellZ(s.y ?? s.row);
    const y = (s.z ?? 0) * PX;
    const k = s.data?.progress ?? 0;
    switch (this.kind) {
      case 'saw':
        this.group.position.set(x, 0.75, z);
        this.core.rotation.z = t * 18 * (s.dir ?? 1);
        break;
      case 'fish': {
        const surfacing = s.data.phase === 'surface';
        this.group.position.set(x, surfacing ? 0.12 + Math.sin(t * 30) * 0.03 : 0.32, z);
        this.core.scale.x = s.dir < 0 ? -1 : 1;
        const b = blink(k, t);
        this.mark.visible = surfacing && b.on;
        this.mark.material.color.copy(b.color);
        break;
      }
      case 'pillar': {
        const rising = s.data.phase === 'rise';
        const h = rising ? 0.25 + 0.5 * k : 1.9 + Math.sin(t * 20) * 0.08;
        this.group.position.set(cellX(s.col), 0, cellZ(s.y ?? s.row));
        this.core.scale.set(0.42, h, 0.42);
        this.core.position.y = h / 2;
        this.inner.scale.set(0.22, h * 0.7, 0.22);
        this.inner.position.y = h * 0.35;
        const b = blink(k, t);
        this.mark.visible = rising && b.on;
        this.mark.material.color.copy(b.color);
        this.mark.position.set(cellX(s.col), 0.03, cellZ(s.y ?? s.row));
        break;
      }
      case 'beam': {
        const from = s.data.fromCol ?? s.col;
        const dir = s.data.dir ?? -1;
        const end = dir < 0 ? -0.5 : 5.5;
        const len = Math.abs(cellX(end) - cellX(from));
        this.group.position.set((cellX(from) + cellX(end)) / 2, 0.75, cellZ(s.row));
        this.core.scale.set(len, 0.5, 0.42);
        this.inner.scale.set(len, 0.16, 0.44);
        break;
      }
      case 'crescent':
        this.group.position.set(x, 0.75, z);
        this.core.rotation.y = s.dir < 0 ? Math.PI : 0;
        break;
      case 'ground':
        this.group.position.set(cellX(s.col), 0.3, z);
        this.core.scale.y = 0.6 + Math.sin(t * 30) * 0.06;
        break;
      case 'lob':
        this.core.position.set(x, 0.3 + y, z);
        if (this.mark) this.mark.rotation.z = t * 2;
        break;
      case 'drop': {
        const b = blink(k, t);
        for (const tile of this.tiles) {
          tile.visible = b.on && !s.data.landed;
          tile.material.color.copy(b.color);
        }
        this.mark.visible = !s.data.landed;
        this.mark.scale.setScalar(Math.max(0.55, 1.15 - 0.6 * k));
        this.mark.rotation.z = t * 2;
        if (s.type === 'piston' || s.type === 'nullshot' || s.type === 'meteor' || s.type === 'kitemeteor') {
          // The thing falling: in sight over the last stretch of the telegraph.
          const fall = Math.max(0, (k - 0.55) / 0.45);
          this.core.visible = !s.data.landed && fall > 0;
          this.core.position.set(cellX(s.col), 0.3 + (1 - fall) * 4, cellZ(s.row));
          this.core.scale.setScalar(s.type === 'piston' ? 0.32 : 0.2);
        }
        if (s.data.landed && !this.landed) {
          this.landed = true;
          this.vfx.impact(s, cellX(s.col), cellZ(s.row), this.color);
        }
        break;
      }
      case 'warn': {
        const b = blink(k, t);
        for (const tile of this.tiles) {
          tile.visible = b.on;
          tile.material.color.copy(b.color);
        }
        break;
      }
      case 'zone': {
        const pulse = 0.72 + 0.12 * Math.sin(t * 20);
        for (const tile of this.tiles) {
          tile.material.opacity = pulse;
          if (Math.random() < 0.18) {
            const flame = s.type === 'petals' ? '#ff8ac8' : s.type === 'voidbeam' ? '#a05aff' : Math.random() < 0.5 ? this.color : '#ffd25a';
            this.vfx.particles.emit(tile.position.x + (Math.random() - 0.5) * 0.8, 0.15, tile.position.z + (Math.random() - 0.5) * 0.5, { n: 1, speed: 0.6, up: 2.2, color: flame, size: 0.16, life: 0.4, gravity: -1 });
          }
        }
        break;
      }
      case 'claw': {
        this.core.visible = !s.data.struck;
        this.core.scale.set(0.4 + 0.6 * k, 1, 1);
        this.core.material.color.copy(k > 0.75 ? DANGER : WARN);
        if (s.data.struck && !this.struck) {
          this.struck = true;
          this.vfx.slash(cellX(s.col), 0.6, cellZ(s.row), '#ff5a5a', -1);
        }
        break;
      }
      case 'dash':
        this.group.position.set(x, 0.7, z);
        break;
      default:
        this.group.position.set(x, 0.72 + y, z);
        break;
    }
  }

  end() {
    this.group.removeFromParent();
    for (const t of this.tiles ?? []) t.removeFromParent();
    this.mark?.removeFromParent();
    if (this.kind === 'claw') this.core?.removeFromParent();
    for (const m of this.mats) m.dispose();
  }
}

function kindOf(s) {
  const t = s.type;
  if (t === 'sawblade') return 'saw';
  if (t === 'torpedofish') return 'fish';
  if (t === 'firetower2' || t === 'firetower') return 'pillar';
  if (t === 'voidbeam' || t === 'eyebeam') return 'beam';
  if (t === 'sabrewave') return 'crescent';
  if (t === 'rakewarn') return 'claw';
  if (t === 'pounce') return 'dash';
  if (GROUND.has(t)) return 'ground';
  if (s.data?.target) return 'lob';
  if (s.data?.delay !== undefined) return 'drop';
  if (s.data?.cells) return s.hit ? 'zone' : 'warn';
  if (!s.hit) return 'warn';
  if (t === 'flamejet' || t === 'pyreflame' || t === 'petals' || t === 'flames' || t === 'sporecloud' || t === 'tornado') return 'zone';
  return 'shot';
}

// ---------------------------------------------------------------- the effects layer

// Battle events by name: chips (n), a ring, an impact star, a slash, a bolt; shake for the big ones.
const FX = {
  explosion: { color: '#ff8a2a', n: 8, ring: '#ffd25a', star: '#ffe14a' },
  explode: { color: '#ff8a2a', n: 6, ring: '#ffd25a', star: '#ffe14a' },
  bigexplode: { color: '#ff6a2a', n: 12, ring: '#ffd25a', star: '#ffe14a', shake: 3 },
  burst: { color: '#ffffff', n: 5, star: '#ffffff' },
  arcstrike: { color: '#ffe85a', n: 6, bolt: true, star: '#fff6a0' },
  zap: { color: '#ffe85a', n: 4, bolt: true },
  lampzap: { color: '#ffe85a', n: 4, star: '#fff6a0' },
  voltburst: { color: '#ffe85a', n: 8, ring: '#ffe85a' },
  tidesplash: { color: '#6ac8ff', n: 8, up: 3, ring: '#bff0ff' },
  bubblepop: { color: '#bff0ff', n: 4, ring: '#bff0ff' },
  pyreburst: { color: '#ff6a2a', n: 8, up: 2, star: '#ffd25a' },
  emberheal: { color: '#7ae07a', n: 5, up: 2.5, gravity: -1 },
  recover: { color: '#7ae07a', n: 8, up: 3, gravity: -1.5 },
  briarbloom: { color: '#ff8ac8', n: 5, up: 2 },
  rootburst: { color: '#7ae07a', n: 8, up: 3, ring: '#c8ff9a' },
  pistonhit: { color: '#ffd27a', n: 8, ring: '#ffffff', star: '#ffe14a', shake: 3 },
  ironquake: { color: '#c8b48a', n: 6, ring: '#ffe0a8', shake: 2 },
  ironsteam: { color: '#e8eef8', n: 5, up: 1.5, gravity: -0.5 },
  nullburst: { color: '#a05aff', n: 6, ring: '#d0a8ff' },
  voidquake: { color: '#a05aff', n: 12, ring: '#d0a8ff', star: '#e8d8ff', shake: 4 },
  zeroaura: { color: '#a05aff', n: 8, ring: '#a05aff' },
  aurablock: { color: '#a05aff', n: 3, ring: '#d0a8ff' },
  aurabreak: { color: '#ffffff', n: 12, ring: '#ffffff', star: '#e8d8ff', shake: 3 },
  guard: { color: '#6ae8ff', n: 4, ring: '#6ae8ff' },
  warp: { color: '#6ae8ff', n: 6, ring: '#bff8ff', gravity: 0 },
  rakeclaw: { color: '#ff5a5a', n: 3, slash: '#ff8a8a' },
  sabreslash: { color: '#ff5a7a', n: 4, slash: '#ffb0c0' },
  slash: { color: '#ffffff', n: 4, slash: '#bff4ff' },
  howlwave: { ring: '#ffffff' },
  stun: { color: '#ffe85a', n: 4, up: 1.5, gravity: 0 },
  panelfall: { color: '#ff5a7a', n: 3, up: 1 },
  default: { color: '#e8eeff', n: 5, star: '#ffffff' },
};

export class Vfx {
  constructor(stage) {
    this.stage = stage;
    this.scene = stage.scene;
    this.camera = stage.camera;
    this.particles = new Particles(this.scene);
    this.views = new Map(); // spell id -> SpellView
    this.bursts = [];
  }

  sync(b, t, dt) {
    const live = new Set();
    for (const s of b.spells) {
      if (!s.alive) continue;
      live.add(s.id);
      let v = this.views.get(s.id);
      if (!v) this.views.set(s.id, (v = new SpellView(this, s)));
      v.update(s, t, dt);
    }
    for (const [id, v] of this.views) {
      if (live.has(id)) continue;
      v.end();
      this.views.delete(id);
    }
    this.tick(dt);
  }

  tick(dt) {
    this.particles.update(dt);
    for (const bu of this.bursts) {
      bu.age += dt;
      bu.update(Math.min(1, bu.age / bu.life), bu.obj);
    }
    this.bursts = this.bursts.filter((bu) => {
      if (bu.age < bu.life) return true;
      bu.obj.removeFromParent();
      bu.obj.material?.dispose();
      return false;
    });
  }

  clear() {
    for (const v of this.views.values()) v.end();
    this.views.clear();
    for (const bu of this.bursts) bu.obj.removeFromParent();
    this.bursts = [];
    this.particles.n = 0;
  }

  // ---- shapes: crisp, solid, short

  add(obj, life, update) {
    this.scene.add(obj);
    this.bursts.push(new Burst(obj, life, update));
    return obj;
  }

  ring(x, y, z, color, size = 1, life = 0.25, flat3d = true) {
    const m = new THREE.Mesh(geo.ring, flat(color));
    m.position.set(x, y, z);
    if (flat3d) m.rotation.x = -Math.PI / 2;
    else m.lookAt(this.camera.position);
    this.add(m, life, (k, o) => o.scale.setScalar(0.25 + size * k));
  }

  // An impact star facing the camera: pops big, then shrinks away.
  star(x, y, z, color, size = 0.45, life = 0.16) {
    const m = new THREE.Mesh(geo.star, flat(color));
    m.position.set(x, y, z);
    m.lookAt(this.camera.position);
    m.rotation.z = Math.random() * Math.PI;
    this.add(m, life, (k, o) => o.scale.setScalar(size * (k < 0.3 ? 0.6 + k * 1.3 : 1 - (k - 0.3) * 1.2)));
  }

  slash(x, y, z, color, dir = 1) {
    const m = new THREE.Mesh(geo.crescent, flat(color));
    m.position.set(x, y, z);
    m.rotation.set(0, dir < 0 ? Math.PI : 0, -0.6);
    this.add(m, 0.16, (k, o) => {
      o.scale.set(0.55 + 0.25 * k, 0.8 * (1 - k * 0.6), 1);
      o.rotation.z = -0.6 + 1.5 * k;
    });
  }

  bolt(x, z, color) {
    // A jagged column of lightning from the sky to the panel.
    const pts = [];
    for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(x + (i % 2 ? 0.18 : -0.18) * (i < 8 ? 1 : 0), 5 - i * 0.62, z));
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 24, 0.06, 5);
    const m = new THREE.Mesh(g, flat(color));
    this.add(m, 0.14, (k, o) => {
      if (k >= 1) o.geometry.dispose();
    });
  }

  beamShot(c0, c1, row, color, width = 0.07) {
    const x0 = cellX(c0) + 0.4 * Math.sign(c1 - c0);
    const x1 = cellX(Math.max(-0.5, Math.min(5.5, c1)));
    const m = new THREE.Mesh(geo.box, flat(color));
    m.position.set((x0 + x1) / 2, 0.8, cellZ(row));
    m.scale.set(Math.abs(x1 - x0), width, width);
    this.add(m, 0.08, (k, o) => (o.scale.y = o.scale.z = width * (1 - k)));
  }

  impact(s, x, z, color) {
    if (s.type === 'arcbolt') this.bolt(x, z, '#ffe85a');
    if (s.type === 'roots') for (let i = 0; i < 5; i++) this.spike(x + (Math.random() - 0.5) * 0.9, z + (Math.random() - 0.5) * 0.6);
    if (s.type === 'tidegeyser') this.geyser(x, z);
    this.star(x, 0.35, z, '#ffffff', 0.5);
    this.ring(x, 0.05, z, color, 1.0);
  }

  spike(x, z) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.7, 5), solid('#3a8a2a'));
    m.position.set(x, 0, z);
    this.add(m, 0.9, (k, o) => {
      o.position.y = k < 0.2 ? (k / 0.2) * 0.35 : 0.35 - Math.max(0, k - 0.7) * 1.2;
      if (k >= 1) o.geometry.dispose();
    });
  }

  geyser(x, z) {
    const m = new THREE.Mesh(geo.cyl, solid('#8ad8ff'));
    m.position.set(x, 0, z);
    this.add(m, 0.45, (k, o) => {
      const h = 2.2 * Math.sin(k * Math.PI);
      o.scale.set(0.28, Math.max(0.01, h), 0.28);
      o.position.y = h / 2;
    });
    this.particles.emit(x, 0.2, z, { n: 8, speed: 1.2, up: 5, color: '#bff0ff', size: 0.14, life: 0.5, gravity: 9 });
  }

  // A battle event at panel (col, row).
  fx(ev) {
    const name = ev.fx;
    if (name === 'buster' || name === 'chargeshot') {
      const charged = name === 'chargeshot';
      this.beamShot(ev.col, ev.toCol, ev.row, charged ? '#ff6ad8' : '#ffe85a', charged ? 0.2 : 0.06);
      if (ev.hit) this.star(cellX(ev.toCol), 0.8, cellZ(ev.row), charged ? '#ff6ad8' : '#ffe85a', charged ? 0.45 : 0.25);
      return;
    }
    if (ev.col === undefined || ev.row === undefined) return;
    const st = FX[name] ?? FX.default;
    const x = cellX(ev.col);
    const z = cellZ(ev.row);
    if (st.n) this.particles.emit(x, 0.5, z, { n: st.n, speed: 2.2, up: st.up ?? 1, color: st.color, size: 0.13, life: 0.35, gravity: st.gravity ?? 6 });
    if (st.ring) this.ring(x, 0.06, z, st.ring, 1.0);
    if (st.star) this.star(x, 0.55, z, st.star);
    if (st.slash) this.slash(x, 0.7, z, st.slash, ev.dir ?? -1);
    if (st.bolt) this.bolt(x, z, '#ffe85a');
    if (st.shake) this.stage.shake = Math.max(this.stage.shake, st.shake);
  }

  hit(x, y, z, color = '#ffffff', big = false) {
    this.star(x, y, z, color, big ? 0.5 : 0.32);
    this.particles.emit(x, y, z, { n: big ? 6 : 3, speed: 2.2, color, size: 0.1, life: 0.25 });
  }
}
