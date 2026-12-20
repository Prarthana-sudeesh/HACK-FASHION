// Builds an original 3D fashion mannequin and dresses it from closet garments.
// Pure three.js, no external models: every shape is made here from lathes and
// tapered limbs, so the app needs no licensed assets.

import * as THREE from "three";
import type { Garment, Pattern } from "./types";

export interface AvatarLook {
  skin: string;
  hair: string;
  style: "bob" | "long" | "bun";
}

const UP = new THREE.Vector3(0, 1, 0);
const DEPTH = 0.74; // flattens round lathes into a body-like oval

// Joints (metres). A relaxed A-pose, like a fitting mannequin.
const J = {
  hipL: new THREE.Vector3(-0.088, 0.9, 0),
  hipR: new THREE.Vector3(0.088, 0.9, 0),
  kneeL: new THREE.Vector3(-0.098, 0.5, 0.01),
  kneeR: new THREE.Vector3(0.098, 0.5, 0.01),
  ankleL: new THREE.Vector3(-0.105, 0.09, 0),
  ankleR: new THREE.Vector3(0.105, 0.09, 0),
  shoulderL: new THREE.Vector3(-0.185, 1.42, 0),
  shoulderR: new THREE.Vector3(0.185, 1.42, 0),
  elbowL: new THREE.Vector3(-0.27, 1.16, -0.01),
  elbowR: new THREE.Vector3(0.27, 1.16, -0.01),
  wristL: new THREE.Vector3(-0.35, 0.92, 0.02),
  wristR: new THREE.Vector3(0.35, 0.92, 0.02),
};

/** A tapered limb from a to b with rounded ends. */
function limb(a: THREE.Vector3, b: THREE.Vector3, r1: number, r2: number, mat: THREE.Material, caps = true): THREE.Group {
  const g = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, 28, 1, !caps), mat);
  cyl.position.copy(a).addScaledVector(dir, 0.5);
  cyl.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
  g.add(cyl);
  if (caps) {
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(r1, 24, 16), mat);
    s1.position.copy(a);
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(r2, 24, 16), mat);
    s2.position.copy(b);
    g.add(s1, s2);
  }
  return g;
}

function lathe(profile: [number, number][], mat: THREE.Material, phiStart = 0, phiLength = Math.PI * 2): THREE.Mesh {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 48, phiStart, phiLength), mat);
  m.scale.z = DEPTH;
  return m;
}

// Body profile: radius by height (hips to neck).
const TORSO: [number, number][] = [
  [0.001, 0.84], [0.12, 0.85], [0.168, 0.9], [0.178, 0.96], [0.165, 1.02], [0.133, 1.09], [0.13, 1.13],
  [0.145, 1.2], [0.16, 1.27], [0.158, 1.34], [0.15, 1.4], [0.115, 1.45], [0.055, 1.48], [0.05, 1.53], [0.001, 1.535],
];

/** Grow a profile outwards, for clothes that sit over the body. */
const over = (p: [number, number][], add: number, from: number, to: number): [number, number][] =>
  p.filter(([, y]) => y >= from && y <= to).map(([r, y]) => [r + add, y]);

