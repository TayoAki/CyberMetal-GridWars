import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PANEL_W, PANEL_D, cellX, cellZ, toon } from './stage.js';

// The arena: the 6x3 grid of battle panels over a calm, themed backdrop. The panels are the original
// game's (src/render/battleView.js): a red or blue top with a lighter inner square, a darker front face in
// the owner's colour, the same special floors and cracks, so the field reads exactly as it does in Classic.
// update() follows the field every frame: stolen panels change colour, cracked ones crack, broken ones
// open into a pit, grass and ice and lava appear and go.

const TEAM_PAL = {
  red: { top: '#e05454', inner: '#ee7070', face: '#9a2626' },
  blue: { top: '#5272e4', inner: '#7090f0', face: '#26369a' },
};
const SPECIAL = {
  grass: { top: '#3e9e3a', inner: '#56b84a', dark: '#2a7428' },
  ice: { top: '#9adcf8', inner: '#c4f0ff', dark: '#6ab0d8' },
  lava: { top: '#e2541a', inner: '#ff8a2a', dark: '#a02a10' },
  poison: { top: '#7a3aa6', inner: '#9a56c8', dark: '#4e2070' },
  holy: { top: '#f2e2a0', inner: '#fff8d8', dark: '#c8b060' },
  sand: { top: '#d2b06e', inner: '#e4c88a', dark: '#a8864a' },
  metal: { top: '#8a94a6', inner: '#a8b2c4', dark: '#5a6274' },
};
const THICK = 0.34;

const lighten = (hex, k) => `#${new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), k).getHexString()}`;

// ---------------------------------------------------------------- panel tops

// A panel's top as the original draws it, at 8x: the top colour, a lighter inner square with a highlight
// along its top edge, a highlight along the panel's top and left edges, and the floor's own marks.
const tops = new Map();
function top(type, side) {
  const key = `${type}|${side}`;
  if (tops.has(key)) return tops.get(key);
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 144;
  const g = c.getContext('2d');
  const pal = TEAM_PAL[side];
  const sp = SPECIAL[type];
  const topCol = sp ? sp.top : pal.top;
  const inner = sp ? sp.inner : pal.inner;
  const r = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x * 8, y * 8, w * 8, h * 8);
  };
  r(0, 0, 40, 18, topCol);
  r(3, 2, 34, 12, inner);
  r(3, 2, 34, 1, lighten(inner, 0.35));
  r(0, 0, 40, 1, lighten(topCol, 0.3));
  r(0, 0, 1, 18, lighten(topCol, 0.15));
  // Special floors keep a band of the owner's colour, so ownership stays readable.
  if (sp) {
    r(0, 16, 40, 2, pal.top);
    r(0, 0, 1, 18, pal.top);
    r(39, 0, 1, 18, pal.top);
  }
  g.lineCap = 'square';
  const line = (pts, col, w = 8) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x * 8 + 4, y * 8 + 4) : g.moveTo(x * 8 + 4, y * 8 + 4)));
    g.stroke();
  };
  switch (type) {
    case 'cracked':
      line([[7, 2], [14, 8], [11, 14]], '#1a0a10');
      line([[14, 8], [26, 6], [31, 12]], '#1a0a10');
      line([[21, 7], [23, 2]], '#1a0a10');
      break;
    case 'grass':
      for (let i = 0; i < 9; i++) {
        const gx = 3 + ((i * 13) % 31);
        const gy = 3 + ((i * 7) % 11);
        line([[gx, gy], [gx + 1, gy - 1], [gx + 2, gy]], sp.dark);
      }
      break;
    case 'ice':
      line([[5, 12], [13, 3]], '#ffffff');
      line([[10, 13], [18, 4]], '#e8fbff');
      line([[25, 12], [30, 6]], '#ffffff');
      break;
    case 'lava':
      for (let i = 0; i < 4; i++) {
        g.fillStyle = '#ffd04a';
        g.beginPath();
        g.ellipse((6 + ((i * 11) % 28)) * 8, (4 + ((i * 5) % 9)) * 8, 20, 12, 0, 0, Math.PI * 2);
        g.fill();
      }
      break;
    case 'poison':
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = '#d090ff';
        g.lineWidth = 8;
        g.beginPath();
        g.arc((8 + i * 11) * 8, (8 + (i % 2) * 3) * 8, 16, 0, Math.PI * 2);
        g.stroke();
      }
      break;
    case 'holy':
      r(18, 3, 4, 11, '#fff2c0');
      r(14, 6, 12, 4, '#fff2c0');
      break;
    case 'sand':
      for (let i = 0; i < 14; i++) r(3 + ((i * 17) % 34), 3 + ((i * 7) % 13), 1, 1, sp.dark);
      break;
    case 'metal':
      for (const [x, y] of [[4, 3], [34, 3], [4, 14], [34, 14]]) r(x, y, 2, 2, sp.dark);
      line([[10, 13], [18, 5]], '#d8e0ee');
      break;
    default:
      break;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tops.set(key, tex);
  return tex;
}

