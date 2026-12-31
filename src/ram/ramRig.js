/**
 * "Khung xương" cho ảnh linh dương: ảnh được phủ một lưới điểm, mỗi khung hình
 * tính lại vị trí các điểm (gật đầu, vẫy tai, gặm, thở) rồi vẽ bằng WebGL.
 * Mọi toạ độ dưới đây là pixel trên ảnh gốc 900 x 1010.
 */
export const RAM_W = 900;
export const RAM_H = 1010;
/** Kẽ môi, nơi ngậm lá thư */
export const MOUTH = { x: 152, y: 727 };

const NECK = { x: 430, y: 590 };
const EAR = { x: 388, y: 452, dx: 0.806, dy: -0.592, len: 188 };
const FAR_EAR = { x: 152, y: 462, dx: -0.79, dy: -0.613, len: 76 };

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 1 = thuộc đầu và sừng, 0 = thuộc thân; chuyển mềm dọc theo cổ */
function headWeight(x, y) {
  const d = (x - 285) * 0.758 + (y - 665) * 0.653;
  const head = (1 - smooth(0, 270, d)) * (1 - smooth(752, 930, y));
  const horn = 1 - smooth(1, 1.36, Math.hypot((x - 640) / 215, (y - 335) / 245));
  return Math.max(head, horn);
}

function earWeight(ear, x, y) {
  const rx = x - ear.x;
  const ry = y - ear.y;
  const along = (rx * ear.dx + ry * ear.dy) / ear.len;
  // Dương = phía cổ, âm = phía sừng. Phía sừng bó sát hơn để vẫy tai không kéo méo sừng
  const across = (rx * -ear.dy + ry * ear.dx) / (ear.len * 0.42);
  const side = across > 0 ? 1 - smooth(0.62, 0.86, across) : 1 - smooth(0.48, 0.78, -across);
  return smooth(0, 0.75, along) * (1 - smooth(1.0, 1.08, along)) * side;
}

const weightsAt = (x, y) => ({
  head: headWeight(x, y),
  ear: earWeight(EAR, x, y),
  farEar: earWeight(FAR_EAR, x, y),
  muzzle: Math.exp(-(((x - 155) / 78) ** 2) - ((y - 712) / 62) ** 2),
  // Độ gần/xa so với mắt nhìn: sừng và tai gần dịch nhiều, sừng và tai xa dịch ngược -> cảm giác quay đầu 3D
  depth:
    Math.exp(-(((x - 660) / 210) ** 2) - ((y - 330) / 240) ** 2) * 1.1 +
    Math.exp(-(((x - 170) / 110) ** 2) - ((y - 690) / 120) ** 2) * 0.7 -
    Math.exp(-(((x - 215) / 105) ** 2) - ((y - 270) / 130) ** 2) * 1.2 -
    Math.exp(-(((x - 118) / 50) ** 2) - ((y - 450) / 60) ** 2) * 0.8,
  chest: Math.exp(-(((x - 420) / 260) ** 2) - ((y - 800) / 150) ** 2) * (1 - smooth(880, 1000, y)),
});

function rotate(px, py, cx, cy, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [cx + (px - cx) * c - (py - cy) * s, cy + (px - cx) * s + (py - cy) * c];
}

/** pose: { nod, ear, farEar, nibble, breath } — góc tính bằng radian, còn lại bằng pixel */
function deform(x, y, w, pose) {
  let px = x;
  let py = y;
  if (w.ear) [px, py] = rotate(px, py, EAR.x, EAR.y, pose.ear * w.ear);
  if (w.farEar) [px, py] = rotate(px, py, FAR_EAR.x, FAR_EAR.y, pose.farEar * w.farEar);
  px += pose.yaw * w.depth * 24 + pose.nibble * 0.35 * w.muzzle;
  py += pose.nibble * w.muzzle;
  if (w.head) [px, py] = rotate(px, py, NECK.x, NECK.y, pose.nod * w.head);
  px -= pose.breath * 0.5 * w.chest;
  py -= pose.breath * (0.7 * w.head + 0.8 * w.chest);
  return [px, py];
}

const mouthWeights = weightsAt(MOUTH.x, MOUTH.y);
export const mouthAt = (pose) => deform(MOUTH.x, MOUTH.y, mouthWeights, pose);

/* ---------- Lưới ---------- */
const COLS = 60;
const ROWS = 66;
const grid = [];
for (let r = 0; r <= ROWS; r += 1) {
  for (let c = 0; c <= COLS; c += 1) {
    const x = (c / COLS) * RAM_W;
    const y = (r / ROWS) * RAM_H;
    grid.push({ x, y, w: weightsAt(x, y) });
  }
}
const indices = [];
for (let r = 0; r < ROWS; r += 1) {
  for (let c = 0; c < COLS; c += 1) {
    const i = r * (COLS + 1) + c;
    indices.push(i, i + 1, i + COLS + 1, i + 1, i + COLS + 2, i + COLS + 1);
  }
}
const INDEX_DATA = new Uint16Array(indices);
const UV_DATA = new Float32Array(grid.flatMap(({ x, y }) => [x / RAM_W, y / RAM_H]));

