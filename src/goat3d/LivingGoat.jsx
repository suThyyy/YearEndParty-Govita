import { useEffect, useRef } from 'react';
import { boneMatrices, bonePoint, goatPose3d, MOUTH3D } from './skeleton';
import { createGoatRenderer, project, rotation } from './renderer';

const cache = new Map();
const meshes = { original: 'goat3d.bin', jade: 'jade.bin', ibex: 'ibex.bin' };
const mouths = { original: MOUTH3D, jade: ['head', [1.115, 1.226, 0]], ibex: ['head', [1.125, 1.296, 0]] };

export function loadGoat(model = 'original') {
  if (!cache.has(model)) {
    const mesh = fetch(import.meta.env.BASE_URL + meshes[model])
      .then((response) => {
        if (!response.ok) throw new Error('Mesh ' + response.status);
        return response.arrayBuffer();
      })
      .catch((error) => {
        cache.delete(model);
        throw error;
      });
    cache.set(model, mesh);
  }
  return cache.get(model);
}

/**
 * Dê 3D đủ thân. Mỗi khung hình hỏi getActing(dt) -> tư thế + vị trí + máy quay, vẽ, rồi báo onFrame({ dt, mouth, nod, unit }).
 * onFail: máy không vẽ được WebGL hoặc không tải được lưới.
 */
export default function LivingGoat({ model = 'original', getActing, onFrame, onFail }) {
  const ref = useRef(null);
  const cb = useRef({});
  cb.current = { getActing, onFrame, onFail };

  useEffect(() => {
    const canvas = ref.current;
    let raf = 0;
    let off = false;
    let renderer;
    loadGoat(model)
      .then((data) => {
        if (off) return;
        renderer = createGoatRenderer(canvas, data, model);
        if (!renderer) throw new Error('WebGL');
        let bones;
        let last = performance.now();
        const sp = { nod: 0, v: 0 };
        let slow = 0;
        let quality = Math.min(2, window.devicePixelRatio || 1);
        const frame = (now) => {
          raf = requestAnimationFrame(frame);
          const raw = (now - last) / 1000;
          const dt = Math.min(0.06, raw);
          last = now;
          // Máy yếu thì tự hạ độ nét, giữ cho chuyển động mượt
          slow = slow * 0.95 + (raw > 0.024 && raw < 0.2 ? 0.05 : 0);
          if (slow > 0.6 && quality > 1) {
            quality = Math.max(1, quality - 0.35);
            slow = 0;
          }
          const g = cb.current.getActing(dt);
          if (!g) return;
          const n = Math.max(1, Math.ceil(dt / 0.012));
          for (let i = 0; i < n; i += 1) {
            sp.v += (190 * ((g.nod || 0) - sp.nod) - 17 * sp.v) * (dt / n);
            sp.nod += sp.v * (dt / n);
          }
          const pose = goatPose3d({ ...g.pose, nod: g.still ? g.nod || 0 : sp.nod });
          bones = boneMatrices(pose, bones);
          const w = canvas.clientWidth;
          const h = canvas.clientHeight;
          const scene = { ...g, bones, rot: rotation(g.yaw, g.pitch, g.roll || 0), at: g.pos, w: Math.round(w * quality), h: Math.round(h * quality), cssW: w };
          if (w && h) renderer.draw(scene);
          const mouth = project(bonePoint(bones, ...mouths[model]), scene);
          cb.current.onFrame({ dt, mouth, nod: sp.nod, unit: g.cam.unit * mouth.k });
        };
        raf = requestAnimationFrame(frame);
      })
      .catch((e) => {
        console.warn('Dê 3D không chạy được, dùng bản ảnh:', e.message);
        if (!off) cb.current.onFail?.();
      });
    return () => {
      off = true;
      cancelAnimationFrame(raf);
      renderer?.dispose();
    };
  }, [model]);

  return <canvas ref={ref} className="goat-canvas" aria-hidden="true" />;
}
