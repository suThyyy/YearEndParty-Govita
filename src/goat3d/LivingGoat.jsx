import { useEffect, useRef } from 'react';
import { blinkAt, boneMatrices, bonePoint, goatPose3d, skeletonOf } from './skeleton';
import { MODELS } from './models';
import { createGoatRenderer, project, rotation } from './renderer';

const cache = new Map();
const once = (key, load) => {
  if (!cache.has(key)) cache.set(key, load().catch((error) => (cache.delete(key), Promise.reject(error))));
  return cache.get(key);
};

/** Tải lưới (và tranh phủ nếu có) của một tạo hình */
export function loadGoat(model = 'original') {
  const { mesh, art } = MODELS[model];
  return Promise.all([
    once(mesh, async () => {
      const response = await fetch(import.meta.env.BASE_URL + mesh);
      if (!response.ok) throw new Error('Mesh ' + response.status);
      return response.arrayBuffer();
    }),
    art && once(art, async () => {
      const image = new Image();
      image.src = import.meta.env.BASE_URL + art;
      await image.decode();
      return image;
    }),
  ]);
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
      .then(([data, art]) => {
        if (off) return;
        renderer = createGoatRenderer(canvas, data, model, art);
        const { joints, mouth: lips, limb } = MODELS[model];
        const skeleton = skeletonOf(joints);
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
          const pose = goatPose3d({ ...g.pose, nod: g.still ? g.nod || 0 : sp.nod }, limb);
          bones = boneMatrices(pose, bones, skeleton);
          const w = canvas.clientWidth;
          const h = canvas.clientHeight;
          const scene = { ...g, bones, blink: g.still ? 0 : blinkAt(g.time), rot: rotation(g.yaw, g.pitch, g.roll || 0), at: g.pos, w: Math.round(w * quality), h: Math.round(h * quality), cssW: w };
          if (w && h) renderer.draw(scene);
          const mouth = project(bonePoint(bones, 'head', lips), scene);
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
