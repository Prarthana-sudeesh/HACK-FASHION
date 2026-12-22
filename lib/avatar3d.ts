// Dresses a realistic 3D body in closet garments.
//
// The body is the MakeHuman base mesh (CC0, see public/models/LICENSE.txt),
// served from /models/body.bin. Clothes are made by taking regions of the body
// surface (or MakeHuman's tights and skirt helper meshes) and pushing them out
// along the surface normals, so every garment follows the body's shape.

import * as THREE from "three";
import type { Garment, Pattern } from "./types";

export interface AvatarLook {
  skin: string;
  hair: string;
  style: "bob" | "long" | "bun";
}

type MeshName = "body" | "tights" | "skirt" | "eyeL" | "eyeR" | "hair";
interface BodyData {
  meshes: Record<MeshName, { pos: Float32Array; idx: Uint16Array }>;
  joints: Record<string, [number, number, number]>;
}

let bodyData: Promise<BodyData> | null = null;

export function loadBody(): Promise<BodyData> {
  if (!bodyData) {
    bodyData = (async () => {
      const [meta, bin] = await Promise.all([
        fetch("/models/body.json").then((r) => {
          if (!r.ok) throw new Error("body.json");
          return r.json() as Promise<Record<string, unknown>>;
        }),
        fetch("/models/body.bin").then((r) => {
          if (!r.ok) throw new Error("body.bin");
          return r.arrayBuffer();
        }),
      ]);
      const meshes = {} as BodyData["meshes"];
      for (const name of ["body", "tights", "skirt", "eyeL", "eyeR", "hair"] as MeshName[]) {
        const m = meta[name] as { positions: [number, number]; indices: [number, number] };
        meshes[name] = {
          pos: new Float32Array(bin, m.positions[0], m.positions[1] * 3),
          idx: new Uint16Array(bin, m.indices[0], m.indices[1]),
        };
      }
      return { meshes, joints: meta.joints as BodyData["joints"] };
    })();
    bodyData.catch(() => (bodyData = null));
  }
  return bodyData;
}

function geometryOf(m: { pos: Float32Array; idx: Uint16Array }): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(m.pos.slice(), 3));
  g.setIndex(new THREE.BufferAttribute(m.idx.slice(), 1));
  g.computeVertexNormals();
  return g;
}

/**
 * A garment shell: the triangles of `src` whose three corners pass `keep`,
 * pushed out along the normals by `offset` metres.
 */
