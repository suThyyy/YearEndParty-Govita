/** Bộ vẽ chung cho dê chibi. Mỗi con một bảng màu + vị trí mắt, má, mũi lấy từ lúc nặn. */
const f = (a) => `vec3(${a.map((v) => Number(v).toFixed(4)).join(',')})`;
const hex = (h) => f([1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255)));

export default function chibi({ eye, n, cheek, nose, eyeSize = [0.074, 0.104], colors: c }) {
  return `precision highp float;
varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec2 vT;
uniform float night; uniform float time; uniform float alpha; uniform float form; uniform float flash; uniform float blink;
float hash(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float is(float id, float k){ return 1. - step(.5, abs(id - k)); }
void main(){
  vec3 N = normalize(vN), V = normalize(vV);
  float nv = clamp(dot(N, V), 0., 1.);
  float rim = pow(1. - nv, 2.4), edge = pow(1. - nv, 5.);
  float n1 = noise(vP * 3.2 + vec3(0., -time * .35, time * .2));
  float n2 = noise(vP * 9. + vec3(time * .5, 0., 0.));
  float id = floor(vT.x * 255. / 20. + .5), q = vT.y;
  float wool = is(id, 1.), horn = is(id, 2.), ear = is(id, 3.), hoof = is(id, 4.), leaf = is(id, 5.), skin = is(id, 0.);
  float ao = (skin + wool + hoof) > .5 ? smoothstep(.05, 1., q) : 1.;
  vec3 L = normalize(vec3(-.42, .80, .58));
  float lit = .5 + .5 * dot(N, L);
  float soft = clamp(pow(lit, 1.35) * mix(.55, 1., ao) + .10 * (n1 - .5), 0., 1.);

  // Da: chuyển màu dọc thân, bóng mềm xanh, không có mảng tối
  float h = smoothstep(.05, 1.35, vP.y);
  vec3 lightC = mix(${hex(c.low)}, ${hex(c.high)}, h);
  vec3 shadeC = mix(${hex(c.lowShade)}, ${hex(c.highShade)}, h);
  vec3 day = mix(shadeC, lightC, smoothstep(.08, .78, soft));
  day = mix(day, ${hex(c.glow)}, smoothstep(.72, 1., soft) * .55);
  // Mõm và bụng sáng hơn
  vec3 mz = (vP - ${f([nose[0] - 0.09, nose[1] - 0.02, 0])}) / vec3(.26, .17, .19);
  float muzzle = smoothstep(1.15, .55, length(mz)) * skin;
  day = mix(day, mix(${hex(c.shadeWool)}, ${hex(c.wool)}, smoothstep(.0, .6, soft)), muzzle * .8);

${c.silk ? `  // Dải lụa vắt ngang thân như tranh gốc
  float k1 = vP.y - (.50 + .16 * smoothstep(-.42, .25, vP.x) + .03 * sin(7. * vP.x + .6));
  float k2 = vP.y - (.60 + .12 * smoothstep(-.42, .20, vP.x) + .025 * sin(6. * vP.x + 1.4));
  float sheet = smoothstep(.05, .11, abs(vP.z)) * smoothstep(-.48, -.36, vP.x) * smoothstep(.34, .12, vP.x) * skin;
  day = mix(day, vec3(.95, .99, 1.), .75 * sheet * clamp(smoothstep(-.008, .003, k1) * smoothstep(.12, 0., k1) + .7 * smoothstep(-.008, .003, k2) * smoothstep(.09, 0., k2), 0., 1.));
` : ''}
  vec3 woolC = mix(${hex(c.shadeWool)}, ${hex(c.wool)}, smoothstep(.10, .66, soft * mix(.6, 1.05, ao)));
  day = mix(day, woolC, wool);
  float ring = smoothstep(.35, .9, cos(6.2832 * 7. * pow(max(q, .0001), .9)) * -.5 + .5) * smoothstep(1., .62, q);
  vec3 hornC = mix(${hex(c.hornShade)}, ${hex(c.horn)}, smoothstep(.10, .72, soft + q * .22));
  hornC = mix(hornC, ${hex(c.hornShade)}, ring * .55);
  hornC = mix(hornC, ${hex(c.wool)}, smoothstep(.72, 1., soft) * .4);
  day = mix(day, hornC, horn);
  day = mix(day, mix(mix(shadeC, lightC, smoothstep(.05, .6, soft)), ${hex(c.ear)}, smoothstep(.18, .62, q) * .85), ear);
  day = mix(day, mix(${hex(c.hoof)} * .86, ${hex(c.hoof)} * 1.12, soft), hoof);
  float scarf = is(id, 6.);
  day = mix(day, mix(${hex(c.scarfShade)}, ${hex(c.scarf)}, smoothstep(.05, .75, soft)), scarf);
  float vein = smoothstep(.93, .99, q) * .55;
  day = mix(day, mix(mix(vec3(.16, .60, .62), vec3(.36, .80, .74), smoothstep(.05, .7, soft)), vec3(.80, .97, .92), vein + smoothstep(.75, 1., soft) * .5), leaf);

  // Viền: một lớp sương sáng rồi một nét xanh rất mảnh để tách khỏi nền trắng
  day = mix(day, vec3(.95, .99, 1.), rim * .55);
  day = mix(day, ${hex(c.line)}, smoothstep(.42, .95, edge) * .55);
  day += vec3(1.) * pow(max(dot(N, normalize(L + V)), 0.), 36.) * (.16 * skin + .34 * horn + .28 * hoof + .12 * leaf + .16 * scarf);

  // Mặt
  float s = vP.z < 0. ? -1. : 1.;
  vec3 P = vec3(vP.xy, abs(vP.z));
  vec3 en = ${f(n)};
  vec3 et = normalize(cross(vec3(0., 1., 0.), en)), eb = cross(en, et);
  vec3 d = P - ${f(eye)};
  vec2 e = vec2(dot(d, et), dot(d, eb));
  float on = smoothstep(-.10, -.07, dot(d, en)) * skin;
  vec2 R = vec2(${eyeSize.map((v) => v.toFixed(4)).join(',')});
  float u = e.x / R.x, arc = sqrt(max(0., 1. - u * u));
  float top = mix(R.y * arc, -R.y * .52 * arc + R.y * .10, blink);
  float bot = mix(-R.y * arc, -R.y * .52 * arc + R.y * .10, blink);
  float aa = .0022;
  float open = smoothstep(-aa, aa, top - e.y) * smoothstep(-aa, aa, e.y - bot) * step(abs(u), 1.) * (1. - smoothstep(.93, 1., blink)) * on;
  float ey = e.y / R.y;
  vec3 iris = mix(${hex(c.irisLow)}, ${hex(c.iris)}, smoothstep(-.95, .15, ey));
  iris = mix(iris, ${hex(c.pupil)}, smoothstep(1.05, .55, length(vec2(u, ey - .12) * vec2(1.35, 1.25))) * .85);
  iris = mix(iris, ${hex(c.pupil)}, smoothstep(.35, 1., ey) * .6);
  iris = mix(iris, ${hex(c.pupil)}, smoothstep(.80, 1., length(vec2(u, ey))) * .75);
  vec2 g = vec2(e.x * s, e.y) / R.y;
  float spark = smoothstep(.27, .22, length((g - vec2(-.20, .40)) * vec2(1.12, 1.)));
  spark = max(spark, smoothstep(.13, .09, length(g - vec2(.26, -.30))));
  spark = max(spark, .75 * smoothstep(.075, .045, length(g - vec2(.10, -.55))));
  iris = mix(iris, vec3(1.), spark);
  day = mix(day, iris, open);
  float lash = smoothstep(aa, -aa, abs(e.y - top + .001) - mix(.0052, .0062, blink) * smoothstep(1.12, .55, abs(u))) * step(abs(u), 1.) * on;
  // Một sợi mi nhỏ ở đuôi mắt
  vec2 t = e - vec2(-R.x * .90, R.y * mix(.44, .02, blink)); t = vec2(t.x * .86 + t.y * -.5, t.x * .5 + t.y * .86);
  float flick = smoothstep(aa, -aa, abs(t.y + t.x * t.x * 6.) - .0058 * smoothstep(-.036, .004, t.x)) * step(t.x, .006) * step(-.036, t.x) * on;
  flick *= 0.;
  day = mix(day, ${hex(c.pupil)}, lash);
  float blush = smoothstep(1., .1, length((P - ${f(cheek)}) / vec3(.085, .050, .085))) * skin;
  day = mix(day, ${hex(c.blush)}, blush * .62);
  // Lông mày
  vec2 bw = e - vec2(-R.x * .12, R.y * (1.62 - .16 * blink));
  float brow = smoothstep(.0035, -.0015, abs(bw.y + bw.x * bw.x * 5.5 - bw.x * .10) - .0105 * smoothstep(1.05, .35, abs(bw.x) / .050)) * step(abs(bw.x), .054) * on;
  day = mix(day, ${hex(c.brow)}, brow * .85);
  // Mũi dê: tam giác bè, bo tròn, có rãnh xuống miệng cười dài hai bên mõm
  float zz = abs(vP.z), my = vP.y - ${nose[1].toFixed(4)};
  float front = smoothstep(${(nose[0] - 0.20).toFixed(3)}, ${(nose[0] - 0.16).toFixed(3)}, vP.x) * skin;
  float ny = my - ${(c.noseUp ?? 0.040).toFixed(3)};
  float halfW = mix(.012, .058, smoothstep(-.040, .026, ny)) ;
  float dN = max(zz - halfW, abs(ny) - .032 + zz * zz * 3.);
  float noseM = smoothstep(.006, -.006, dN + .004) * front;
  float nostril = smoothstep(.0095, .005, length(vec2((zz - .030) * .8, ny + .004 + (zz - .030) * .5))) * front;
  float groove = smoothstep(.0046, .0018, zz) * step(ny, -.026) * step(-.080, ny) * front;
  float run = clamp((${nose[0].toFixed(4)} - vP.x) / .24, 0., 1.);  // chạy từ chóp mõm ra má
  float line = ny + .078 + .012 * sin(clamp(run / .22, 0., 1.) * 3.1416) - .098 * smoothstep(.10, .80, run);
  float side = smoothstep(.0, .02, zz) + (1. - smoothstep(.0, .02, zz));
  float mouth = smoothstep(.0068, .0030, abs(line)) * step(run, .72) * step(.0, vP.x - ${(nose[0] - 0.30).toFixed(3)}) * skin * side;
  vec3 noseC = mix(${hex(c.nose)}, vec3(1.), smoothstep(-.02, .035, ny) * .32);
  day = mix(day, noseC, noseM);
  day = mix(day, ${hex(c.pupil)}, nostril * .55);
  day = mix(day, ${hex(c.mouth)}, max(groove, mouth * smoothstep(.72, .62, run)) * .9);

  float eyeN = max(open, max(lash, flick));
  float light = .30 + .16 * n1 + .10 * n2 + .22 * lit * ao + rim * 1.0 + edge * .5 + horn * .10 + wool * .06;
  vec3 glow = mix(vec3(.10, .42, 1.), vec3(.88, .98, 1.), clamp(light - .02, 0., 1.));
  glow = mix(glow, mix(vec3(.02, .10, .36), vec3(1.), spark), eyeN);
  vec3 col = mix(day, glow * (.55 + light * .75), night) + flash;
  float a1 = mix(1., clamp(max(light, eyeN), .0, 1.), night) * alpha;
  if (form < 1.) {
    float k = form * 1.25 - (n2 * .55 + n1 * .45);
    a1 *= smoothstep(0., .1, k);
    col = mix(vec3(.95, .99, 1.), col, smoothstep(.05, .3, k));
  }
  gl_FragColor = vec4(col * a1, a1);
}`;
}
