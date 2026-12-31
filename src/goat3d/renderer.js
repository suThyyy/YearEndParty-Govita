import ibex from './ibex';
import jade from './jade';
import chibis from './chibiModels';
import { BONES } from './skeleton';

const STRIDE = 20;
const POS_SCALE = (2.2 / 32767) * 32767;

/** Da bọc xương + phối cảnh tính thẳng ra pixel màn hình: mặt đất, chân trời và cỡ dê đặt theo bố cục trang */
const VERT = `
attribute vec3 p; attribute vec2 ta; attribute vec3 n; attribute vec4 b; attribute vec4 w;
uniform vec4 bone[${BONES.length * 3}];
uniform mat3 rot; uniform vec3 at; uniform float size;
uniform vec2 res; uniform vec4 cam; // cx, y chân trời, U px mỗi đơn vị, D khoảng cách mắt
uniform float eye;
varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec2 vT; varying vec3 vR;
vec3 pt(float i, vec4 q){ int k = int(i + .5) * 3; return vec3(dot(bone[k], q), dot(bone[k + 1], q), dot(bone[k + 2], q)); }
void main(){
  vec3 q = p * ${POS_SCALE.toFixed(1)};
  vec4 h = vec4(q, 1.); vec4 g = vec4(n, 0.);
  vec3 s = pt(b.x, h) * w.x + pt(b.y, h) * w.y + pt(b.z, h) * w.z + pt(b.w, h) * w.w;
  vec3 m = pt(b.x, g) * w.x + pt(b.y, g) * w.y + pt(b.z, g) * w.z + pt(b.w, g) * w.w;
  vec3 W = rot * s * size + at;
  vN = rot * m; vP = q; vT = ta; vR = n;
  vV = vec3(0., eye, cam.w) - W;
  float k = max(.02, (cam.w - W.z) / cam.w);
  float sx = cam.x * k + W.x * cam.z;
  float sy = cam.y * k + (eye - W.y) * cam.z;
  gl_Position = vec4(sx / res.x * 2. - k, k - sy / res.y * 2., (-W.z / 40.) * k, k);
}`;