// ---------------------------------------------------------------- the grid

class Panel {
  constructor(arena, c, r) {
    this.c = c;
    this.r = r;
    const g = (this.group = new THREE.Group());
    g.position.set(cellX(c), 0, cellZ(r));
    this.faceMat = toon({ color: TEAM_PAL.red.face });
    this.block = new THREE.Mesh(arena.blockGeo, this.faceMat);
    this.block.position.y = -THICK / 2 - 0.01;
    this.block.receiveShadow = true;
    // Unlit: the top shows the original's colours exactly (the shadow catcher above the grid adds shadows).
    this.topMat = new THREE.MeshBasicMaterial({ map: top('normal', 'red') });
    this.top = new THREE.Mesh(arena.topGeo, this.topMat);
    this.top.rotation.x = -Math.PI / 2;
    this.top.position.y = 0.002;
    // A hole: a dark pit, as in the original.
    this.pit = new THREE.Mesh(arena.topGeo, arena.pitMat);
    this.pit.rotation.x = -Math.PI / 2;
    this.pit.position.y = 0.004;
    this.pit.visible = false;
    g.add(this.block, this.top, this.pit);
    this.key = '';
    this.flash = 0;
  }

  update(p, t) {
    const side = p.owner === 'red' ? 'red' : 'blue';
    const type = p.type;
    const key = `${type}|${side}`;
    if (key !== this.key) {
      const was = this.key;
      this.key = key;
      if (type === 'broken') {
        this.top.visible = false;
        this.pit.visible = true;
      } else {
        this.top.visible = true;
        this.pit.visible = false;
        this.topMat.map = top(type, side);
        this.topMat.needsUpdate = true;
      }
      this.faceMat.color.set(TEAM_PAL[side].face);
      if (was) this.flash = 1;
    }
    // A broken panel about to come back blinks, as in the original.
    if (type === 'broken' && p.brokenTimer !== Infinity && p.brokenTimer < 90) this.pit.visible = Math.floor(t * 8) % 2 === 0;
    if (p.flash > 0) this.flash = Math.max(this.flash, p.flash / 16);
    this.topMat.color.setScalar(1 + Math.min(0.8, this.flash) * 1.5);
    this.flash = Math.max(0, this.flash - 0.08);
  }
}

// ---------------------------------------------------------------- the backdrop

