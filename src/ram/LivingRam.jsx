import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { eventConfig } from '../data/eventConfig';
import { RAM_H, RAM_W, buildPositions, createRamRenderer, mouthAt, poseAt } from './ramRig';

/**
 * Linh dương biết cử động.
 * - padX: khoảng trống thêm bên trái ảnh (px ảnh gốc), dành chỗ cho lá thư
 * - children: vật đang ngậm, nằm giữa thân và môi trên
 * - getActing(t): trả về { look, toss, nibbleBoost } cho từng khung hình
 * - onFrame({ t, dt, mouth, nod, scale }): để vật đang ngậm bám theo miệng
 */
export default function LivingRam({ padX = 0, energy = 1, holding = false, getActing, onFrame, children, className = '', style }) {
  const bodyRef = useRef(null);
  const lipRef = useRef(null);
  const cb = useRef({});
  cb.current = { getActing, onFrame, energy };
  const still = useReducedMotion();
  const [noGl, setNoGl] = useState(false);
  const stageW = RAM_W + padX;

  useEffect(() => {
    let raf = 0;
    let disposed = false;
    let body;
    let lip;
    const image = new Image();
    image.src = eventConfig.goatImage;

    const start = () => {
      if (disposed) return;
      body = createRamRenderer(bodyRef.current, image);
      lip = holding ? createRamRenderer(lipRef.current, image, true) : null;
      if (!body) setNoGl(true);
      let t = 0;
      let last = performance.now();
      const sp = { nod: 0.05, nodV: 0, ear: 0, earV: 0 };

      const frame = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        t += dt;
        const acting = cb.current.getActing?.(t) || {};
        const pose = still ? poseAt(0, { energy: 0, lift: acting.lift }) : poseAt(t, { energy: cb.current.energy, ...acting });
        if (!still) {
          // Lò xo: đầu có quán tính, tai vẩy theo sau đầu
          const n = Math.max(1, Math.ceil(dt / 0.012));
          for (let i = 0; i < n; i += 1) {
            const h = dt / n;
            sp.nodV += (210 * (pose.nod - sp.nod) - 19 * sp.nodV) * h;
            sp.nod += sp.nodV * h;
            sp.earV += (-240 * sp.ear - 11 * sp.earV - sp.nodV * 26) * h;
            sp.ear += sp.earV * h;
          }
          pose.nod = sp.nod;
          pose.ear += Math.max(-0.2, Math.min(0.1, sp.ear));
        }
        const w = acting.hidden ? 0 : bodyRef.current?.clientWidth || 0;
        if (w) {
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          const pw = Math.round(w * dpr);
          const ph = Math.round((pw * RAM_H) / stageW);
          const pos = buildPositions(pose, padX, stageW, RAM_H);
          body?.draw(pos, pw, ph);
          lip?.draw(pos, pw, ph);
          const [mx, my] = mouthAt(pose);
          const scale = w / stageW;
          cb.current.onFrame?.({ t, dt, mouth: { x: (mx + padX) * scale, y: my * scale }, nod: pose.nod, scale });
        }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };

    if (image.complete && image.naturalWidth) start();
    else image.onload = start;
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      body?.dispose();
      lip?.dispose();
    };
  }, [holding, padX, stageW, still]);

  return (
    <div className={`relative ${className}`} style={{ aspectRatio: `${stageW} / ${RAM_H}`, ...style }}>
      <canvas ref={bodyRef} aria-hidden="true" className="ram-layer pointer-events-none absolute inset-0 h-full w-full" />
      {noGl && (
        <img
          src={eventConfig.goatImage}
          alt=""
          className="ram-layer pointer-events-none absolute bottom-0 right-0 h-full"
        />
      )}
      {children}
      {holding && (
        <canvas
          ref={lipRef}
          aria-hidden="true"
          className="ram-layer pointer-events-none absolute inset-0 h-full w-full"
        />
      )}
    </div>
  );
}