const FRAG = `precision highp float;
varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec2 vT;
uniform float night; uniform float time; uniform float alpha; uniform float form; uniform float flash;
float hash(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){
  vec3 N = normalize(vN), V = normalize(vV);
  float nv = clamp(dot(N, V), 0., 1.);
  float rim = pow(1. - nv, 2.4);
  float edge = pow(1. - nv, 5.);
  float n1 = noise(vP * 3.2 + vec3(0., -time * .35, time * .2));
  float n2 = noise(vP * 9. + vec3(time * .5, 0., 0.));
  float horn = smoothstep(.75, 1., vT.x), ao = mix(.45, 1., vT.y);
  // Lông tơ: sợi nhiễu kéo dài xuôi theo thân, cổ, chân
  float leg = smoothstep(.72, .55, vP.y);
  vec3 h = mix(vec3(vP.x * 7. + vP.y * 5., vP.y * 34. + vP.x * 13., vP.z * 30.), vec3(vP.x * 40., vP.y * 6., vP.z * 40.), leg);
  float fur = noise(h) * .62 + noise(h * 2.1 + 7.) * .38;
  // Thớ lụa sáng mảnh uốn trong thân
  float band = sin(vP.x * 7. + vP.y * 13. + n1 * 5.5) * .5 + .5;
  float flow = pow(band, 9.) * (1. - rim) * (1. - horn) * (.35 + fur) * mix(1., .0, leg);
  float ridge = horn * (.5 + .5 * sin(length(vP.xy - vec2(.545, 1.525)) * 30. + atan(vP.y - 1.525, vP.x - .545) * 14.));
  // Mắt, mũi, miệng vẽ theo toạ độ gốc
  vec2 e = vP.xy - vec2(.905, 1.528); e = vec2(e.x * .80 - e.y * .60, e.x * .60 + e.y * .80);
  float side = smoothstep(.055, .07, abs(vP.z));
  float eye = smoothstep(.0045, -.0025, abs(e.y) - .0165 * (1. - e.x * e.x / .00085)) * step(abs(e.x), .0292) * side;
  float glint = smoothstep(.0075, .0045, length(e - vec2(.007, .005))) * side;
  float lid = smoothstep(.005, .001, abs(e.y - .0215 * (1. - e.x * e.x / .0017))) * step(abs(e.x), .036) * side;
  vec2 q = vP.xy - vec2(1.142, 1.332);
  float nose = smoothstep(.013, .007, length(q * vec2(.8, 1.3))) * smoothstep(.010, .02, abs(vP.z));
  float ml = 1.283 + (1.12 - vP.x) * .50 + .022 * smoothstep(1.03, .97, vP.x);
  float mouth = smoothstep(.0065, .002, abs(vP.y - ml)) * smoothstep(.97, 1., vP.x) * smoothstep(1.45, 1.4, vP.y);

  // Ban ngày: kính xanh, lõi đậm, viền băng, ánh ngọc phía dưới
  vec3 L = normalize(vec3(-.45, .85, .55));
  float lit = .5 + .5 * dot(N, L);
  float tone = clamp(pow(lit, 1.6) * .95 + (fur - .5) * .30 + (n1 - .5) * .22, 0., 1.);
  vec3 day = mix(vec3(.045, .23, .58), vec3(.10, .43, .82), smoothstep(0., .5, tone));
  day = mix(day, vec3(.34, .70, .94), smoothstep(.45, 1., tone));
  day = mix(day, mix(vec3(.10, .52, .66), vec3(.38, .80, .82), tone), smoothstep(.85, .2, vP.y) * .5);
  day = mix(day, mix(vec3(.10, .40, .80), vec3(.74, .91, .99), clamp(tone * .75 + ridge * .5, 0., 1.)), horn);
  day *= mix(.62, 1.05, ao);
  day = mix(day, vec3(.72, .91, 1.), flow * .6);
  day = mix(day, vec3(.92, .98, 1.), clamp(rim * (.95 + fur * .5), 0., 1.));
  day = mix(day, vec3(.03, .13, .36), max(eye, max(nose, mouth * .7)));
  day = mix(day, vec3(.82, .95, 1.), max(glint, lid * .8));
  vec3 Hh = normalize(L + V);
  day += vec3(1.) * pow(max(dot(N, Hh), 0.), 40.) * (.18 + fur * .35);

  // Ban đêm: sinh vật bằng ánh sáng, gần như trong suốt ở giữa, rực ở viền
  float mist = n1 * .6 + n2 * .4;
  float body = .16 + .26 * mist + .30 * (fur - .3) + .20 * lit * ao;
  float light = body + rim * 1.25 + edge * .6 + flow * .42 + horn * (.12 + ridge * .22) + max(eye * .9, lid * .5) - max(nose, mouth) * .15;
  vec3 glow = mix(vec3(.10, .42, 1.), vec3(.86, .97, 1.), clamp(light * 1.05 - .08, 0., 1.));

  vec3 col = mix(day, glow * (.55 + light * .75), night) + flash;
  float a = mix(mix(.95, 1., rim), clamp(light, .0, 1.), night) * alpha;
  // Kết hình từ sương: chỗ nào nhiễu thấp hiện trước
  if (form < 1.) {
    float d = form * 1.25 - (n2 * .55 + n1 * .45);
    a *= smoothstep(0., .1, d);
    col = mix(vec3(.95, .99, 1.), col, smoothstep(.05, .3, d));
  }
  gl_FragColor = vec4(col * a, a);
}`;