function patternTexture(pattern: Pattern, hex: string): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  if (!x) return null;
  const base = new THREE.Color(hex);
  const dark = base.clone().multiplyScalar(0.55).getStyle();
  const light = base.clone().lerp(new THREE.Color("#ffffff"), 0.5).getStyle();
  x.fillStyle = base.getStyle();
  x.fillRect(0, 0, 128, 128);
  switch (pattern) {
    case "striped":
      x.fillStyle = dark;
      for (let i = 0; i < 128; i += 32) x.fillRect(0, i, 128, 12);
      break;
    case "checked":
      x.fillStyle = dark;
      x.globalAlpha = 0.45;
      for (let i = 0; i < 128; i += 32) {
        x.fillRect(i, 0, 14, 128);
        x.fillRect(0, i, 128, 14);
      }
      break;
    case "floral":
      for (let i = 0; i < 14; i++) {
        x.fillStyle = i % 2 ? light : dark;
        x.beginPath();
        x.arc((i * 37) % 128, (i * 53) % 128, 5, 0, Math.PI * 2);
        x.fill();
      }
      break;
    case "animal":
      x.strokeStyle = dark;
      x.lineWidth = 4;
      for (let i = 0; i < 10; i++) {
        x.beginPath();
        x.ellipse((i * 41) % 128, (i * 29) % 128, 9, 6, i, 0.3, Math.PI * 1.6);
        x.stroke();
      }
      break;
    case "graphic":
    case "print":
      x.strokeStyle = light;
      x.lineWidth = 5;
      for (let i = -128; i < 256; i += 32) {
        x.beginPath();
        x.moveTo(i, 0);
        x.lineTo(i + 64, 128);
        x.stroke();
      }
      break;
    case "textured":
      for (let i = 0; i < 900; i++) {
        x.fillStyle = Math.random() > 0.5 ? dark : light;
        x.globalAlpha = 0.25;
        x.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
      }
      break;
    default:
      // A soft weave so solid fabric still reads as cloth.
      x.globalAlpha = 0.08;
      x.strokeStyle = dark;
      for (let i = 0; i < 128; i += 4) {
        x.beginPath();
        x.moveTo(i, 0);
        x.lineTo(i, 128);
        x.stroke();
      }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function fabric(g: Garment): THREE.MeshPhysicalMaterial {
  const map = patternTexture(g.pattern, g.colorHex);
  return new THREE.MeshPhysicalMaterial({
    color: map ? 0xffffff : new THREE.Color(g.colorHex),
    map: map ?? undefined,
    roughness: 0.72,
    sheen: 0.6,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(g.colorHex).lerp(new THREE.Color("#ffffff"), 0.4),
    side: THREE.DoubleSide,
  });
}

const isSkirt = (g: Garment) => /skirt/i.test(g.name);
const isShorts = (g: Garment) => /\bshorts?\b/i.test(g.name);

function garmentMesh(g: Garment): THREE.Group | null {
  const m = fabric(g);
  const out = new THREE.Group();
  switch (g.category) {
    case "top": {
      out.add(lathe([[0.13, 0.98], ...over(TORSO, 0.012, 1.0, 1.44), [0.1, 1.46], [0.07, 1.475]], m));
      out.add(limb(J.shoulderL, J.shoulderL.clone().lerp(J.elbowL, 0.55), 0.06, 0.05, m, false));
      out.add(limb(J.shoulderR, J.shoulderR.clone().lerp(J.elbowR, 0.55), 0.06, 0.05, m, false));
      return out;
    }
    case "dress": {
      out.add(lathe([[0.215, 0.6], [0.2, 0.72], [0.19, 0.86], ...over(TORSO, 0.012, 0.9, 1.36), [0.14, 1.38]], m));
      // thin straps
      const strap = new THREE.MeshStandardMaterial({ color: new THREE.Color(g.colorHex), roughness: 0.5 });
      out.add(limb(new THREE.Vector3(-0.07, 1.37, 0.08), new THREE.Vector3(-0.09, 1.47, 0.02), 0.006, 0.006, strap));
      out.add(limb(new THREE.Vector3(0.07, 1.37, 0.08), new THREE.Vector3(0.09, 1.47, 0.02), 0.006, 0.006, strap));
      return out;
    }
    case "bottom": {
      if (isSkirt(g)) {
        out.add(lathe([[0.25, 0.55], [0.22, 0.7], [0.192, 0.88], [0.188, 0.96], [0.15, 1.04], [0.142, 1.08]], m));
        return out;
      }
      out.add(lathe([[0.17, 0.82], [0.18, 0.9], [0.19, 0.96], [0.165, 1.03], [0.142, 1.08]], m));
      const end = isShorts(g) ? 0.35 : 1;
      out.add(limb(J.hipL, J.kneeL.clone().lerp(J.hipL, 1 - Math.min(1, end * 2)), 0.098, 0.07, m, false));
      out.add(limb(J.hipR, J.kneeR.clone().lerp(J.hipR, 1 - Math.min(1, end * 2)), 0.098, 0.07, m, false));
      if (!isShorts(g)) {
        out.add(limb(J.kneeL, J.ankleL.clone().setY(0.11), 0.07, 0.058, m, false));
        out.add(limb(J.kneeR, J.ankleR.clone().setY(0.11), 0.07, 0.058, m, false));
      }
      return out;
    }
    case "outerwear": {
      // Open-front jacket: leave a gap at the front (+z).
      out.add(lathe([[0.215, 0.74], [0.2, 0.86], ...over(TORSO, 0.035, 0.9, 1.42), [0.13, 1.47], [0.085, 1.5]], m, Math.PI * 0.08, Math.PI * 1.84));
      out.add(limb(J.shoulderL, J.elbowL, 0.058, 0.05, m));
      out.add(limb(J.elbowL, J.wristL, 0.05, 0.042, m, false));
      out.add(limb(J.shoulderR, J.elbowR, 0.058, 0.05, m));
      out.add(limb(J.elbowR, J.wristR, 0.05, 0.042, m, false));
      return out;
    }
    case "shoes": {
      for (const a of [J.ankleL, J.ankleR]) {
        const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.13, 8, 16), m);
        shoe.rotation.x = Math.PI / 2;
        shoe.position.set(a.x, 0.045, a.z + 0.05);
        shoe.scale.set(1, 1, 0.75);
        out.add(shoe);
      }
      return out;
    }
    default:
      return null;
  }
}

const LAYER_ORDER: Garment["category"][] = ["bottom", "dress", "top", "shoes", "outerwear"];

