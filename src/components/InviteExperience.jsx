import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { eventConfig } from '../data/eventConfig';
import { createDirector, reaction, smooth } from '../goat3d/directors';
import LivingGoat from '../goat3d/LivingGoat';
import { MODELS } from '../goat3d/models';
import { createFx } from '../ram/fx';
import LivingRam from '../ram/LivingRam';
import { RAM_H, RAM_W } from '../ram/ramRig';
import { createSilk } from '../ram/silk';
import { createSky } from '../ram/sky';
import Envelope, { EnvelopeBack, EnvelopeFace, EnvelopeFlap, EnvelopeFront, EnvelopeSeal } from './Envelope';
import GovitaLogo from './GovitaLogo';
import InvitationCard from './InvitationCard';

const PAD_X = 120;
const STAGE_W = RAM_W + PAD_X;
const LETTER_W = 372; // px ảnh gốc
const PHOTO_GRIP = { x: 0.47, y: 0.05 };
const CORD_GRIP = { x: 0.50, y: -0.66 };
const FADE_SEC = 0.7; // linh dương hiện dần tại chỗ khi vào trang

/* Mốc thời gian (giây) tính từ lúc bấm lá thư */
const T = { release: 0.4, land: 1.15, pop: 1.3, flap: [1.38, 1.86], rise: [1.8, 2.5], drop: [2.42, 3.05], leap: [0.98, 1.95], end: 3.15 };

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const part = (t, [a, b]) => clamp((t - a) / (b - a));
const easeOut = (k, p = 3) => 1 - (1 - k) ** p;
const easeIn = (k, p = 3) => k ** p;
const easeInOut = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const bump = (t, at, dur) => (t > at && t < at + dur ? Math.sin(((t - at) / dur) * Math.PI) : 0);
const rndSpread = (k, unit) => (Math.random() - 0.3) * unit * k;
/** Tới đích, quá đà một chút rồi lùi lại */
const settle = (k) => 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2;

/** introEnd: mép dưới cụm tiêu đề, để sừng không đè lên chữ khi màn hình dọc thấp */
function layout(W, H, introEnd) {
  const wide = W >= H * 1.3;
  let s = Math.min((W * (wide ? 0.97 : 0.9)) / 890, (H * (wide ? 0.8 : 0.6)) / 930, 1.05);
  // Màn hình dọc thấp: thu nhỏ linh dương để lá thư không tụt quá 70% chiều cao
  if (!wide) s = Math.min(s, Math.max(0.24, (H * 0.7 - introEnd - 14) / 740));
  const lowest = H - 1000 * s - (wide ? 0 : Math.max(26, H * 0.035));
  // Màn hình dọc: tâm lá thư (840 trên ảnh gốc) nằm quanh 62% chiều cao, vừa tầm ngón tay.
  // Màn hình ngang: cả linh dương lẫn lá thư nằm giữa.
  const wanted = wide ? H * 0.5 - 520 * s : Math.max(H * 0.62 - 840 * s, introEnd + 14 - 100 * s);
  const top = Math.min(wanted, lowest);
  const envW = Math.min(W * 0.84, Math.max(300, H * 0.58), 560);
  return { W, H, s, top, lowest, envW, envH: envW * 0.625 };
}

/** Bố cục cho dê đủ thân: unit là số px của một đơn vị dê (dê cao khoảng 1,9 đơn vị) */
function layout3d(W, H, introEnd, intro) {
  const wide = W >= H * 1.3;
  const free = H * 0.86 - introEnd;
  const unit = wide ? Math.min(H * 0.365, W * 0.224) : Math.max(90, Math.min(W * 0.405, free / 2.26));
  // Màn hình dọc: đứng quanh giữa để lá thư vừa tầm ngón tay, còn dư chỗ thì chia đều trên dưới
  const ground = wide ? H * 0.855 : Math.min(H * 0.86, introEnd + 2.18 * unit + Math.max(0, free - 2.26 * unit) * 0.42);
  const s = unit / 420;
  const top = ground - 872 * s;
  // Chừa chỗ cho lá thư ở phía mặt dê
  const cam = { cx: wide ? W * (createDirector(intro, true).right ? 0.61 : 0.665) : W / 2 + unit * 0.2, ground, horizon: ground - unit * 1.05, unit, dist: 6.5 };
  const envW = Math.min(W * 0.84, Math.max(300, H * 0.58), 560);
  return { W, H, s, top, lowest: Math.max(top, H - 1000 * s - 30), envW, envH: envW * 0.625, cam, wide };
}