/* Lớp khói: khung hình trước bị cuộn nhẹ và mờ dần, tạo vệt sáng kéo sau thân */
const QUAD = 'attribute vec2 p; varying vec2 u; void main(){ u = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
const SMOKE = `precision highp float; varying vec2 u; uniform sampler2D s; uniform vec2 px; uniform float time; uniform float keep; uniform vec2 wind;
void main(){
  vec2 q = u * vec2(px.y / px.x, 1.) * 5.;
  vec2 f = vec2(sin(q.y * 3.1 + time * 1.3) + sin(q.y * 7.3 - q.x * 2. + time * .9), cos(q.x * 2.7 - time * 1.1) + sin(q.x * 6.1 + q.y * 3. + time)) * .0011;
  vec2 c = u - f - wind;
  vec4 a = texture2D(s, c) * .4 + (texture2D(s, c + vec2(px.x, 0.) * 1.6) + texture2D(s, c - vec2(px.x, 0.) * 1.6) + texture2D(s, c + vec2(0., px.y) * 1.6) + texture2D(s, c - vec2(0., px.y) * 1.6)) * .15;
  gl_FragColor = max(a * keep - .0022, 0.);
}`;
const SHOW = `precision highp float; varying vec2 u; uniform sampler2D s; uniform float night; uniform float power;
void main(){
  vec4 c = texture2D(s, u); float a = clamp(c.a, 0., 1.);
  vec3 day = mix(vec3(.36, .70, .95), vec3(.86, .96, 1.), a) * a * .75;
  vec3 dark = mix(vec3(.22, .50, 1.), vec3(.78, .94, 1.), a) * a * 1.05;
  gl_FragColor = vec4(mix(day, dark, night), mix(a * .75, a * .55, night)) * power;
}`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  });
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const loc = {};
  const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i += 1) {
    const name = gl.getActiveUniform(p, i).name.replace('[0]', '');
    loc[name] = gl.getUniformLocation(p, name);
  }
  return { p, u: loc, a: (n) => gl.getAttribLocation(p, n) };
}

export function rotation(yaw, pitch = 0, roll = 0) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cz = Math.cos(pitch), sz = Math.sin(pitch), cx = Math.cos(roll), sx = Math.sin(roll);
  // Ry(yaw) * Rz(pitch) * Rx(roll), theo hàng
  return [
    cy * cz, -cy * sz * cx + sy * sx, cy * sz * sx + sy * cx,
    sz, cz * cx, -cz * sx,
    -sy * cz, sy * sz * cx + cy * sx, -sy * sz * sx + cy * cx,
  ];
}