export interface AvatarScene {
  scene: THREE.Scene;
  figure: THREE.Group;
  layers: THREE.Group[];
  dispose: () => void;
}

export function buildAvatarScene(garments: Garment[], look: AvatarLook, background: string): AvatarScene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8478, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(1.2, 2.4, 2);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff1e6, 1.4);
  rim.position.set(-1.5, 1.8, -1.6);
  scene.add(rim);

  // Soft floor shadow
  const sc = document.createElement("canvas");
  sc.width = sc.height = 64;
  const sx = sc.getContext("2d");
  if (sx) {
    const grad = sx.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, "rgba(0,0,0,0.35)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    sx.fillStyle = grad;
    sx.fillRect(0, 0, 64, 64);
  }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.001;
  scene.add(shadow);

  const figure = new THREE.Group();
  scene.add(figure);
  const skin = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(look.skin), roughness: 0.5, sheen: 0.3, sheenColor: new THREE.Color("#ffd9c7") });
  const body = new THREE.Group();
  body.add(lathe(TORSO, skin));
  body.add(limb(J.hipL, J.kneeL, 0.085, 0.058, skin), limb(J.kneeL, J.ankleL, 0.058, 0.036, skin));
  body.add(limb(J.hipR, J.kneeR, 0.085, 0.058, skin), limb(J.kneeR, J.ankleR, 0.058, 0.036, skin));
  body.add(limb(J.shoulderL, J.elbowL, 0.048, 0.037, skin), limb(J.elbowL, J.wristL, 0.037, 0.027, skin));
  body.add(limb(J.shoulderR, J.elbowR, 0.048, 0.037, skin), limb(J.elbowR, J.wristR, 0.037, 0.027, skin));
  for (const w of [J.wristL, J.wristR]) {
    const hand = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.07, 8, 12), skin);
    hand.position.copy(w).add(new THREE.Vector3(Math.sign(w.x) * 0.025, -0.055, 0));
    hand.rotation.z = Math.sign(w.x) * 0.3;
    hand.scale.z = 0.6;
    body.add(hand);
  }
  for (const a of [J.ankleL, J.ankleR]) {
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.11, 8, 12), skin);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(a.x, 0.035, a.z + 0.05);
    foot.scale.set(1, 1, 0.7);
    body.add(foot);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 40, 32), skin);
  head.scale.set(0.88, 1.12, 0.98);
  head.position.set(0, 1.645, 0.005);
  body.add(head);

  // Hair
  const hairMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(look.hair), roughness: 0.45, sheen: 0.8, sheenColor: new THREE.Color(look.hair).lerp(new THREE.Color("#ffffff"), 0.3) });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.104, 40, 24, 0, Math.PI * 2, 0, Math.PI * (look.style === "bob" ? 0.62 : 0.5)), hairMat);
  cap.scale.set(0.92, 1.12, 1.02);
  cap.position.set(0, 1.652, -0.004);
  cap.rotation.x = -0.25;
  body.add(cap);
  if (look.style === "bun") {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 18), hairMat);
    bun.position.set(0, 1.74, -0.08);
    body.add(bun);
  }
  if (look.style === "long") {
    const back = lathe([[0.07, 1.36], [0.1, 1.45], [0.105, 1.6], [0.09, 1.7]], hairMat, Math.PI * 0.55, Math.PI * 0.9);
    back.position.z = -0.01;
    body.add(back);
  }
  if (look.style === "bob") {
    const bob = lathe([[0.1, 1.53], [0.108, 1.6], [0.1, 1.68]], hairMat, Math.PI * 0.62, Math.PI * 0.76);
    body.add(bob);
  }
  figure.add(body);

  const layers: THREE.Group[] = [];
  for (const cat of LAYER_ORDER) {
    for (const g of garments.filter((x) => x.category === cat)) {
      const mesh = garmentMesh(g);
      if (mesh) {
        figure.add(mesh);
        layers.push(mesh);
      }
    }
  }

  const dispose = () => {
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const mt of mats) {
          (mt as THREE.MeshStandardMaterial).map?.dispose();
          mt.dispose();
        }
      }
    });
  };
  return { scene, figure, layers, dispose };
}

export function makeCamera(aspect: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(30, aspect, 0.1, 20);
  cam.position.set(0, 1.0, 3.5);
  cam.lookAt(0, 0.93, 0);
  return cam;
}

/** Render still images of the dressed figure from several angles (degrees). */
export function renderAngles(garments: Garment[], look: AvatarLook, background: string, angles: number[], w = 300, h = 375): string[] {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(w, h);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const built = buildAvatarScene(garments, look, background);
  const cam = makeCamera(w / h);
  const urls = angles.map((deg) => {
    built.figure.rotation.y = (deg * Math.PI) / 180;
    renderer.render(built.scene, cam);
    return renderer.domElement.toDataURL("image/jpeg", 0.9);
  });
  built.dispose();
  renderer.dispose();
  return urls;
}
