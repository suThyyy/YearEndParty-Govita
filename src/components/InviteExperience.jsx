import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { eventConfig } from '../data/eventConfig';
import { createFx } from '../ram/fx';
import LivingRam from '../ram/LivingRam';
import { RAM_H, RAM_W } from '../ram/ramRig';
import { createSilk } from '../ram/silk';
import Envelope, { EnvelopeBack, EnvelopeFace, EnvelopeFlap, EnvelopeFront, EnvelopeSeal } from './Envelope';
import GovitaLogo from './GovitaLogo';
import InvitationCard from './InvitationCard';

const PAD_X = 120;
const STAGE_W = RAM_W + PAD_X;
const LETTER_W = 372; // px ảnh gốc
const GRIP = { x: 0.47, y: 0.05 };
const RUN_SEC = 2.7;
const BOUNDS = 4; // số bước phi khi chạy vào

/* Mốc thời gian (giây) tính từ lúc bấm lá thư */
const T = { release: 0.4, land: 1.15, pop: 1.3, flap: [1.38, 1.86], rise: [1.8, 2.5], drop: [2.42, 3.05], leap: [0.98, 1.95], end: 3.15 };

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const part = (t, [a, b]) => clamp((t - a) / (b - a));
const easeOut = (k, p = 3) => 1 - (1 - k) ** p;
const easeIn = (k, p = 3) => k ** p;
const easeInOut = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const bump = (t, at, dur) => (t > at && t < at + dur ? Math.sin(((t - at) / dur) * Math.PI) : 0);
/** Tới đích, quá đà một chút rồi lùi lại */
const settle = (k) => 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2;

function layout(W, H) {
  const wide = W >= H * 1.3;
  const s = Math.min((W * (wide ? 0.97 : 0.935)) / 890, (H * (wide ? 0.8 : 0.6)) / 930, 1.05);
  const envW = Math.min(W * 0.84, Math.max(300, H * 0.58), 560);
  return { W, H, s, top: H - 1000 * s - (wide ? 0 : Math.max(26, H * 0.035)), envW, envH: envW * 0.625 };
}