const positions = new Float32Array(grid.length * 2);
export function buildPositions(pose, padX, stageW, stageH) {
  for (let i = 0; i < grid.length; i += 1) {
    const g = grid[i];
    const [x, y] = deform(g.x, g.y, g.w, pose);
    positions[i * 2] = ((x + padX) / stageW) * 2 - 1;
    positions[i * 2 + 1] = 1 - (y / stageH) * 2;
  }
  return positions;
}

const VERT = `attribute vec2 p; attribute vec2 t; varying vec2 v; void main(){ v = t; gl_Position = vec4(p, 0., 1.); }`;
// Lớp "môi trên" chỉ giữ phần phía trên kẽ miệng, để vẽ đè lên mép lá thư
const FRAG = `precision mediump float; varying vec2 v; uniform sampler2D s; uniform float lip;
void main(){
  vec4 c = texture2D(s, v);
  if (lip > .5) {
    float x = v.x * ${RAM_W}.; float y = v.y * ${RAM_H}.;
    float m = x < 130. ? mix(717., 732., clamp((x-122.)/8., 0., 1.))
      : x < 142. ? mix(732., 739., (x-130.)/12.)
      : x < 158. ? mix(739., 737., (x-142.)/16.)
      : x < 172. ? mix(737., 731., (x-158.)/14.)
      : mix(731., 717., (x-172.)/14.);
    c *= (1. - smoothstep(m - 1., m + 1., y)) * (1. - smoothstep(180., 188., x)) * smoothstep(640., 670., y);
  }
  gl_FragColor = c;
}`;

/** Trả về null nếu trình duyệt không có WebGL */
export function createRamRenderer(canvas, image, isLip = false) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return null;
  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const attribute = (name, data, usage) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    return buffer;
  };
  attribute('t', UV_DATA, gl.STATIC_DRAW);
  const posBuffer = attribute('p', positions, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, INDEX_DATA, gl.STATIC_DRAW);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
  [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
  gl.uniform1f(gl.getUniformLocation(program, 'lip'), isLip ? 1 : 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    draw(pos, width, height) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
      gl.drawElements(gl.TRIANGLES, INDEX_DATA.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      // Chỉ trả ngữ cảnh khi canvas đã rời trang (React StrictMode chạy effect hai lần trên cùng canvas)
      setTimeout(() => {
        if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext();
      }, 0);
    },
  };
}

/* ---------- Diễn xuất ---------- */
const bump = (t, start, dur) => {
  const k = (t - start) / dur;
  return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0;
};
const flutter = (t, start, dur, beats) => {
  const k = (t - start) / dur;
  return k > 0 && k < 1 ? Math.sin(k * Math.PI * 2 * beats) * Math.sin(k * Math.PI) : 0;
};

/**
 * Tư thế tại giây t: thở và đưa đầu liên tục, xen kẽ vẫy tai và gặm nhẹ theo chu kỳ.
 * look: -1..1 (đầu hướng theo con trỏ), toss: 0..1 (hất đầu khi thả thư),
 * lift: góc ngẩng đầu cố định
 */
export function poseAt(t, { energy = 1, lift = 0, look = 0, toss = 0, nibbleBoost = 0, earBack = 0, yaw = 0 } = {}) {
  const c = t % 7.2;
  return {
    nod:
      energy * (Math.sin(t * 1.5) * 0.045 + Math.sin(t * 0.6 + 1) * 0.022 + bump(c, 2.9, 0.8) * -0.075 + bump(c, 5.9, 0.7) * 0.05) +
      lift +
      look * 0.035 +
      toss * 0.17,
    ear: earBack * -0.2 + energy * (Math.sin(t * 1.6) * 0.025 - Math.abs(flutter(c, 1.0, 0.9, 1.5)) * 0.23 - Math.abs(flutter(c, 5.2, 0.7, 1)) * 0.2),
    farEar: energy * (flutter(c, 1.15, 0.7, 1.5) * -0.13 + Math.sin(t * 1.4 + 2) * 0.05),
    nibble: energy * flutter(c, 4.0, 1.4, 4) * 12 + nibbleBoost * Math.sin(t * 22) * 8,
    yaw: yaw + energy * Math.sin(t * 0.8) * 0.45,
    breath: energy * (Math.sin(t * 1.9) + 1) * 6,
  };
}
