// 3D cutaway of a home septic system for the "How it works" section.
//
// A slice of yard is cut open along its front face (the plane z = 0). The soil
// face has holes where each part is sectioned; behind every hole sits an
// open-front cavity (the tank walls) with flat-fronted contents (sludge,
// liquid, scum), so the section reads without any CSG. Pipes lie on the cut
// plane as semi-transparent tubes with water beads moving inside them.
//
// Loaded lazily by explainer.ts when the section is near the viewport.
import {
  ACESFilmicToneMapping,
  BackSide,
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  InstancedMesh,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PCFShadowMap,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  PMREMGenerator,
  Scene,
  Shape,
  ShapeGeometry,
  ShadowMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type PartId = 'system' | 'tank' | 'risers' | 'aerobic' | 'pump' | 'field';

export type SepticScene = {
  select: (part: PartId) => void;
  renderer: WebGLRenderer;
};

const COLORS = {
  concrete: '#cfc7b6',
  concreteCut: '#bdb4a1',
  liquid: '#8fbdb4',
  scum: '#d9cfae',
  sludge: '#6e5a45',
  pvc: '#efece4',
  lid: '#3f5e4a',
  riser: '#4e6b57',
  lawnEdge: '#5d7250',
  house: '#efebe3',
  roof: '#4c524d',
  window: '#2f3a36',
  water: '#7fc4ba',
  oak: '#1e4636',
  ghost: '#d8d2c4',
};

// Rect helper in the cut plane: x0, y0 (bottom-left) to x1, y1.
type Rect = [number, number, number, number];

// Layout (units ~ feet). Ground at y = 0; block spans x -13..13, z -9..0, y -6..0.
const TANK: Rect = [-7, -3.8, -2.6, -1.0];
const RISERS = [-6.1, -3.5];
const AERO: Rect = [-1.4, -3.6, 1.8, -0.9];
const AERO_RISER = 1.0;
const PUMP: Rect = [2.8, -4.6, 4.8, -0.7];
const PUMP_RISER = 3.8;
const DBOX: Rect = [6.3, -1.5, 7.1, -0.5];
const TRENCHES = [8.4, 10.2, 12.0];
const TRENCH_W = 1.2;
const TRENCH_Y: [number, number] = [-1.9, -0.6];
const RISER_R = 0.42;
const LAWN_T = 0.25;

// Where the camera goes for each part: look-at target and distance.
const VIEWS: Record<PartId, { target: [number, number, number]; dist?: number; el?: number; az?: number }> = {
  system: { target: [0.4, -1.9, -3.2] },
  tank: { target: [-4.8, -2.0, -0.6], dist: 14.5, el: 15, az: 14 },
  risers: { target: [-4.8, -0.6, -0.8], dist: 12, el: 20, az: 12 },
  aerobic: { target: [0.2, -1.8, -0.6], dist: 14, el: 15, az: 14 },
  pump: { target: [3.8, -2.0, -0.6], dist: 15, el: 15, az: 14 },
  field: { target: [9.4, -1.2, -1.6], dist: 15, el: 22, az: 20 },
};

// Pin anchors (front of each section).
const ANCHORS: Record<Exclude<PartId, 'system'>, [number, number, number]> = {
  tank: [-4.8, -2.5, 0.3],
  risers: [RISERS[0], LAWN_T + 0.55, -RISER_R],
  aerobic: [-0.9, -2.4, 0.3],
  pump: [PUMP_RISER, -1.75, 0.3],
  field: [TRENCHES[1], -1.5, 0.3],
};

// Highlight frames drawn on the cut plane around each part.
const FRAMES: Record<Exclude<PartId, 'system'>, Rect[]> = {
  tank: [[TANK[0] - 0.22, TANK[1] - 0.22, TANK[2] + 0.22, TANK[3] + 0.22]],
  risers: RISERS.map((x) => [x - RISER_R - 0.2, TANK[3] - 0.2, x + RISER_R + 0.2, LAWN_T + 0.38] as Rect),
  aerobic: [[AERO[0] - 0.22, AERO[1] - 0.22, AERO[2] + 0.22, LAWN_T + 0.38]],
  pump: [[PUMP[0] - 0.22, PUMP[1] - 0.22, PUMP[2] + 0.22, LAWN_T + 0.38]],
  field: [[DBOX[0] - 0.25, TRENCH_Y[0] - 0.25, TRENCHES[2] + TRENCH_W / 2 + 0.25, DBOX[3] + 0.25]],
};

const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const rad = (d: number) => (d * Math.PI) / 180;

// ---------- textures ----------

function noiseCanvas(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d')!);
  return c;
}

function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, n: number, colors: string[], rMax = 1.6) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.25 + Math.random() * 0.45;
    ctx.beginPath();
    ctx.ellipse(Math.random() * w, Math.random() * h, 0.4 + Math.random() * rMax, 0.3 + Math.random() * rMax * 0.7, Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Strata: canvas y 0 = ground, y h = 6 ft down.
function strataCanvas() {
  const w = 1024;
  const h = 256;
  return noiseCanvas(w, h, (ctx) => {
    const band = (y0: number, y1: number, top: string, bottom: string, wave: number) => {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, top);
      g.addColorStop(1, bottom);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y0 + Math.sin(x / 70) * wave + Math.sin(x / 23) * wave * 0.4);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    };
    band(0, 44, '#5c4834', '#6a543c', 0);
    band(38, 150, '#a88a63', '#b99d75', 4);
    band(142, h, '#a65a3e', '#94503a', 5);
    speckle(ctx, w, h, 2600, ['#3e3023', '#d8c4a2', '#7a5e41', '#c07a5a'], 1.5);
  });
}