export default function InviteExperience({ isOpen, onOpen, onClose, recipient }) {
  const still = useReducedMotion();
  const el = useRef({}).current;
  const ref = (name) => (node) => {
    el[name] = node;
  };
  const [box, setBox] = useState(null);
  const [done, setDone] = useState(false);
  const m = useRef({ start: null, click: null, angle: 0, vel: 0, lookX: 0, lookY: 0, toX: 0, toY: 0, hover: 0, silkT: 0, step: 0, hit: { x: 0, at: -9, amp: 0 }, mouth: null, fired: {} }).current;

  useEffect(() => {
    const ro = new ResizeObserver(() => setBox(layout(el.root.clientWidth, el.root.clientHeight)));
    ro.observe(el.root);
    const onMove = (e) => {
      m.toX = (e.clientX / window.innerWidth) * 2 - 1;
      m.toY = 1 - (e.clientY / window.innerHeight) * 2;
    };
    window.addEventListener('pointermove', onMove);
    m.silks = [createSilk(el.back, false), createSilk(el.front, true)];
    m.fx = createFx(el.fx);
    return () => {
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      m.silks.forEach((k) => k?.dispose());
    };
  }, [m, el]);

  useEffect(() => {
    setDone(false);
    m.fired = {};
    if (isOpen) {
      m.click = performance.now() - (still ? T.end * 1000 : 0);
    } else if (m.click !== null) {
      // Đóng thiệp: linh dương chạy vào lại từ đầu
      m.click = null;
      m.start = performance.now();
      m.step = 0;
      m.fx.clear();
    }
  }, [isOpen, m, still]);

  const skip = () => {
    if (!done && m.click !== null) m.click = Math.min(m.click, performance.now() - T.end * 1000);
  };
  const once = (key, run) => {
    if (m.fired[key]) return;
    m.fired[key] = true;
    run();
  };

  /** Phong bì bay ra giữa, bật con dấu, lật nắp, thiệp rút lên, phong bì rơi xuống */
  const playLetter = (t) => {
    if (!el.envBack || !el.scroller) return;
    const { W, H, envW, envH, s } = box;
    const card = el.scroller.querySelector('.letter-card');
    const tools = el.scroller.querySelectorAll('.card-tools');
    const from = m.mouth;
    if (!from) return;

    const fly = easeInOut(part(t, [T.release, T.land]));
    const rise = easeInOut(part(t, T.rise));
    const drop = easeIn(part(t, T.drop), 2.2);
    const since = Math.max(0, t - T.land);
    const bounce = Math.exp(-7 * since) * Math.sin(since * 21);

    // Cung bay: từ miệng vọt lên cao rồi hạ xuống giữa
    const tx = W / 2;
    const ty = H * 0.47;
    const px = mix(from.x, tx, 0.25);
    const py = Math.min(from.y - H * 0.55, H * 0.02);
    const q = 1 - fly;
    const x = q * q * from.x + 2 * q * fly * px + fly * fly * tx;
    let y = q * q * from.y + 2 * q * fly * py + fly * fly * ty;
    y += rise * H * 0.17 + drop * H * 0.8;
    const scale = mix(from.scale, 1, easeIn(fly, 1.4)) * (1 + bounce * 0.07);
    const angle = mix(from.angle, 0, fly) + Math.sin(fly * Math.PI) * 0.42 + bounce * 0.05 + drop * 0.16;
    const tiltX = Math.sin(fly * Math.PI) * 38;
    const shown = t >= T.release && drop < 1;
    const pose = `translate(${x - envW / 2}px, ${y - envH / 2}px) perspective(1400px) rotate(${angle}rad) rotateX(${tiltX}deg) scale(${scale})`;
    ['envBack', 'envFront', 'envFace'].forEach((k) => {
      el[k].style.transform = pose;
      el[k].style.opacity = shown ? 1 - easeIn(drop, 2) : 0;
    });
    const flap = easeInOut(part(t, T.flap));
    const theta = flap * 180;
    el.envFlap.style.transform = pose;
    el.envHinge.style.transform = `rotateX(${theta}deg)`;
    el.envFlap.style.opacity = shown ? 1 - easeIn(drop, 2) : 0;
    el.envFlap.style.zIndex = theta > 90 ? 1 : 5;
    el.envFlap.classList.toggle('is-open', theta > 90);

    const pop = part(t, [T.pop - 0.12, T.pop + 0.16]);
    el.envText.style.opacity = 1 - part(t, [T.pop - 0.1, T.pop + 0.05]);
    el.envSeal.style.transform = `translate(-50%, -50%) scale(${pop < 0.4 ? 1 - pop * 0.35 : mix(0.86, 1.7, (pop - 0.4) / 0.6)})`;
    el.envSeal.style.opacity = 1 - part(pop, [0.45, 1]);

    if (t > T.release && t < T.land) m.fx.trail(x, y, s * 1.6, 3);
    if (t > T.pop) once('pop', () => t < T.end - 0.4 && (m.fx.ring(x, y + envH * 0.08, envW * 0.62), m.fx.trail(x, y + envH * 0.08, s * 4, 14)));
    if (t > T.rise[0]) once('burst', () => t < T.end - 0.4 && (m.fx.burst(x, y - envH * 0.35, clamp(H / 900, 0.7, 1.1)), m.fx.ring(x, y - envH * 0.3, envW * 0.9, 0.9)));

    // Thiệp: nằm trong phong bì -> rút lên -> phóng tới vị trí cuối
    if (!m.cardRect || m.cardRect.W !== W) {
      const a = card.style.transform;
      card.style.transform = 'none';
      const r = card.getBoundingClientRect();
      const o = el.root.getBoundingClientRect();
      m.cardRect = { W, x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
      card.style.transform = a;
    }
    const F = m.cardRect;
    const inner = (envW * 0.9) / F.w;
    const envTop = y - envH / 2;
    const outTop = envTop + envH * 0.05 - rise * Math.min(F.h * inner * 0.8, H * 0.47 + H * 0.17 - envH * 0.45 - H * 0.02);
    const go = part(t, T.drop);
    const big = settle(go);
    const cs = mix(inner, 1, big);
    const cx = mix(W / 2 - (F.w * inner) / 2, F.x, clamp(big, 0, 1.2));
    const cy = mix(go ? (m.cardTop ??= outTop) : outTop, F.y, big);
    if (!go) m.cardTop = null;
    const visible = t >= T.flap[0];
    const hiddenBelow = Math.max(0, (cy + F.h * cs - (y + envH / 2 - 4)) / cs);
    card.style.visibility = visible ? 'visible' : 'hidden';
    card.style.transformOrigin = '0 0';
    card.style.transform = go >= 1 ? 'none' : `translate(${cx - F.x}px, ${cy - F.y}px) scale(${cs})`;
    card.style.clipPath = go > 0.35 || hiddenBelow <= 0 ? 'none' : `inset(0 0 ${hiddenBelow}px 0)`;
    tools.forEach((n, i) => {
      const k = easeOut(part(t, [T.end - 0.35 + i * 0.08, T.end + 0.15 + i * 0.08]));
      n.style.opacity = k;
      n.style.transform = `translateY(${(1 - k) * 14}px)`;
    });
    if (t > T.end + 0.3) once('done', () => setDone(true));
  };

  const getActing = (time) => {
    if (!box) return {};
    const { W, H, s, top } = box;
    const now = performance.now();
    m.start ??= now;
    const dt = Math.min(0.06, (now - (m.now ?? now)) / 1000);
    m.now = now;
    const age = still ? 99 : (now - m.start) / 1000;
    const t = m.click === null ? -1 : (now - m.click) / 1000;

    /* --- Chạy vào: phi từng bước, quá đà rồi phanh lại --- */
    const run = clamp(age / RUN_SEC);
    const left = 1 - run;
    const enter = run < 1 ? easeOut(run, 1.9) + 0.055 * Math.sin(clamp((run - 0.62) / 0.38) * Math.PI) : 1;
    const stride = Math.min(BOUNDS, easeOut(run, 1.25) * BOUNDS);
    const inAir = stride % 1;
    const force = run < 1 ? (1 - (stride / BOUNDS) * 0.62) : 0;
    const air = Math.sin(inAir * Math.PI) * force;
    const rising = Math.cos(inAir * Math.PI) * force;
    const brake = bump(age, RUN_SEC - 0.5, 0.85);

    let x = W / 2 + (1 - enter) * (W * 0.5 + 640 * s);
    let y = top - air * H * 0.125;
    let tilt = rising * 11 - brake * 5;
    let sx = 1 + rising * 0.02 - (run < 1 ? bump(inAir, 0, 0.16) * 0.03 : 0);
    let sy = 1 + Math.abs(rising) * 0.045 - (run < 1 ? bump(inAir, 0, 0.18) * 0.07 : 0);

    if (Math.floor(stride) > m.step && run < 1) {
      m.step = Math.floor(stride);
      const p = 1 - m.step * 0.16;
      m.hit = { x, at: now, amp: p };
      m.fx.splash(x + 60 * s, top + 905 * s, s * 1.25, p);
    }
    if (run < 0.85) m.fx.trail(x + 330 * s, y + 420 * s, s * 1.5, 1);

    /* --- Nghỉ: lâu lâu rướn tới, chìa thư ra mời --- */
    const idle = Math.max(0, age - RUN_SEC - 0.8);
    const offer = t < 0 && !still ? bump(idle % 5.2, 1.1, 1.7) ** 1.5 : 0;
    sx *= 1 + offer * 0.045;
    sy *= 1 + offer * 0.045;
    x -= offer * 26 * s;

    /* --- Bấm thư: cúi lấy đà, hất lên, dõi theo, rồi nhảy lao xuống lụa --- */
    let toss = 0;
    let hidden = false;
    if (t >= 0) {
      const crouch = bump(t, 0, 0.34);
      const fling = bump(t, 0.2, 0.5);
      toss = -0.95 * crouch + 1.9 * fling + 0.6 * part(t, [0.5, 0.75]);
      y += crouch * 34 * s - fling * 26 * s;
      sy *= 1 - crouch * 0.05 + fling * 0.04;
      const k = part(t, T.leap);
      x -= W * 0.5 * k ** 1.15;
      y += H * (-0.62 * k + 2.1 * k * k);
      tilt += mix(16, -44, k) * clamp(k * 6);
      hidden = k >= 1;
      if (k > 0) once('jump', () => t < T.leap[1] && m.fx.splash(x, top + 900 * s, s * 1.4, 1.1));
      if (k > 0.62) once('dive', () => {
        m.hit = { x, at: now, amp: 1.7 };
        if (t < T.end) m.fx.splash(x - 80 * s, H - 30, s * 1.9, 1.5);
      });
    }

    // 396: tâm ngang của linh dương kèm lá thư. Xoay và co giãn quanh ngực để chân dính vào lụa
    const ox = (PAD_X + 470) * s;
    const oy = 880 * s;
    el.stage.style.transformOrigin = `${ox}px ${oy}px`;
    el.stage.style.transform = `translate(${x - (PAD_X + 396) * s}px, ${y}px) rotate(${tilt}deg) scale(${sx}, ${sy})`;
    el.stage.style.visibility = hidden ? 'hidden' : 'visible';

    /* --- Lụa, vầng sáng, hạt --- */
    const leapK = t >= 0 ? bump(t, T.leap[0], 1.4) : 0;
    const speed = Math.max(left ** 0.8, leapK * 0.8);
    m.silkT += dt * (1 + speed * 5.5);
    const hitAge = (now - m.hit.at) / 1000;
    const silkCx = W / 2 + 60 * s;
    const silk = { w: W, h: H, time: m.silkT, cx: silkCx, unit: 1000 * s, surge: speed, hit: { x: (m.hit.x - silkCx) / (1000 * s), age: hitAge, amp: hitAge < 4 ? m.hit.amp : 0 } };
    m.silks[0]?.draw({ ...silk, base: top + 800 * s });
    m.silks[1]?.draw({ ...silk, base: top + 868 * s });
    const glow = easeOut(clamp(age / 1.6));
    el.halo.style.transform = `translate(${W / 2 + m.lookX * -10}px, ${top + 430 * s - offer * 8}px) scale(${s * (0.6 + 0.4 * glow) * (1 + bump(age, RUN_SEC - 0.35, 0.8) * 0.07)})`;
    el.halo.style.opacity = glow;
    m.fx.draw(dt, W, H);
    if (t >= 0) playLetter(t);

    const f = Math.min(1, dt * 4);
    m.lookX += (m.toX - m.lookX) * f;
    m.lookY += (m.toY - m.lookY) * f;
    return {
      hidden,
      energy: 1,
      lift: 0.05 - rising * 0.17 + brake * 0.16 + offer * 0.07,
      look: m.lookY,
      yaw: m.lookX * 0.9 - offer * 0.5,
      toss,
      nibbleBoost: t < 0 ? m.hover : 0,
      earBack: Math.max(left ** 0.6 * (run < 1 ? 1 : 0), t > T.leap[0] ? 1 : 0),
      time,
    };
  };

  const onFrame = ({ dt, mouth, nod, scale }) => {
    const node = el.letter;
    if (!node || !box) return;
    // Lá thư là con lắc treo ở miệng: đo gia tốc thật của miệng trên màn hình
    const grip = node.querySelector('.env-grip').getBoundingClientRect();
    if (m.grip && dt > 0 && !still) {
      const vx = (grip.left - m.grip.x) / dt;
      const vy = (grip.top - m.grip.y) / dt;
      const ax = clamp((vx - m.grip.vx) / dt, -9000, 9000) / (scale * 1000);
      const n = Math.max(1, Math.ceil(dt / 0.012));
      for (let i = 0; i < n; i += 1) {
        m.vel += (-46 * m.angle - 3 * m.vel + ax * 2.2 * Math.cos(m.angle)) * (dt / n);
        m.angle = clamp(m.angle + m.vel * (dt / n), -0.75, 0.75);
      }
      m.grip = { x: grip.left, y: grip.top, vx, vy };
    } else m.grip = { x: grip.left, y: grip.top, vx: 0, vy: 0 };

    const t = m.click === null ? -1 : (performance.now() - m.click) / 1000;
    const angle = -0.07 + nod * 0.55 + m.angle;
    const k = (LETTER_W * scale) / box.envW;
    node.style.transform = `translate(${mouth.x - box.envW * GRIP.x}px, ${mouth.y - box.envH * GRIP.y}px) rotate(${angle}rad) scale(${k})`;
    if (t < T.release) {
      const r = node.getBoundingClientRect();
      const o = el.root.getBoundingClientRect();
      m.mouth = { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top, angle, scale: k };
    }
    node.style.visibility = t < T.release ? 'visible' : 'hidden';
  };

  const w = box ? box.s * STAGE_W : 1;
  const envStyle = box ? { width: box.envW, height: box.envH } : undefined;
  return (
    <div ref={ref('root')} className={`experience ${isOpen ? 'is-open' : ''}`}>
      <div ref={ref('halo')} className="halo" aria-hidden="true" />
      <canvas ref={ref('back')} className="silk" aria-hidden="true" />
      <div ref={ref('stage')} className="ram-stage" style={{ width: w, height: (w * RAM_H) / STAGE_W }}>
        {box && (
          <LivingRam padX={PAD_X} holding getActing={getActing} onFrame={onFrame}>
            <button
              ref={ref('letter')}
              type="button"
              className="letter-btn"
              style={{ ...envStyle, transformOrigin: `${GRIP.x * 100}% ${GRIP.y * 100}%` }}
              onClick={onOpen}
              onPointerEnter={() => (m.hover = 1)}
              onPointerLeave={() => (m.hover = 0)}
              aria-label="Lá thư mời, chạm để mở thiệp"
            >
              <Envelope />
              <i className="env-grip" style={{ left: `${GRIP.x * 100}%`, top: `${GRIP.y * 100}%` }} />
            </button>
          </LivingRam>
        )}
      </div>
      <canvas ref={ref('front')} className="silk" aria-hidden="true" />

      <div className="intro">
        <GovitaLogo className="h-11 sm:h-14" />
        <h1>
          {eventConfig.lockupTitle.join(' ').split(' ').map((word, i) => (
            <span key={word} style={{ animationDelay: `${0.25 + i * 0.16}s` }}>
              {word}{' '}
            </span>
          ))}
        </h1>
        <p>{eventConfig.tagline}</p>
      </div>
      <p className="hint">Chạm vào lá thư để mở thiệp</p>

      {isOpen && box && (
        <div className="opening" onClick={skip}>
          <span ref={ref('envBack')} className="env-part" style={{ ...envStyle, zIndex: 1 }}><EnvelopeBack /></span>
          <div ref={ref('scroller')} className={`card-scroll ${done ? 'is-done' : ''}`}>
            <InvitationCard recipient={recipient} onClose={onClose} />
          </div>
          <span ref={ref('envFront')} className="env-part" style={{ ...envStyle, zIndex: 4 }}><EnvelopeFront /></span>
          <span ref={ref('envFlap')} className="env-part env-flap" style={{ ...envStyle, zIndex: 5 }}>
            <span ref={ref('envHinge')} className="env-hinge"><EnvelopeFlap /></span>
          </span>
          <span ref={ref('envFace')} className="env-part" style={{ ...envStyle, zIndex: 6 }}>
            <span ref={ref('envText')} className="absolute inset-0"><EnvelopeFace /></span>
            <span ref={ref('envSeal')} className="env-seal-spot"><EnvelopeSeal /></span>
          </span>
        </div>
      )}
      <canvas ref={ref('fx')} className="silk fx" aria-hidden="true" />
    </div>
  );
}