/** Trả về null nếu máy không vẽ được WebGL */
export function createGoatRenderer(canvas, data, model, art) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true });
  if (!gl) return null;
  const [, vCount, iCount] = new Uint32Array(data, 0, 3);
  let goat, smoke, show;
  try {
    goat = program(gl, VERT, { jade, ibex, ...chibis }[model] || FRAG);
    smoke = program(gl, QUAD, SMOKE);
    show = program(gl, QUAD, SHOW);
  } catch (e) {
    console.warn(e);
    return null;
  }
  const buffer = (target, bytes) => {
    const b = gl.createBuffer();
    gl.bindBuffer(target, b);
    gl.bufferData(target, bytes, gl.STATIC_DRAW);
    return b;
  };
  const vb = buffer(gl.ARRAY_BUFFER, new Uint8Array(data, 12, vCount * STRIDE));
  const ib = buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(data, 12 + vCount * STRIDE, iCount * 2));
  const qb = buffer(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]));

  let artTex;
  if (art) {
    artTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, artTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
  }

  let W = 0, H = 0, fw = 0, fh = 0, flip = 0;
  const makeTarget = (depth) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fb };
  };
  let targets = [];
  const resize = (w, h) => {
    W = w;
    H = h;
    canvas.width = w;
    canvas.height = h;
    const k = Math.min(1, 620 / Math.max(w, h));
    fw = Math.max(2, Math.round(w * k));
    fh = Math.max(2, Math.round(h * k));
    targets.forEach((t) => (gl.deleteTexture(t.tex), gl.deleteFramebuffer(t.fb)));
    const depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, fw, fh);
    targets = [makeTarget(depth), makeTarget(depth)];
  };
  const quad = (prog) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, qb);
    for (let i = 0; i < 8; i += 1) gl.disableVertexAttribArray(i);
    const l = prog.a('p');
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.DEPTH_TEST);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const drawGoat = (g, w, h, r, extra = {}) => {
    gl.useProgram(goat.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    for (let i = 0; i < 8; i += 1) gl.disableVertexAttribArray(i);
    [['p', 3, gl.SHORT, true, 0], ['ta', 2, gl.UNSIGNED_BYTE, true, 6], ['n', 3, gl.BYTE, true, 8], ['b', 4, gl.UNSIGNED_BYTE, false, 12], ['w', 4, gl.UNSIGNED_BYTE, true, 16]].forEach(([n, size, type, norm, off]) => {
      const l = goat.a(n);
      if (l < 0) return;
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, size, type, norm, STRIDE, off);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    const { u } = goat;
    gl.uniform4fv(u.bone, g.bones);
    const m = g.rot;
    gl.uniformMatrix3fv(u.rot, false, [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
    gl.uniform3f(u.at, ...g.at);
    gl.uniform1f(u.size, g.size ?? 1);
    gl.uniform2f(u.res, w, h);
    gl.uniform4f(u.cam, g.cam.cx * r, g.cam.horizon * r, g.cam.unit * r, g.cam.dist);
    gl.uniform1f(u.eye, (g.cam.ground - g.cam.horizon) / g.cam.unit);
    gl.uniform1f(u.night, extra.night ?? g.night ?? 0);
    gl.uniform1f(u.time, g.time);
    gl.uniform1f(u.alpha, extra.alpha ?? g.alpha ?? 1);
    gl.uniform1f(u.form, g.form ?? 1);
    gl.uniform1f(u.flash, g.flash ?? 0);
    gl.uniform1f(u.blink, g.blink ?? 0);
    if (artTex) gl.bindTexture(gl.TEXTURE_2D, artTex);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearDepth(1);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.colorMask(false, false, false, false);
    gl.drawElements(gl.TRIANGLES, iCount, gl.UNSIGNED_SHORT, 0);
    gl.colorMask(true, true, true, true);
    gl.drawElements(gl.TRIANGLES, iCount, gl.UNSIGNED_SHORT, 0);
  };

  return {
    /** g: { w, h, bones, rot, at, size, cam:{cx,horizon,ground,unit,dist}, night, alpha, form, flash, time, trail 0..1, keep, wind } */
    draw(g) {
      const r = g.w / (g.cssW || g.w);
      if (g.w !== W || g.h !== H) resize(g.w, g.h);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const trail = g.trail ?? 0;
      const src = targets[flip];
      const dst = targets[1 - flip];
      flip = 1 - flip;
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
      gl.viewport(0, 0, fw, fh);
      gl.disable(gl.BLEND);
      gl.useProgram(smoke.p);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform2f(smoke.u.px, 1 / fw, 1 / fh);
      gl.uniform1f(smoke.u.time, g.time);
      gl.uniform1f(smoke.u.keep, g.keep ?? 0.93);
      gl.uniform2f(smoke.u.wind, ...(g.wind || [0, 0]));
      quad(smoke);
      gl.enable(gl.BLEND);
      if (trail > 0.01 && (g.alpha ?? 1) > 0.01) drawGoat(g, fw, fh, r * (fw / W), { night: 1, alpha: trail * 0.55 * (g.alpha ?? 1) });

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(show.p);
      gl.bindTexture(gl.TEXTURE_2D, dst.tex);
      gl.uniform1f(show.u.night, g.night ?? 0);
      gl.uniform1f(show.u.power, 1);
      quad(show);
      if ((g.alpha ?? 1) > 0.01) drawGoat(g, W, H, r);
    },
    dispose() {
      setTimeout(() => {
        if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext();
      }, 0);
    },
  };
}

/** Điểm trên dê -> pixel màn hình (CSS), kèm hệ số xa gần */
export function project(point, g) {
  const [x, y, z] = point.map((v) => v * (g.size ?? 1));
  const m = g.rot;
  const X = m[0] * x + m[1] * y + m[2] * z + g.at[0];
  const Y = m[3] * x + m[4] * y + m[5] * z + g.at[1];
  const Z = m[6] * x + m[7] * y + m[8] * z + g.at[2];
  const { cx, horizon, ground, unit, dist } = g.cam;
  const k = dist / Math.max(0.05, dist - Z);
  return { x: cx + X * unit * k, y: horizon + ((ground - horizon) / unit - Y) * unit * k, k };
}
