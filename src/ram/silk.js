/** Dải lụa ánh sáng: nhiều nếp gấp trong suốt, mép trên sáng, đổ màu xuống dưới như thân linh dương */
const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FRAG = `precision highp float;
uniform vec2 res; uniform float time; uniform float base; uniform float front; uniform float unit; uniform float cx; uniform float surge; uniform vec3 hit;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec2 q = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  float x = (q.x - cx) / unit;           // 0 = tâm linh dương
  float y = (q.y - base) / unit;
  float px = 1.4 / unit;
  vec4 acc = vec4(0.);
  for (int n = 0; n < 5; n++) {
    float i = float(n);
    if (front > .5 && n > 3) break;
    float k = i + front * 7.;
    float slope = front > .5 ? mix(-.05, .1, i / 3.) : .30 - i * .05;
    float a = (front > .5 ? .040 : .058) * (1. + surge * .7);
    float top = (front > .5 ? .06 + i * .062 : -.19 + i * .085)
      - slope * tanh(x * 1.15)
      + a * sin(x * (1.7 + k * .13) + time * (.55 + i * .06) + k * 1.9)
      + a * .5 * sin(x * (3.1 - k * .1) - time * .42 + k * 2.7);
    float far_ = abs(x - hit.x) - hit.y * 1.05;   // gợn sóng lan ra từ chỗ chạm
    top += hit.z * .085 * sin(far_ * 17.) * exp(-abs(far_) * 6.) * exp(-hit.y * 1.7);
    float d = y - top;
    float body = smoothstep(0., px, d);
    float depth = smoothstep(0., front > .5 ? .34 : .42, d);
    float hue = clamp(.5 + x * .42 + .22 * sin(k * 2.1), 0., 1.);
    vec3 deep = mix(vec3(.12,.42,.80), vec3(.20,.70,.74), hue);
    vec3 mid = mix(vec3(.38,.72,.93), vec3(.50,.85,.84), hue);
    vec3 ice = vec3(.93,.98,1.);
    float sheen = .5 + .5 * sin(x * 2.3 + d * 9. + k * 1.3 - time * .3);
    vec3 col = mix(ice, mid, smoothstep(0., .45, depth));
    col = mix(col, deep, smoothstep(.35, 1., depth) * (.5 + .4 * (1. - sheen)));
    col = mix(col, ice, sheen * .30 * (1. - depth));
    col = mix(col, vec3(.88, .965, .995), smoothstep(.14, .62, d) * .92);   // càng xa mép lụa càng sáng, giữ tông xanh trắng
    float alpha = body * mix(.50, .90, depth) * (front > .5 ? 1. : .72);
    float rim = exp(-pow(d / (px * 1.6), 2.));
    float glow = exp(-max(d, 0.) * 26.) * body;
    col = mix(col, vec3(1.), clamp(rim * .95 + glow * .5, 0., 1.));
    alpha = max(alpha, rim * .85);
    // Bụi sáng bám dọc mép lụa
    vec2 cell = vec2(q.x + time * unit * .05, q.y) / (unit * .0085);
    float h = hash(floor(cell) + k * 17.);
    float dot_ = smoothstep(.42, .0, length(fract(cell) - .5));
    float spark = step(.955, h) * dot_ * exp(-abs(d - .035) * 22.) * (.45 + .55 * sin(time * 3. + h * 900.));
    col = mix(col, vec3(1.), clamp(spark * 1.4, 0., 1.)); alpha = max(alpha, spark);
    acc = vec4(col * alpha, alpha) + acc * (1. - alpha);
  }
  gl_FragColor = acc;
}`;

export function createSilk(canvas, front) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  const prog = gl.createProgram();
  [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG.replaceAll('tanh(x * 1.15)', '(x * 1.15 / sqrt(1. + x * x * 1.32))')]].forEach(([type, src]) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
    gl.attachShader(prog, sh);
  });
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['res', 'time', 'base', 'front', 'unit', 'cx', 'surge', 'hit'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  return {
    /** Toạ độ tính bằng CSS px */
    draw({ w, h, time, base, unit, cx, surge, hit }) {
      const r = Math.min(1.5, window.devicePixelRatio || 1);
      const W = Math.round(w * r);
      const H = Math.round(h * r);
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      gl.viewport(0, 0, W, H);
      gl.uniform2f(u.res, W, H);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.base, base * r);
      gl.uniform1f(u.front, front ? 1 : 0);
      gl.uniform1f(u.unit, unit * r);
      gl.uniform1f(u.cx, cx * r);
      gl.uniform1f(u.surge, surge);
      gl.uniform3f(u.hit, hit.x, hit.age, hit.amp);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      setTimeout(() => {
        if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext();
      }, 0);
    },
  };
}