function grassCanvas() {
  const s = 512;
  return noiseCanvas(s, s, (ctx) => {
    ctx.fillStyle = '#7d9468';
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, s, 9000, ['#6c8559', '#8ea477', '#738c5e', '#98ad80'], 1.4);
  });
}

function gravelCanvas() {
  const s = 256;
  return noiseCanvas(s, s, (ctx) => {
    ctx.fillStyle = '#8f887b';
    ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, s, 2200, ['#6f695f', '#c9c2b4', '#5c5750', '#a8a091', '#e0dace'], 5);
  });
}

// ---------- geometry helpers ----------

function rectPath(p: Path | Shape, [x0, y0, x1, y1]: Rect) {
  p.moveTo(x0, y0);
  p.lineTo(x0, y1);
  p.lineTo(x1, y1);
  p.lineTo(x1, y0);
  p.lineTo(x0, y0);
}

// A frame (rect minus inset rect) lying on the cut plane.
function frameGeometry(r: Rect, t: number) {
  const s = new Shape();
  s.moveTo(r[0], r[1]);
  s.lineTo(r[2], r[1]);
  s.lineTo(r[2], r[3]);
  s.lineTo(r[0], r[3]);
  s.lineTo(r[0], r[1]);
  const hole = new Path();
  rectPath(hole, [r[0] + t, r[1] + t, r[2] - t, r[3] - t]);
  s.holes.push(hole);
  return new ShapeGeometry(s);
}

// A box between two corners in the cut plane, spanning z from -depth to 0.
function boxBetween(r: Rect, depth: number, mat: Material | Material[]) {
  const w = r[2] - r[0];
  const h = r[3] - r[1];
  const m = new Mesh(new BoxGeometry(w, h, depth), mat);
  m.position.set(r[0] + w / 2, r[1] + h / 2, -depth / 2);
  return m;
}

// Open-front cavity: the inside walls of a box whose front face is missing.
function cavity(r: Rect, depth: number, color: string) {
  const inside = new MeshStandardMaterial({ color, roughness: 0.95, side: BackSide });
  const none = new MeshBasicMaterial({ visible: false });
  // BoxGeometry groups: +x, -x, +y, -y, +z (front), -z (back)
  return boxBetween(r, depth, [inside, inside, inside, inside, none, inside]);
}

