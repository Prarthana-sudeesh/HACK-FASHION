"use client";

// A 3D mannequin wearing the outfit. Drag to spin it; pieces drop on in turn.
// Falls back to the flat dress-up character if WebGL isn't available.

import { useEffect, useRef, useState } from "react";
import type { Garment } from "@/lib/types";
import { DressUpAvatar, HAIR_COLOURS, SKIN, useLook } from "./DressUpAvatar";

function cssVar(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

export function Avatar3D({ garments, label, play = 0 }: { garments: Garment[]; label: string; play?: number }) {
  const host = useRef<HTMLDivElement>(null);
  const [look] = useLook();
  const [failed, setFailed] = useState(false);
  const [spin, setSpin] = useState(true);
  const api = useRef<{ face: (deg: number) => void; setSpin: (on: boolean) => void } | null>(null);
  const ids = garments.map((g) => g.id + g.colorHex + g.pattern).join(",");

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let stop = false;
    let cleanup = () => {};
    (async () => {
      try {
        const THREE = await import("three");
        const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
        const { buildAvatarScene, makeCamera, loadBody } = await import("@/lib/avatar3d");
        const data = await loadBody();
        if (stop) return;
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "off";
        const w = el.clientWidth || 360;
        const h = Math.round(w * 1.25);
        const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
        renderer.setSize(w, h);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.domElement.setAttribute("role", "img");
        renderer.domElement.setAttribute("aria-label", `3D mannequin wearing ${label}. Drag to turn it.`);
        el.appendChild(renderer.domElement);

        const built = buildAvatarScene(data, garments, { skin: SKIN[look.skin], hair: HAIR_COLOURS[look.hair], style: look.style }, cssVar("--surface-2", "#e9e7e1"));
        const cam = makeCamera(w / h);
        const controls = new OrbitControls(cam, renderer.domElement);
        controls.target.set(0, 0.9, 0);
        controls.enablePan = false;
        controls.enableDamping = true;
        controls.minDistance = 1.8;
        controls.maxDistance = 4.5;
        controls.minPolarAngle = Math.PI * 0.3;
        controls.maxPolarAngle = Math.PI * 0.6;
        controls.autoRotate = !reduced;
        controls.autoRotateSpeed = 1.6;
        controls.addEventListener("start", () => {
          controls.autoRotate = false;
          setSpin(false);
        });
        controls.update();

        // Drop-in animation for each layer.
        const start = performance.now();
        const drops = built.layers.map((layer, i) => ({ layer, at: reduced ? -1 : 400 + i * 550 }));
        for (const d of drops) if (d.at > 0) d.layer.visible = false;
        const ease = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

        let frame = 0;
        const tick = (now: number) => {
          const t = now - start;
          for (const d of drops) {
            if (d.at < 0) continue;
            const k = Math.min(1, Math.max(0, (t - d.at) / 550));
            d.layer.visible = t >= d.at;
            d.layer.position.y = (1 - ease(k)) * 0.45;
          }
          controls.update();
          renderer.render(built.scene, cam);
          frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);

        api.current = {
          face: (deg) => {
            controls.autoRotate = false;
            setSpin(false);
            const r = cam.position.clone().sub(controls.target);
            const dist = Math.hypot(r.x, r.z);
            const a = (deg * Math.PI) / 180;
            cam.position.set(controls.target.x + Math.sin(a) * dist, cam.position.y, controls.target.z + Math.cos(a) * dist);
          },
          setSpin: (on) => {
            controls.autoRotate = on;
            setSpin(on);
          },
        };

        cleanup = () => {
          cancelAnimationFrame(frame);
          controls.dispose();
          built.dispose();
          renderer.dispose();
          renderer.domElement.remove();
          api.current = null;
        };
      } catch {
        if (!stop) setFailed(true);
      }
    })();
    return () => {
      stop = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids, look.skin, look.hair, look.style, play]);

  if (failed) return <DressUpAvatar garments={garments} label={label} play={play} />;
  return (
    <div className="avatar3d">
      <div ref={host} className="avatar3d-stage" />
      <div className="avatar3d-bar" role="group" aria-label="Turn the mannequin">
        <button type="button" onClick={() => api.current?.face(0)}>Front</button>
        <button type="button" onClick={() => api.current?.face(90)}>Side</button>
        <button type="button" onClick={() => api.current?.face(180)}>Back</button>
        <button type="button" aria-pressed={spin} onClick={() => api.current?.setSpin(!spin)}>
          {spin ? "Pause spin" : "Spin"}
        </button>
      </div>
    </div>
  );
}

/** Four stills (front, three-quarter, side, back) for the photobooth strip. */
export async function avatarBoothShots(garments: Garment[], look: { skin: number; hair: number; style: "bob" | "long" | "bun" }): Promise<string[]> {
  const { renderAngles } = await import("@/lib/avatar3d");
  return renderAngles(garments, { skin: SKIN[look.skin], hair: HAIR_COLOURS[look.hair], style: look.style }, "#e9e7e1", [0, 35, 90, 180]);
}

/** A full-size front render of the 3D model, used as the demo try-on photo. It's a CC0 3D body, not a real person. */
export async function demoModelPhoto(garments: Garment[], look: { skin: number; hair: number; style: "bob" | "long" | "bun" }): Promise<string> {
  const { renderAngles } = await import("@/lib/avatar3d");
  const [front] = await renderAngles(garments, { skin: SKIN[look.skin], hair: HAIR_COLOURS[look.hair], style: look.style }, "#ecebe7", [0], 768, 960);
  return front;
}