const SKY_VERT = `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKY_FRAG = `uniform vec3 top; uniform vec3 bottom; uniform vec3 lineColor; uniform float time; varying vec3 vDir;
void main() {
  float h = clamp(vDir.y * 0.9 + 0.4, 0.0, 1.0);
  vec3 c = mix(bottom, top, h);
  float lines = step(0.992, fract(atan(vDir.z, vDir.x) * 18.0 / 6.2831 + time * 0.004)) * smoothstep(0.6, 0.0, abs(vDir.y)) * 0.06;
  c = mix(c, lineColor, lines);
  gl_FragColor = vec4(c, 1.0);
}`;

export class Arena {
  constructor(stage, theme) {
    this.stage = stage;
    this.group = new THREE.Group();
    stage.scene.add(this.group);
    this.blockGeo = new RoundedBoxGeometry(PANEL_W - 0.03, THICK, PANEL_D - 0.03, 2, 0.04);
    this.topGeo = new THREE.PlaneGeometry(PANEL_W - 0.05, PANEL_D - 0.05);
    this.pitMat = new THREE.MeshBasicMaterial({ color: '#06070d' });
    this.panels = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
      const p = new Panel(this, c, r);
      this.panels.push(p);
      this.group.add(p.group);
    }
    // The slab the grid stands on, a step darker than the panels' faces.
    const slab = new THREE.Mesh(new RoundedBoxGeometry(6 * PANEL_W + 0.3, 0.5, 3 * PANEL_D + 0.3, 2, 0.08), toon({ color: '#2a2f4a' }));
    slab.position.y = -THICK - 0.26;
    slab.receiveShadow = true;
    this.group.add(slab);
    // Shadows on the panels: a see-through plane that only darkens where something casts one.
    const catcher = new THREE.Mesh(new THREE.PlaneGeometry(6 * PANEL_W, 3 * PANEL_D), new THREE.ShadowMaterial({ opacity: 0.3 }));
    catcher.material.userData.outlineParameters = { visible: false };
    catcher.rotation.x = -Math.PI / 2;
    catcher.position.y = 0.006;
    catcher.receiveShadow = true;
    this.group.add(catcher);
    this.setTheme(theme);
  }

  setTheme(theme) {
    this.theme = theme;
    const s = this.stage;
    s.scene.background = new THREE.Color(theme.sky[0]);
    s.scene.fog = new THREE.Fog(theme.sky[0], 30, 90);
    this.sky?.removeFromParent();
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(150, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color(theme.sky[0]) }, bottom: { value: new THREE.Color(theme.sky[1]) }, lineColor: { value: new THREE.Color(theme.accent) }, time: { value: 0 } },
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
      }),
    );
    this.sky.material.userData.outlineParameters = { visible: false };
    s.scene.add(this.sky);
    this.props?.removeFromParent();
    this.props = buildProps(theme);
    s.scene.add(this.props);
  }

  update(field, t) {
    if (field) for (const p of this.panels) p.update(field.panels[p.r][p.c], t);
    this.sky.material.uniforms.time.value = t;
    this.props.userData.update?.(t);
  }
}

// Props far around the arena, by the theme's kind: matte shapes in the backdrop's colours, so they set the
// place without pulling the eye from the fight.
function buildProps(theme) {
  const g = new THREE.Group();
  const rnd = mulberry(theme.key.length * 131 + theme.props.length);
  const main = toon({ color: shade(theme.sky[1], 0.75) });
  const accent = toon({ color: shade(theme.accent, 0.6) });
  const spots = [];
  for (let i = 0; i < 10; i++) {
    const side = i % 2 ? 1 : -1;
    spots.push([side * (10 + rnd() * 10), -11 - rnd() * 16, rnd()]);
  }
  for (const [x, z, k] of spots) {
    const h = 1.2 + k * 2.6;
    let m;
    switch (theme.props) {
      case 'pylons':
      case 'spires': {
        m = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.5, h, 6), main);
        body.position.y = h / 2;
        const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), accent);
        tip.position.y = h + 0.5;
        tip.userData.spin = 0.5;
        m.add(body, tip);
        break;
      }
      case 'coral':
      case 'trees':
      case 'bamboo': {
        m = new THREE.Group();
        const n = theme.props === 'bamboo' ? 3 : 5;
        for (let j = 0; j < n; j++) {
          const stalk = new THREE.Mesh(new THREE.CapsuleGeometry(0.16 + k * 0.1, h * (0.5 + j * 0.12), 4, 8), j % 2 ? main : accent);
          stalk.position.set((j - n / 2) * 0.4, h * 0.4, (j % 2) * 0.3);
          stalk.rotation.z = (j - n / 2) * 0.18;
          m.add(stalk);
        }
        break;
      }
      case 'ice':
      case 'shards': {
        m = new THREE.Mesh(new THREE.OctahedronGeometry(0.7 + k * 1.1, 0), theme.props === 'ice' ? toon({ color: '#8ab8d8' }) : accent);
        m.position.y = 2 + k * 3;
        m.scale.y = 1.8;
        m.userData.spin = 0.15;
        break;
      }
      case 'gears': {
        m = new THREE.Mesh(new THREE.TorusGeometry(0.9 + k, 0.28, 6, 10), main);
        m.position.y = 2 + k * 3;
        m.userData.spin = 0.3;
        break;
      }
      case 'lanterns': {
        m = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, h, 6), main);
        pole.position.y = h / 2;
        const lamp = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.4, 4, 8), accent);
        lamp.position.y = h + 0.3;
        m.add(pole, lamp);
        break;
      }
      default: {
        m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + k * 1.2, 0), main);
        m.position.y = 1 + k * 3;
        break;
      }
    }
    m.position.x = x;
    m.position.z = z;
    m.position.y += -2.6 - k * 1.5;
    m.userData.base = m.position.y;
    m.userData.phase = k * 10;
    g.add(m);
  }
  g.userData.update = (t) => {
    for (const m of g.children) {
      m.position.y = m.userData.base + Math.sin(t * 0.4 + m.userData.phase) * 0.18;
      m.traverse((o) => {
        if (o.userData.spin) o.rotation.y = t * o.userData.spin;
      });
    }
  };
  return g;
}

function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shade(hex, k) {
  const c = new THREE.Color(hex);
  return `#${c.multiplyScalar(k).getHexString()}`;
}