function shell(src: THREE.BufferGeometry, keep: (x: number, y: number, z: number) => boolean, offset: number, flip: number): THREE.BufferGeometry {
  const pos = src.getAttribute("position") as THREE.BufferAttribute;
  const nor = src.getAttribute("normal") as THREE.BufferAttribute;
  const idx = src.getIndex()!;
  const ok = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) ok[i] = keep(pos.getX(i), pos.getY(i), pos.getZ(i)) ? 1 : 0;
  const remap = new Int32Array(pos.count).fill(-1);
  const out: number[] = [];
  const tris: number[] = [];
  for (let t = 0; t < idx.count; t += 3) {
    const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
    if (!ok[a] || !ok[b] || !ok[c]) continue;
    for (const v of [a, b, c]) {
      if (remap[v] < 0) {
        remap[v] = out.length / 3;
        const d = offset * flip;
        out.push(pos.getX(v) + nor.getX(v) * d, pos.getY(v) + nor.getY(v) * d, pos.getZ(v) + nor.getZ(v) * d);
      }
      tris.push(remap[v]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
  g.setIndex(tris);
  g.computeVertexNormals();
  // Simple planar UVs so pattern textures tile across the cloth.
  const uv: number[] = [];
  for (let i = 0; i < out.length; i += 3) uv.push(out[i] * 3 + out[i + 2] * 1.5, out[i + 1] * 3);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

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
const longSleeves = (g: Garment) => g.warmth >= 3 || /jumper|sweater|knit|cardigan|hoodie|shirt|blouse|long/i.test(g.name);

const LAYER_ORDER: Garment["category"][] = ["bottom", "dress", "top", "shoes", "outerwear"];

export interface AvatarScene {
  scene: THREE.Scene;
  figure: THREE.Group;
  layers: THREE.Object3D[];
  dispose: () => void;
}

export function buildAvatarScene(data: BodyData, garments: Garment[], look: AvatarLook, background: string): AvatarScene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8478, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(1.2, 2.6, 2.2);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffeedd, 0.8);
  fill.position.set(-2, 1.2, 1.5);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.6);
  rim.position.set(-1.2, 2, -2);
  scene.add(rim);

  const sc = document.createElement("canvas");
  sc.width = sc.height = 64;
  const sx = sc.getContext("2d");
  if (sx) {
    const grad = sx.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, "rgba(0,0,0,0.32)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    sx.fillStyle = grad;
    sx.fillRect(0, 0, 64, 64);
  }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  scene.add(shadow);

  const figure = new THREE.Group();
  scene.add(figure);

  const body = geometryOf(data.meshes.body);
  // Make sure normals point outwards (check a chest vertex faces forward).
  const n = body.getAttribute("normal") as THREE.BufferAttribute;
  const p = body.getAttribute("position") as THREE.BufferAttribute;
  let best = 0, bestZ = -1;
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 0.02 && Math.abs(p.getY(i) - 1.2) < 0.03 && p.getZ(i) > bestZ) (bestZ = p.getZ(i)), (best = i);
  const flip = n.getZ(best) >= 0 ? 1 : -1;

  const skin = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(look.skin), roughness: 0.55, sheen: 0.35, sheenColor: new THREE.Color("#ffd9c7"), clearcoat: 0.08, side: THREE.DoubleSide });
  figure.add(new THREE.Mesh(body, skin));
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x2a1d16, roughness: 0.15, clearcoat: 1 });
  figure.add(new THREE.Mesh(geometryOf(data.meshes.eyeL), eyeMat), new THREE.Mesh(geometryOf(data.meshes.eyeR), eyeMat));

  const J = data.joints;
  const shoulderY = J["l-shoulder"][1];
  const elbow = J["l-elbow"];
  const neckY = J["neck"][1];
  // Arm test: outside the torso's side line, above the hips.
  const isArm = (x: number, y: number) => y > 0.9 && Math.abs(x) > 0.165 + Math.max(0, y - 1.28) * 0.9 - Math.max(0, 1.25 - y) * 0.0;
  const sleeveTo = (y: number, x: number, short: boolean) => (short ? y > shoulderY - 0.12 && Math.abs(x) < elbow[0] - 0.06 : true);

  // Hair
  const hairMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(look.hair), roughness: 0.42, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color(look.hair).lerp(new THREE.Color("#ffffff"), 0.35), side: THREE.DoubleSide });
  const headTop = J["head-2"][1];
  const hairSrc = geometryOf(data.meshes.hair);
  const hairCut = look.style === "long" ? 0 : look.style === "bob" ? headTop - 0.2 : headTop - 0.11;
  figure.add(new THREE.Mesh(shell(hairSrc, (x, y, z) => y > hairCut && !(z > 0.035 && y < headTop - 0.045 && Math.abs(x) < 0.075), 0, 1), hairMat));
  // A close cap so the scalp never shows through.
  figure.add(new THREE.Mesh(shell(body, (_x, y, z) => y > headTop - 0.09 && !(z > 0.03 && y < headTop - 0.035), 0.006, flip), hairMat));
  if (look.style === "bun") {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.055, 28, 20), hairMat);
    bun.position.set(0, headTop + 0.01, -0.1);
    figure.add(bun);
  }
  hairSrc.dispose();

  const tights = geometryOf(data.meshes.tights);
  const skirt = geometryOf(data.meshes.skirt);
  const layers: THREE.Object3D[] = [];
  const add = (geo: THREE.BufferGeometry, g: Garment) => {
    const mesh = new THREE.Mesh(geo, fabric(g));
    figure.add(mesh);
    return mesh;
  };

  for (const cat of LAYER_ORDER) {
    for (const g of garments.filter((x) => x.category === cat)) {
      const group = new THREE.Group();
      switch (cat) {
        case "bottom": {
          if (isSkirt(g)) group.add(add(shell(skirt, (_x, y) => y > 0.55 && y < 0.99, 0.006, 1), g));
          else group.add(add(shell(tights, (_x, y) => y > (isShorts(g) ? 0.62 : 0.085) && y < 0.99, 0.012, 1), g));
          break;
        }
        case "dress": {
          group.add(add(shell(body, (x, y) => !isArm(x, y) && y > 0.84 && y < neckY - 0.06, 0.008, flip), g));
          group.add(add(shell(skirt, (_x, y) => y > 0.6 && y < 0.97, 0.01, 1), g));
          break;
        }
        case "top": {
          const short = !longSleeves(g);
          group.add(add(shell(body, (x, y) => y > 0.95 && y < neckY - 0.03 && (!isArm(x, y) || sleeveTo(y, x, short)) && (Math.abs(x) < 0.43 || !isArm(x, y)), 0.01, flip), g));
          break;
        }
        case "outerwear": {
          group.add(add(shell(body, (x, y, z) => y > 0.72 && y < neckY - 0.01 && !(z > 0.04 && Math.abs(x) < 0.04 && !isArm(x, y)) && (!isArm(x, y) || Math.abs(x) < 0.41), 0.024, flip), g));
          break;
        }
        case "shoes": {
          group.add(add(shell(body, (_x, y) => y < 0.1, 0.01, flip), g));
          break;
        }
      }
      if (group.children.length) {
        figure.add(group);
        layers.push(group);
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
    tights.dispose();
    skirt.dispose();
  };
  return { scene, figure, layers, dispose };
}

export function makeCamera(aspect: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(30, aspect, 0.1, 20);
  cam.position.set(0, 1.0, 3.7);
  cam.lookAt(0, 0.9, 0);
  return cam;
}

/** Render still images of the dressed figure from several angles (degrees). */
export async function renderAngles(garments: Garment[], look: AvatarLook, background: string, angles: number[], w = 300, h = 375): Promise<string[]> {
  const data = await loadBody();
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(w, h);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const built = buildAvatarScene(data, garments, look, background);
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