/**
 * Mọi tạo hình đều là dê 3D đủ thân. Máy không vẽ được WebGL thì về ảnh bán thân.
 */
export default function InviteExperience({ isOpen, onOpen, onClose, recipient, intro = eventConfig.intro, model = eventConfig.goatModel ?? 'jade' }) {
  const still = useReducedMotion();
  const [no3d, setNo3d] = useState(false);
  const is3d = !no3d;
  const withCord = is3d && model === 'ibex';
  const GRIP = withCord ? CORD_GRIP : PHOTO_GRIP;
  const el = useRef({}).current;
  const ref = (name) => (node) => {
    el[name] = node;
  };
  const [box, setBox] = useState(null);
  const [done, setDone] = useState(false);
  const m = useRef({ start: null, click: null, angle: 0, vel: 0, lookX: 0, lookY: 0, toX: 0, toY: 0, hover: 0, silkT: 0, hit: { x: 0, at: -9, amp: 0 }, mouth: null, fired: {} }).current;

  // Mở đầu bằng cảnh đêm: dựng trời sao trước khi trang hiện ra, không chờ tải xong con dê
  useLayoutEffect(() => {
    m.sky = createSky(el.sky);
    if (is3d && intro === 'than-ho-menh' && !still && m.start === null) {
      el.night.style.visibility = 'visible';
      el.root.classList.add('is-night', 'is-coming');
      m.sky?.draw(0, el.root.clientWidth, el.root.clientHeight);
    } else if (!is3d) el.root.classList.remove('is-night', 'is-coming');
  }, [m, el, is3d, intro, still]);

  useEffect(() => {
    const measure = () => el.root && setBox((is3d ? layout3d : layout)(el.root.clientWidth, el.root.clientHeight, el.intro.offsetTop + el.intro.offsetHeight, intro));
    const ro = new ResizeObserver(measure);
    ro.observe(el.root);
    ro.observe(el.intro);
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
  }, [m, el, is3d, intro]);

  useEffect(() => {
    setDone(false);
    m.fired = {};
    if (isOpen) {
      m.click = performance.now() - (still ? T.end * 1000 : 0);
    } else if (m.click !== null) {
      // Đóng thiệp: linh dương hiện lại ở giữa
      m.click = null;
      // Dê 3D: đứng lại ở giữa, không diễn lại màn xuất hiện
      m.start = performance.now() - (is3d ? 9000 : 0);
      m.back = performance.now();
      m.angle = 0;
      m.vel = 0;
      m.grip = null;
      m.fx.clear();
    }
  }, [isOpen, m, still, is3d]);

  const skip = () => {
    if (!done && m.click !== null) m.click = Math.min(m.click, performance.now() - T.end * 1000);
  };
  /** Chạm vào đâu trên sân khấu cũng mở thiệp. Dê chưa tới nơi thì đợi nó đứng lại rồi mở */
  const openAnywhere = () => {
    if (isOpen) return;
    if (!box || (is3d && !m.ready)) m.queued = true;
    else onOpen();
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

  /** Lụa, vầng sáng, hạt và màn mở thư — dùng chung cho cả hai loại dê */
  const drawScene = (dt, { t, now, glow, speed, offer = 0 }) => {
    const { W, H, s, top, lowest } = box;
    m.silkT += dt * (1 + speed * 5.5);
    const hitAge = (now - m.hit.at) / 1000;
    // Mở thiệp thì lụa hạ xuống đáy, để chữ và nút dưới thiệp nằm trên nền sáng
    const silkTop = mix(top, lowest, easeInOut(part(t, [1.3, 2.7])));
    const midX = box.cam ? box.cam.cx : W / 2;
    const silkCx = midX + 60 * s;
    const silk = { w: W, h: H, time: m.silkT, cx: silkCx, unit: 1000 * s, surge: speed, hit: { x: (m.hit.x - silkCx) / (1000 * s), age: hitAge, amp: hitAge < 4 ? m.hit.amp : 0 } };
    m.silks[0]?.draw({ ...silk, base: silkTop + 800 * s });
    m.silks[1]?.draw({ ...silk, base: silkTop + 868 * s });
    el.halo.style.transform = `translate(${midX + m.lookX * -10}px, ${top + 430 * s - offer * 8}px) scale(${s * (0.6 + 0.4 * glow)})`;
    el.halo.style.opacity = glow;
    m.fx.draw(dt, W, H);
    if (t >= 0) playLetter(t);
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

    const appear = easeOut(clamp(age / FADE_SEC));
    let x = W / 2;
    let y = top;
    let tilt = 0;
    let sx = 1;
    let sy = 1;

    /* --- Nghỉ: lâu lâu rướn tới, chìa thư ra mời --- */
    const idle = Math.max(0, age - 0.6);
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

    // 388: tâm ngang của linh dương kèm lá thư. Xoay và co giãn quanh ngực để chân dính vào lụa
    const ox = (PAD_X + 470) * s;
    const oy = 880 * s;
    el.stage.style.transformOrigin = `${ox}px ${oy}px`;
    el.stage.style.transform = `translate(${x - (PAD_X + 388) * s}px, ${y}px) rotate(${tilt}deg) scale(${sx}, ${sy})`;
    el.stage.style.visibility = hidden ? 'hidden' : 'visible';
    el.stage.style.opacity = appear;

    drawScene(dt, { t, now, glow: easeOut(clamp(age / 1.6)), speed: t >= 0 ? bump(t, T.leap[0], 1.4) * 0.8 : 0, offer });

    const f = Math.min(1, dt * 4);
    m.lookX += (m.toX - m.lookX) * f;
    m.lookY += (m.toY - m.lookY) * f;
    return {
      hidden,
      energy: 1,
      lift: 0.05 + offer * 0.07,
      look: m.lookY,
      yaw: m.lookX * 0.9 - offer * 0.5,
      toss,
      nibbleBoost: t < 0 ? m.hover : 0,
      earBack: t > T.leap[0] ? 1 : 0,
      time,
    };
  };

  /** Dê 3D: đạo diễn cho vị trí, tư thế; trả về cho LivingGoat vẽ */
  const direct3d = (dt) => {
    if (!box?.cam) return null;
    const { W, H, s, cam, wide } = box;
    const now = performance.now();
    if (m.start === null || m.wide !== wide) {
      if (m.start === null) m.start = now;
      m.wide = wide;
      m.director = createDirector(intro, wide);
      m.fired = {};
    }
    const { T: end, land, lands = [] } = m.director;
    const age = still ? 99 : (now - m.start) / 1000;
    const t = m.click === null ? -1 : (now - m.click) / 1000;
    const g = m.director.at(t >= 0 ? Math.max(age, end + 1.5) : age);
    const re = reaction(t, wide, m.director.right);
    const time = now / 1000;

    // Đứng nghỉ: lâu lâu rướn đầu chìa thư ra mời
    const idle = age - end - 0.6;
    const offer = t < 0 && idle > 0 && !still ? bump(idle % 5.6, 1.2, 1.8) ** 1.5 : 0;
    const pos = [...g.pos];
    let { yaw, run, phase, air, crouch, trail } = g;
    if (t >= 0) {
      re.pos.forEach((v, i) => (pos[i] += v));
      yaw = mix(yaw, re.yaw, re.turn);
      run = Math.max(run, re.run);
      phase = re.phase;
      air = Math.max(air, re.air);
      crouch = Math.max(crouch, re.crouch);
      trail = Math.max(trail, re.run * 0.9);
    }
    const f = Math.min(1, dt * 4);
    m.lookX += (m.toX - m.lookX) * f;
    m.lookY += (m.toY - m.lookY) * f;
    const calm = smooth(end - 0.3, end + 0.5, age) * (t < 0 ? 1 : 0);
    // Dê chibi đứng quay mặt về người xem nhiều hơn
    const face = MODELS[model].face || 0;
    yaw += (t < 0 ? 1 : 1 - re.turn) * (m.director.right ? -1 : 1) * face * (wide ? 1 : 0.3) * (end ? smooth(end - 1.1, end + 0.2, age) : 1);
    yaw += m.lookX * 0.1 * calm;

    // Pixel của một điểm trên mặt đất
    const eye = (cam.ground - cam.horizon) / cam.unit;
    const k = cam.dist / Math.max(0.05, cam.dist - pos[2]);
    const px = cam.cx + pos[0] * cam.unit * k;
    const floor = cam.horizon + eye * cam.unit * k;
    const py = floor - pos[1] * cam.unit * k;
    if (t < 0 && !still) {
      const stomp = (power) => {
        m.hit = { x: px, at: now, amp: power };
        m.fx.splash(px, floor + 6, s * 1.5 * k, power);
      };
      lands.forEach((at, i) => age > at && age < at + 0.5 && once(`hop${i}`, () => stomp(0.7)));
      if (age > land && age < land + 0.6) once('land', () => {
        stomp(1.1);
        m.fx.ring(px, floor, cam.unit * 1.5, 0.9);
      });
      if (g.speed > 0.05 && g.k < 0.97 && !g.gather) m.fx.trail(px + rndSpread(k, cam.unit), py - cam.unit * 0.9 * k, s * 2 * Math.min(1.4, k), 1);
      if (g.gather > 0.1) {
        const cy = cam.ground - cam.unit * 0.95;
        if (wide) [-1, 1].forEach((side) => m.fx.converge(cam.cx, cy, s * 1.9, side, 2));
        else m.fx.converge(cam.cx, cy, s * 1.7, 0, 3);
      }
    }
    if (t > 1 && t < 1.9) m.fx.trail(px, py - cam.unit * 0.9, s * 2, 2);

    // Đêm rồi bình minh: quầng sáng nở ra từ chân dê
    const night = t >= 0 ? 0 : g.night;
    if (el.night) {
      const R = (g.dawn || 0) ** 1.4 * (Math.hypot(W, H) * 1.15 + 240) - 240;
      el.night.style.visibility = night > 0.001 ? 'visible' : 'hidden';
      if (night > 0.001) m.sky?.draw(still ? 1 : time, W, H);
      el.night.style.setProperty('--r', `${R}px`);
      el.night.style.setProperty('--x', `${px}px`);
      el.night.style.setProperty('--y', `${floor - cam.unit * 0.8}px`);
    }
    el.root.classList.toggle('is-night', night > 0.72);
    el.root.classList.toggle('is-coming', !still && t < 0 && age < end - 0.15);
    el.front.style.opacity = 1 - 0.6 * night;
    el.shadow.style.transform = `translate(${px}px, ${floor}px) scale(${(cam.unit * k) / 100})`;
    el.shadow.style.opacity = clamp(1 - pos[1] / 1.6) * 0.5 * (1 - night) * g.form * (re.hidden ? 0 : 1);

    drawScene(dt, { t, now, glow: easeOut(clamp(age / 1.6)) * (1 - night), speed: t >= 0 ? bump(t, 0.95, 1.2) * 0.8 : g.speed * 0.8, offer });
    return {
      pose: { t: time, phase, run, air, crouch, turn: (m.lookX * -16 - 6) * calm, energy: still ? 0 : 1 },
      nod: re.nod + offer * 9 + m.lookY * 6 * calm + (t < 0 ? m.hover * 5 * Math.sin(time * 9) : 0),
      still,
      pos,
      yaw,
      pitch: g.pitch,
      size: 1 + offer * 0.03,
      cam,
      time,
      night,
      form: Math.min(g.form, 1),
      flash: g.flash,
      trail,
      keep: 0.945 ** clamp(dt * 60, 0.4, 5),
      alpha: re.hidden ? 0 : m.back ? clamp((now - m.back) / 500) : 1,
    };
  };

  /** Lá thư treo ở miệng dê 3D */
  const onFrame3d = ({ dt, mouth, nod, unit }) => {
    if (!box?.cam) return;
    const scale = (unit / 560) * (MODELS[model].letter || 1);
    onFrame({ dt, mouth, nod: nod * 0.004, scale: scale || 0.01, flip: m.director.right });
    const age = still ? 99 : (performance.now() - m.start) / 1000;
    const ready = age > m.director.T * 0.8;
    el.letter.style.pointerEvents = ready ? 'auto' : 'none';
    m.ready = ready;
    if (ready && m.queued) {
      m.queued = false;
      onOpen();
    }
    el.letter.style.opacity = clamp((m.director.at(age).form - 0.75) * 4) * (m.back ? clamp((performance.now() - m.back) / 500) : 1);
  };

  const onFrame = ({ dt, mouth, nod, scale, flip }) => {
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
    let angle = (-0.07 + nod * 0.55) * (flip ? -1 : 1) + m.angle;
    const k = (LETTER_W * scale) / box.envW;
    if (withCord && !box.wide) {
      // Quai dài làm góc dưới thư văng xa hơn. Giữ điểm treo ở miệng,
      // chỉ giới hạn góc lắc theo khoảng trống tới hai mép màn hình.
      const reach = box.envH * k * (1 - GRIP.y);
      const half = box.envW * k * 0.5;
      const limit = (gap) => Math.asin(clamp((gap - half - 8) / reach, -0.62, 1));
      angle = clamp(angle, -limit(box.W - mouth.x), limit(mouth.x));
    }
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
  const letterButton = box && (
    <button
      ref={ref('letter')}
      type="button"
      className="letter-btn"
      style={{ ...envStyle, transformOrigin: `${GRIP.x * 100}% ${GRIP.y * 100}%` }}
      onPointerEnter={() => (m.hover = 1)}
      onPointerLeave={() => (m.hover = 0)}
      aria-label="Lá thư mời, chạm để mở thiệp"
    >
      {withCord && (
        <svg className="letter-cord" viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden="true">
          <path d="M26 42 Q42 23 50 1 Q58 23 74 42" stroke="#875b2c" strokeWidth="1.35" fill="none" />
          <path d="M26 42 Q42 23 50 1 Q58 23 74 42" stroke="#ffd889" strokeWidth=".75" fill="none" />
          <circle cx="50" cy="1" r="1.65" fill="#ffde94" stroke="#986223" strokeWidth=".45" />
        </svg>
      )}
      <Envelope />
      <i className="env-grip" style={{ left: `${GRIP.x * 100}%`, top: `${GRIP.y * 100}%` }} />
    </button>
  );

  return (
    <div ref={ref('root')} className={`experience ${isOpen ? 'is-open' : ''}`} onClick={openAnywhere}>
      <div ref={ref('halo')} className="halo" aria-hidden="true" />
      <canvas ref={ref('back')} className="silk" aria-hidden="true" />
      {is3d ? (
        <>
          <div ref={ref('night')} className="night" aria-hidden="true">
            <canvas ref={ref('sky')} />
          </div>
          <div ref={ref('shadow')} className="goat-shadow" aria-hidden="true" />
          {box?.cam && (
            <>
              <LivingGoat model={model} getActing={direct3d} onFrame={onFrame3d} onFail={() => setNo3d(true)} />
              {letterButton}
            </>
          )}
        </>
      ) : (
        <div ref={ref('stage')} className="ram-stage" style={{ width: w, height: (w * RAM_H) / STAGE_W }}>
          {box && !box.cam && (
            <LivingRam padX={PAD_X} holding getActing={getActing} onFrame={onFrame}>
              {letterButton}
            </LivingRam>
          )}
        </div>
      )}
      <canvas ref={ref('front')} className="silk" aria-hidden="true" />

      <div ref={ref('intro')} className="intro">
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