export function createSepticScene(host: HTMLElement, canvas: HTMLCanvasElement, opts: { reducedMotion: boolean }): SepticScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  const camera = new PerspectiveCamera(26, 2, 0.5, 200);

  // Lights
  scene.add(new HemisphereLight('#f6f2e8', '#6b5640', 1.1));
  const sun = new DirectionalLight('#fff6e6', 2.3);
  sun.position.set(-9, 16, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 14;
  sun.shadow.camera.bottom = -14;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 60;
  sun.shadow.bias = -0.0008;
  sun.shadow.radius = 4;
  scene.add(sun);

  // Per-part material registry, for ghosting everything but the chosen part.
  const partMats: Record<PartId, MeshStandardMaterial[]> = { system: [], tank: [], risers: [], aerobic: [], pump: [], field: [] };
  const baseColor = new Map<MeshStandardMaterial, Color>();
  const mat = (part: PartId, color: string, extra: Partial<ConstructorParameters<typeof MeshStandardMaterial>[0]> = {}) => {
    const m = new MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...extra });
    partMats[part].push(m);
    baseColor.set(m, new Color(color));
    return m;
  };
  const add = (o: Object3D, shadow = false) => {
    o.traverse((c) => {
      if ((c as Mesh).isMesh) {
        c.castShadow = shadow;
        c.receiveShadow = true;
      }
    });
    world.add(o);
    return o;
  };

  const world = new Group();
  scene.add(world);

  // ---------- soil block ----------
  const strata = strataCanvas();
  const faceTex = new CanvasTexture(strata);
  faceTex.colorSpace = SRGBColorSpace;
  faceTex.anisotropy = 4;
  // ShapeGeometry UVs are raw x, y: map x -13..13 and y -6..0 onto the canvas.
  faceTex.repeat.set(1 / 26, 1 / 6);
  faceTex.offset.set(0.5, 1);

  const face = new Shape();
  rectPath(face, [-13, -6, 13, 0]);
  // Holes, where parts are sectioned.
  const tankOutline = new Path();
  {
    const [x0, y0, x1, y1] = TANK;
    const [a, b] = RISERS;
    const top = -0.02;
    tankOutline.moveTo(x0, y0);
    tankOutline.lineTo(x1, y0);
    tankOutline.lineTo(x1, y1);
    tankOutline.lineTo(b + RISER_R, y1);
    tankOutline.lineTo(b + RISER_R, top);
    tankOutline.lineTo(b - RISER_R, top);
    tankOutline.lineTo(b - RISER_R, y1);
    tankOutline.lineTo(a + RISER_R, y1);
    tankOutline.lineTo(a + RISER_R, top);
    tankOutline.lineTo(a - RISER_R, top);
    tankOutline.lineTo(a - RISER_R, y1);
    tankOutline.lineTo(x0, y1);
    tankOutline.lineTo(x0, y0);
  }
  face.holes.push(tankOutline);
  const withRiser = (r: Rect, rx: number) => {
    const p = new Path();
    const top = -0.02;
    p.moveTo(r[0], r[1]);
    p.lineTo(r[2], r[1]);
    p.lineTo(r[2], r[3]);
    p.lineTo(rx + RISER_R, r[3]);
    p.lineTo(rx + RISER_R, top);
    p.lineTo(rx - RISER_R, top);
    p.lineTo(rx - RISER_R, r[3]);
    p.lineTo(r[0], r[3]);
    p.lineTo(r[0], r[1]);
    return p;
  };
  face.holes.push(withRiser(AERO, AERO_RISER));
  face.holes.push(withRiser(PUMP, PUMP_RISER));
  {
    const p = new Path();
    rectPath(p, DBOX);
    face.holes.push(p);
  }
  for (const x of TRENCHES) {
    const p = new Path();
    rectPath(p, [x - TRENCH_W / 2, TRENCH_Y[0], x + TRENCH_W / 2, TRENCH_Y[1]]);
    face.holes.push(p);
  }
  const soilMat = new MeshStandardMaterial({ map: faceTex, roughness: 1 });
  add(new Mesh(new ShapeGeometry(face), soilMat));

  // Right and left sides of the block.
  const sideTex = new CanvasTexture(strata);
  sideTex.colorSpace = SRGBColorSpace;
  const sideMat = new MeshStandardMaterial({ map: sideTex, roughness: 1 });
  const right = new Mesh(new PlaneGeometry(9, 6), sideMat);
  right.rotation.y = Math.PI / 2;
  right.position.set(13, -3, -4.5);
  add(right);
  const left = right.clone();
  left.rotation.y = -Math.PI / 2;
  left.position.x = -13;
  add(left);

  // Lawn slab.
  const grassTex = new CanvasTexture(grassCanvas());
  grassTex.colorSpace = SRGBColorSpace;
  grassTex.wrapS = grassTex.wrapT = RepeatWrapping;
  grassTex.repeat.set(5, 2);
  const grass = new MeshStandardMaterial({ map: grassTex, roughness: 1 });
  const edge = new MeshStandardMaterial({ color: COLORS.lawnEdge, roughness: 1 });
  const lawn = new Mesh(new BoxGeometry(26, LAWN_T, 9), [edge, edge, grass, edge, edge, edge]);
  lawn.position.set(0, LAWN_T / 2, -4.5);
  add(lawn);

  // Soft shadow on the "table" below the diorama.
  const floor = new Mesh(new PlaneGeometry(80, 50), new ShadowMaterial({ opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -6.02;
  floor.receiveShadow = true;
  scene.add(floor);
  // Cast the block's own shadow with an invisible solid.
  const caster = new Mesh(new BoxGeometry(26, 6, 9), new MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  caster.position.set(0, -3, -4.5);
  caster.castShadow = true;
  scene.add(caster);

  // ---------- house ----------
  const house = new Group();
  {
    const wall = mat('system', COLORS.house, { roughness: 0.9 });
    const roofM = mat('system', COLORS.roof, { roughness: 0.8 });
    const win = mat('system', COLORS.window, { roughness: 0.4 });
    const found = mat('system', COLORS.concrete);
    const W = 4.6;
    const D = 3.6;
    const H = 2.3;
    const base = new Mesh(new BoxGeometry(W + 0.2, 0.25, D + 0.2), found);
    base.position.y = LAWN_T + 0.12;
    const body = new Mesh(new BoxGeometry(W, H, D), wall);
    body.position.y = LAWN_T + 0.25 + H / 2;
    const tri = new Shape();
    tri.moveTo(-D / 2 - 0.3, 0);
    tri.lineTo(0, 1.5);
    tri.lineTo(D / 2 + 0.3, 0);
    tri.lineTo(-D / 2 - 0.3, 0);
    const roof = new Mesh(new ExtrudeGeometry(tri, { depth: W + 0.5, bevelEnabled: false }), roofM);
    roof.rotation.y = Math.PI / 2;
    roof.position.set(-(W + 0.5) / 2, LAWN_T + 0.25 + H, 0);
    // Gable fill under the roof, front and back
    const gable = new Shape();
    gable.moveTo(-D / 2, 0);
    gable.lineTo(0, 1.3);
    gable.lineTo(D / 2, 0);
    gable.lineTo(-D / 2, 0);
    const gableMesh = new Mesh(new ExtrudeGeometry(gable, { depth: W, bevelEnabled: false }), wall);
    gableMesh.rotation.y = Math.PI / 2;
    gableMesh.position.set(-W / 2, LAWN_T + 0.25 + H, 0);
    house.add(base, body, roof, gableMesh);
    // Windows and door on the front (+z)
    const pane = (x: number, y: number, w: number, h: number) => {
      const m = new Mesh(new BoxGeometry(w, h, 0.05), win);
      m.position.set(x, LAWN_T + 0.25 + y, D / 2 + 0.01);
      house.add(m);
    };
    pane(-1.4, 1.25, 0.8, 0.9);
    pane(1.4, 1.25, 0.8, 0.9);
    pane(0, 0.75, 0.75, 1.5);
    house.position.set(-9.6, 0, -2.6);
  }
  add(house, true);

  // A couple of shrubs by the house.
  {
    const leaf = mat('system', '#55704a', { roughness: 1 });
    for (const [x, z, r] of [[-12, -0.9, 0.55], [-7, -0.8, 0.45], [-12.2, -6.2, 0.7]] as const) {
      const s = new Mesh(new SphereGeometry(r, 18, 14), leaf);
      s.scale.y = 0.8;
      s.position.set(x, LAWN_T + r * 0.7, z);
      add(s, true);
    }
  }

  // ---------- pipes ----------
  const pipeMat = new MeshStandardMaterial({ color: COLORS.pvc, roughness: 0.35, transparent: true, opacity: 0.55, depthWrite: false });
  baseColor.set(pipeMat, new Color(COLORS.pvc));
  const P = (pts: [number, number][]) => new CatmullRomCurve3(pts.map(([x, y]) => new Vector3(x, y, 0)), false, 'centripetal', 0.1);
  const flows = [
    P([[-10, 0.05], [-10, -0.7], [-9.7, -1.0], [-9.2, -1.08], [-7.0, -1.32]]),
    P([[TANK[2], -1.5], [AERO[0], -1.55]]),
    P([[AERO[2], -1.6], [PUMP[0], -1.65]]),
    P([[3.3, -3.85], [3.3, -1.25], [3.45, -1.02], [3.7, -1.0], [DBOX[0], -1.0]]),
    P([[DBOX[2], -1.0], [TRENCHES[2] + 0.5, -1.0]]),
  ];
  for (const c of flows) {
    const len = c.getLength();
    add(new Mesh(new TubeGeometry(c, Math.max(8, Math.round(len * 6)), 0.13, 14, false), pipeMat));
  }

  // ---------- septic tank ----------
  const tank = new Group();
  {
    const depth = 3.2;
    const t = 0.18;
    tank.add(cavity(TANK, depth, COLORS.concrete));
    const cap = new Mesh(frameGeometry(TANK, t), mat('tank', COLORS.concreteCut));
    cap.position.z = 0.003;
    tank.add(cap);
    const ix0 = TANK[0] + t;
    const ix1 = TANK[2] - t;
    const bottom = TANK[1] + t;
    tank.add(boxBetween([ix0, bottom, ix1, -3.2], depth - t, mat('tank', COLORS.sludge, { roughness: 1 })));
    tank.add(boxBetween([ix0, -3.2, ix1, -1.55], depth - t, mat('tank', COLORS.liquid, { roughness: 0.25 })));
    tank.add(boxBetween([ix0, -1.55, ix1, -1.42], depth - t, mat('tank', COLORS.scum, { roughness: 1 })));
    // Baffles and tees, standing slightly proud of the section.
    const baffle = mat('tank', COLORS.concreteCut);
    for (const x of [-6.35, -3.25]) {
      const b = new Mesh(new BoxGeometry(0.12, 1.25, 0.08), baffle);
      b.position.set(x, -1.18 - 0.62, 0.04);
      tank.add(b);
    }
    const mid = new Mesh(new BoxGeometry(0.12, 2.4, 0.08), baffle);
    mid.position.set(-4.8, TANK[1] + t + 1.2 + 0.25, 0.04);
    tank.add(mid);
  }
  add(tank);

  // ---------- risers & lids ----------
  const risers = new Group();
  const riserMat = mat('risers', COLORS.riser, { roughness: 0.6 });
  const lidMat = mat('risers', COLORS.lid, { roughness: 0.5 });
  const makeRiser = (x: number, y0: number, matR: Material, matL: Material, into: Group) => {
    const h = LAWN_T + 0.12 - y0;
    const slot: Rect = [x - RISER_R, y0, x + RISER_R, -0.02];
    into.add(cavity(slot, 1.0, '#4a3a2a'));
    matR.side = DoubleSide;
    const r = new Mesh(new CylinderGeometry(RISER_R, RISER_R, h, 32, 1, true), matR);
    r.position.set(x, y0 + h / 2, -RISER_R);
    const lid = new Mesh(new CylinderGeometry(RISER_R + 0.07, RISER_R + 0.07, 0.1, 32), matL);
    lid.position.set(x, LAWN_T + 0.17, -RISER_R);
    into.add(r, lid);
  };
  for (const x of RISERS) makeRiser(x, TANK[3], riserMat, lidMat, risers);
  add(risers, true);

  // ---------- aerobic unit ----------
  const aero = new Group();
  const bubbles: { mesh: InstancedMesh; seeds: number[][] } = { mesh: null as unknown as InstancedMesh, seeds: [] };
  {
    const depth = 2.8;
    const t = 0.16;
    aero.add(cavity(AERO, depth, COLORS.concrete));
    const cap = new Mesh(frameGeometry(AERO, t), mat('aerobic', COLORS.concreteCut));
    cap.position.z = 0.003;
    aero.add(cap);
    aero.add(boxBetween([AERO[0] + t, AERO[1] + t, AERO[2] - t, -1.4], depth - t, mat('aerobic', COLORS.liquid, { roughness: 0.25 })));
    const col = new Mesh(new CylinderGeometry(0.09, 0.09, 2.2, 16), mat('aerobic', COLORS.pvc, { roughness: 0.4 }));
    col.position.set(-0.2, -2.2, 0);
    const diff = new Mesh(new CylinderGeometry(0.35, 0.35, 0.08, 24), mat('aerobic', '#5d625e'));
    diff.position.set(-0.2, -3.3, 0);
    aero.add(col, diff);
    makeRiser(AERO_RISER, AERO[3], mat('aerobic', COLORS.riser, { roughness: 0.6 }), mat('aerobic', COLORS.lid, { roughness: 0.5 }), aero);
    // Blower on the lawn
    const blower = new Mesh(new BoxGeometry(0.75, 0.5, 0.55), mat('aerobic', '#e7e3da', { roughness: 0.5 }));
    blower.position.set(-0.6, LAWN_T + 0.25, -1.9);
    const grille = new Mesh(new BoxGeometry(0.45, 0.28, 0.02), mat('aerobic', '#4b524d'));
    grille.position.set(-0.6, LAWN_T + 0.27, -1.61);
    aero.add(blower, grille);
    // Bubbles rising in front of the liquid section
    const n = 22;
    const bm = new InstancedMesh(new SphereGeometry(1, 10, 8), mat('aerobic', '#f4fbf9', { roughness: 0.1 }), n);
    for (let i = 0; i < n; i++) bubbles.seeds.push([Math.random(), Math.random(), 0.04 + Math.random() * 0.05]);
    bubbles.mesh = bm;
    aero.add(bm);
  }
  add(aero, true);

  // ---------- pump tank ----------
  const pump = new Group();
  {
    const depth = 2.2;
    const t = 0.15;
    pump.add(cavity(PUMP, depth, COLORS.concrete));
    const cap = new Mesh(frameGeometry(PUMP, t), mat('pump', COLORS.concreteCut));
    cap.position.z = 0.003;
    pump.add(cap);
    pump.add(boxBetween([PUMP[0] + t, PUMP[1] + t, PUMP[2] - t, -2.9], depth - t, mat('pump', COLORS.liquid, { roughness: 0.25 })));
    const body = new Mesh(new CylinderGeometry(0.26, 0.26, 0.6, 24), mat('pump', '#3f4643', { roughness: 0.45, metalness: 0.3 }));
    body.position.set(3.3, PUMP[1] + t + 0.3, 0);
    const flt = new Mesh(new SphereGeometry(0.15, 20, 14), mat('pump', '#d9a441', { roughness: 0.5 }));
    flt.position.set(4.25, -2.95, 0.05);
    const cord = new Mesh(new CylinderGeometry(0.015, 0.015, 1.1, 6), mat('pump', '#2f3532'));
    cord.position.set(4.25, -2.4, 0.05);
    pump.add(body, flt, cord);
    makeRiser(PUMP_RISER, PUMP[3], mat('pump', COLORS.riser, { roughness: 0.6 }), mat('pump', COLORS.lid, { roughness: 0.5 }), pump);
  }
  add(pump, true);

  // ---------- drain field ----------
  const field = new Group();
  const seeps: { mesh: InstancedMesh; seeds: number[][] } = { mesh: null as unknown as InstancedMesh, seeds: [] };
  {
    field.add(cavity(DBOX, 0.8, COLORS.concrete));
    const cap = new Mesh(frameGeometry(DBOX, 0.12), mat('field', COLORS.concreteCut));
    cap.position.z = 0.003;
    field.add(cap);
    const gTex = new CanvasTexture(gravelCanvas());
    gTex.colorSpace = SRGBColorSpace;
    gTex.wrapS = gTex.wrapT = RepeatWrapping;
    gTex.repeat.set(1, 1);
    gTex.anisotropy = 4;
    const gravel = mat('field', '#ffffff', { map: gTex, roughness: 1 });
    const pipeCap = mat('field', '#33403b');
    const ring = mat('field', COLORS.pvc, { roughness: 0.4 });
    const stripMat = mat('field', '#86a06f', { roughness: 1 });
    for (const x of TRENCHES) {
      const len = 8.4;
      field.add(boxBetween([x - TRENCH_W / 2, TRENCH_Y[0], x + TRENCH_W / 2, TRENCH_Y[1]], len, gravel));
      const pipe = new Mesh(new CylinderGeometry(0.17, 0.17, len, 20, 1, true), ring);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(x, -1.0, -len / 2 + 0.01);
      const hole = new Mesh(new CylinderGeometry(0.13, 0.13, 0.01, 20), pipeCap);
      hole.rotation.x = Math.PI / 2;
      hole.position.set(x, -1.0, 0.012);
      // Slightly greener strip in the lawn over each trench
      const strip = new Mesh(new PlaneGeometry(TRENCH_W * 0.9, len), stripMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(x, LAWN_T + 0.004, -len / 2);
      field.add(pipe, hole, strip);
    }
    const n = 18;
    const sm = new InstancedMesh(new SphereGeometry(1, 8, 6), mat('field', COLORS.water, { roughness: 0.2 }), n);
    for (let i = 0; i < n; i++) seeps.seeds.push([TRENCHES[i % 3] + (Math.random() - 0.5) * 0.9, Math.random()]);
    seeps.mesh = sm;
    field.add(sm);
  }
  add(field);

  // ---------- water beads in the pipes ----------
  const beadsPer = flows.map((c) => Math.max(3, Math.round(c.getLength() * 1.4)));
  const beadCount = beadsPer.reduce((a, b) => a + b, 0);
  const beadMat = new MeshStandardMaterial({ color: COLORS.water, roughness: 0.2, emissive: '#2f6f66', emissiveIntensity: 0.25 });
  const beads = new InstancedMesh(new SphereGeometry(0.07, 10, 8), beadMat, beadCount);
  world.add(beads);

  // ---------- highlight frames ----------
  const frameMat = new MeshBasicMaterial({ color: COLORS.oak, transparent: true, opacity: 0, depthTest: false });
  const frames: Record<string, Mesh[]> = {};
  for (const [part, rects] of Object.entries(FRAMES)) {
    frames[part] = rects.map((r) => {
      const m = new Mesh(frameGeometry(r, 0.055), frameMat.clone());
      m.position.z = 0.2;
      m.renderOrder = 10;
      m.visible = false;
      world.add(m);
      return m;
    });
  }

  // ---------- pins ----------
  const pins = [...host.querySelectorAll<HTMLElement>('[data-pin]')];
  const v = new Vector3();
  const placePins = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    for (const pin of pins) {
      const a = ANCHORS[pin.dataset.pin as Exclude<PartId, 'system'>];
      if (!a) continue;
      v.set(...a).project(camera);
      const px = ((v.x + 1) / 2) * w;
      const off = v.z > 1 || v.x > 0.97 || v.y < -0.95 || v.y > 0.95 || px < Math.max(24, w * 0.015);
      pin.style.transform = `translate(${px}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -50%)`;
      pin.style.visibility = off ? 'hidden' : '';
    }
  };

  // ---------- camera ----------
  const DEF_AZ = 18;
  const DEF_EL = 21;
  const cam = {
    target: new Vector3(...VIEWS.system.target),
    az: DEF_AZ,
    el: DEF_EL,
    dist: 30,
    from: null as null | { target: Vector3; az: number; el: number; dist: number },
    to: null as null | { target: Vector3; az: number; el: number; dist: number },
    t0: 0,
    dur: 900,
  };
  const fitDist = () => {
    // Fit the whole block (x -13..13, y -6..4) in view for the current aspect.
    const vf = rad(camera.fov) / 2;
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    const hf = Math.atan(Math.tan(vf) * (w / h));
    // Extra side margin: with no frame, the sway and parallax must never clip a corner.
    const side = w < 700 ? 13.8 : 14.4;
    return Math.max(side / Math.tan(hf), 8 / Math.tan(vf));
  };
  const viewFor = (part: PartId) => {
    const vw = VIEWS[part];
    const narrow = camera.aspect < 1.5 ? 1.25 : 1;
    return {
      target: new Vector3(...vw.target),
      az: vw.az ?? DEF_AZ,
      el: vw.el ?? DEF_EL,
      dist: vw.dist ? vw.dist * narrow * 1.2 : fitDist(),
    };
  };

  let active: PartId = 'system';
  let ghost = 0; // 0 = all parts at full colour, 1 = others ghosted
  let ghostFrom = 0;
  let ghostTo = 0;
  const ghostColor = new Color(COLORS.ghost);
  const tmp = new Color();
  const applyGhost = (k: number) => {
    for (const [part, mats] of Object.entries(partMats) as [PartId, MeshStandardMaterial[]][]) {
      // The tank and its risers are one assembly: keep both readable together.
      const related = (active === 'tank' && part === 'risers') || (active === 'risers' && part === 'tank');
      const amount = part === 'system' || part === active ? 0 : k * (related ? 0.3 : 0.72);
      for (const m of mats) {
        tmp.copy(baseColor.get(m)!).lerp(ghostColor, amount);
        m.color.copy(tmp);
      }
    }
    for (const [part, list] of Object.entries(frames)) {
      for (const f of list) {
        const on = part === active;
        (f.material as MeshBasicMaterial).opacity = on ? Math.min(1, k * 1.2) : 0;
        f.visible = on && k > 0.01;
      }
    }
  };

  // Pointer parallax (desktop only)
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  if (matchMedia('(hover: hover)').matches && !opts.reducedMotion) {
    host.addEventListener('pointermove', (e) => {
      const r = host.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointer.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    host.addEventListener('pointerleave', () => {
      pointer.x = pointer.y = 0;
    });
  }

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!cam.to && !introPending) {
      const vw = viewFor(active);
      cam.dist = vw.dist;
    }
  };

  const updateCamera = (time: number) => {
    if (cam.to && cam.from) {
      const k = opts.reducedMotion ? 1 : Math.min(1, Math.max(0, time - cam.t0) / cam.dur);
      const e = ease(k);
      cam.target.lerpVectors(cam.from.target, cam.to.target, e);
      cam.az = cam.from.az + (cam.to.az - cam.from.az) * e;
      cam.el = cam.from.el + (cam.to.el - cam.from.el) * e;
      cam.dist = cam.from.dist + (cam.to.dist - cam.from.dist) * e;
      ghost = ghostFrom + (ghostTo - ghostFrom) * e;
      applyGhost(ghost);
      if (k >= 1) cam.to = cam.from = null;
    }
    pointer.sx += (pointer.x - pointer.sx) * 0.05;
    pointer.sy += (pointer.y - pointer.sy) * 0.05;
    const sway = opts.reducedMotion || active !== 'system' ? 0 : Math.sin((time / 14000) * Math.PI * 2) * 4;
    const az = rad(cam.az + sway + pointer.sx * 3);
    const el = rad(cam.el - pointer.sy * 2);
    camera.position.set(
      cam.target.x + cam.dist * Math.sin(az) * Math.cos(el),
      cam.target.y + cam.dist * Math.sin(el),
      cam.target.z + cam.dist * Math.cos(az) * Math.cos(el),
    );
    camera.lookAt(cam.target);
  };

  // ---------- animation ----------
  const dummy = new Object3D();
  const animate = (time: number) => {
    const s = time / 1000;
    // Beads
    let i = 0;
    flows.forEach((c, fi) => {
      const n = beadsPer[fi];
      for (let k = 0; k < n; k++) {
        const u = (k / n + s * (0.9 / c.getLength())) % 1;
        c.getPointAt(u, dummy.position);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        beads.setMatrixAt(i++, dummy.matrix);
      }
    });
    beads.instanceMatrix.needsUpdate = true;
    // Bubbles
    bubbles.seeds.forEach(([sx, so, r], k) => {
      const u = (so + s * 0.22) % 1;
      const x0 = AERO[0] + 0.35 + sx * (AERO[2] - AERO[0] - 0.7);
      dummy.position.set(x0 + Math.sin(u * 9 + k) * 0.06, -3.25 + u * 1.8, 0.03);
      dummy.scale.setScalar(r * (u > 0.92 ? (1 - u) / 0.08 : 1));
      dummy.updateMatrix();
      bubbles.mesh.setMatrixAt(k, dummy.matrix);
    });
    bubbles.mesh.instanceMatrix.needsUpdate = true;
    // Seepage below the trenches
    seeps.seeds.forEach(([x, so], k) => {
      const u = (so + s * 0.18) % 1;
      dummy.position.set(x, TRENCH_Y[0] - 0.1 - u * 1.4, 0.04);
      dummy.scale.setScalar(0.06 * (1 - u));
      dummy.updateMatrix();
      seeps.mesh.setMatrixAt(k, dummy.matrix);
    });
    seeps.mesh.instanceMatrix.needsUpdate = true;
  };

  const frame = (time: number) => {
    updateCamera(time);
    animate(opts.reducedMotion ? 2600 : time);
    renderer.render(scene, camera);
    placePins();
  };

  // Loop runs only while visible (and never under reduced motion).
  let running = false;
  let raf = 0;
  const loop = (t: number) => {
    frame(t);
    if (running) raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (running || opts.reducedMotion) return;
    running = true;
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };
  const renderOnce = () => requestAnimationFrame((t) => frame(t));

  // First view: the camera eases in from higher and farther to the wide view.
  let introPending = !opts.reducedMotion;
  const introFrom = () => ({ target: new Vector3(...VIEWS.system.target), az: DEF_AZ + 20, el: DEF_EL + 13, dist: fitDist() * 1.15 });

  let visible = false;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && introPending) {
      introPending = false;
      if (!cam.to) {
        cam.from = introFrom();
        cam.to = viewFor(active);
        cam.t0 = performance.now() + 150;
        cam.dur = 1500;
      }
    }
    visible && !document.hidden ? start() : stop();
    if (visible && opts.reducedMotion) renderOnce();
  }).observe(host);
  document.addEventListener('visibilitychange', () => (visible && !document.hidden ? start() : stop()));

  new ResizeObserver(() => {
    resize();
    if (!running) renderOnce();
  }).observe(canvas);

  resize();
  cam.dist = fitDist();
  if (introPending) {
    const f = introFrom();
    cam.az = f.az;
    cam.el = f.el;
    cam.dist = f.dist;
  }
  frame(performance.now());
  host.dataset.ready = '1';

  return {
    renderer,
    select(part: PartId) {
      if (part === active && !cam.to) return;
      active = part;
      const to = viewFor(part);
      cam.from = { target: cam.target.clone(), az: cam.az, el: cam.el, dist: cam.dist };
      cam.to = to;
      cam.t0 = performance.now();
      cam.dur = 900;
      introPending = false;
      ghostFrom = ghost;
      ghostTo = part === 'system' ? 0 : 1;
      if (part !== 'system') applyGhost(ghost);
      if (!running) {
        // Reduced motion or off-screen: jump and draw once.
        const now = performance.now() + 1000;
        updateCamera(now);
        renderOnce();
      }
    },
  };
}
