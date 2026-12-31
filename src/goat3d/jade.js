export default `precision highp float;
varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec2 vT; varying vec3 vR;
uniform float night; uniform float time; uniform float alpha; uniform float form; uniform float flash; uniform float blink; uniform sampler2D art;
vec4 paint(vec2 px){ vec4 c = texture2D(art, px / vec2(713., 800.)); return vec4(mix(vec3(.90, .97, .995), c.rgb, c.a), c.a); }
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
  float id = vT.x * 255.;
  float horn = step(20., id) - step(50., id);
  float ear = step(50., id) - step(80., id);
  float hoof = step(80., id);
  float skin = 1. - step(12., id);
  float x = vP.x, y = vP.y, z = abs(vP.z);
  // Bảng màu lấy từ tranh gốc: lõi xanh, loang trời, viền băng, thân chuyển ngọc
  vec3 ice = vec3(.93, .985, 1.);
  vec3 pale = vec3(.70, .895, .985);
  vec3 sky = vec3(.37, .71, .935);
  vec3 blue = vec3(.135, .46, .815);
  vec3 mint = vec3(.60, .895, .885);
  vec3 teal = vec3(.27, .725, .80);

  vec3 L = normalize(vec3(-.45, .80, .55));
  float lit = .5 + .5 * dot(N, L);
  float thin = 1. - nv;
  // Cả thân dùng chung lõi xanh của đầu và cổ; sáng dần ra viền như lối tô trong tranh
  vec3 royal = vec3(.125, .385, .725);
  vec3 azure = vec3(.17, .53, .86);
  float down = smoothstep(.72, .06, y);
  float tone = clamp(.40 * pow(lit, 2.2) + .98 * pow(thin, 1.5) + .10 * (n1 - .5) + .10 * down, 0., 1.);
  vec3 day = mix(royal, azure, smoothstep(.05, .34, tone));
  day = mix(day, sky, smoothstep(.28, .58, tone));
  day = mix(day, pale, smoothstep(.54, .80, tone));
  day = mix(day, ice, smoothstep(.78, 1., tone));

  // Dải lụa ngọc nối tiếp nét chéo ở vai, chạy qua sườn ra hông
  float flank = smoothstep(.05, .13, z) * smoothstep(.46, .20, x) * skin;
  float r1 = y - (.985 - .46 * x + .22 * x * x);
  float r2 = y - (.835 - .50 * x + .10 * x * x);
  float end1 = smoothstep(-.34, .08, x), end2 = smoothstep(-.58, -.10, x);
  float b1 = smoothstep(-.12, -.004, r1) * smoothstep(.005, -.003, r1) * end1;
  float b2 = smoothstep(-.15, -.004, r2) * smoothstep(.005, -.003, r2) * end2;
  float line1 = smoothstep(.0075, .001, abs(r1)) * end1, line2 = smoothstep(.0075, .001, abs(r2)) * end2;
  day = mix(day, vec3(.40, .82, .93), flank * clamp(b1 * .55 + b2 * .50, 0., .65));
  day = mix(day, pale, flank * clamp(line1 * .45 + line2 * .45, 0., 1.));
  float silk = flank * clamp(b1 + b2 * .7, 0., 1.);

  day = mix(day, vec3(.09, .30, .62) * mix(.85, 1.2, lit), hoof * .85);
  day = mix(day, mix(pale, blue, vT.y * .8), ear * .62);
  // Sừng: lõi xanh giữa ống, hai mép và ngọn tan ra băng
  float g = clamp(.80 * thin + .42 * pow(lit, 2.) + .30 * smoothstep(.45, 1., vT.y) + .16 * (n1 - .5), 0., 1.);
  float sweep = smoothstep(.55, 1., sin(vT.y * 15. + 1.2) * .5 + .5) * .26;
  vec3 hornColor = mix(blue, sky, smoothstep(.10, .44, g + sweep));
  hornColor = mix(hornColor, pale, smoothstep(.38, .68, g + sweep));
  hornColor = mix(hornColor, ice, smoothstep(.62, .95, g + sweep));
  day = mix(day, hornColor, horn);
  day += vec3(.9, .97, 1.) * pow(max(dot(N, normalize(L + V)), 0.), 22.) * .20;
  day = mix(day, ice, .80 * rim);
  day = mix(day, vec3(.50, .78, .94), smoothstep(.42, .95, edge) * .55);

  // Phủ nét cọ tranh gốc: chiếu điểm 3D về đúng khung tranh lúc dê đứng yên
  float Z = .4969 * x + .8678 * z, k = 6.5 / (6.5 - Z);
  vec2 px = vec2(510. + 540. * k * (-.8678 * x + .4969 * z), 540. - 540. * (.8 + (y - .8) * k - 1.2));
  // Tranh phủ đầu, cổ, ngực; dừng ở đường chéo của dải lụa để thân sau giữ cùng màu xanh
  float diag = px.y - (742. - .42 * (px.x - 200.));
  float cover = smoothstep(38., -34., diag) * smoothstep(560., 430., px.x + .25 * max(0., px.y - 420.)) * smoothstep(790., 690., px.y);
  cover = max(cover, max(horn, ear)) * (1. - hoof);
  // Mặt trong của sừng và tai không có trong tranh: để khối tự tô
  float seen = dot(normalize(vR), vec3(.4969, 0., vP.z < 0. ? -.8678 : .8678));
  cover *= mix(1., smoothstep(.22, .55, seen), max(horn, ear));
  vec3 drawn = paint(px).rgb;

  // Mắt: chớp hết cỡ thì hiện đúng nét mắt nhắm trong tranh
  vec2 d = px - vec2(211., 397.);
  vec2 e = vec2(dot(d, vec2(.822, -.570)), dot(d, vec2(-.570, -.822)));
  float onEye = skin * smoothstep(.03, .06, z);
  float awake = 1. - smoothstep(.80, 1., blink);
  float patchM = smoothstep(1., .62, length(e / vec2(43., 21.))) * onEye * awake;
  vec2 up2 = vec2(-.570, -.822);
  vec3 lidC = mix(paint(px - up2 * (24. + e.y)).rgb, paint(px + up2 * (25. - e.y)).rgb, smoothstep(-16., 18., e.y));
  drawn = mix(drawn, lidC, patchM);
  float w = e.x / 29., q = 1. - w * w;
  float shut = mix(17.5, -5.0, blink) * q - 1.2 * w * (1. - blink);
  float low2 = -8.5 * q;
  float open = smoothstep(-.7, .7, shut - e.y) * smoothstep(-.7, .7, e.y - low2) * step(0., q) * onEye * awake;
  vec2 g2 = e - vec2(-1., 4.);
  float iris = smoothstep(22., 19.5, length(g2 * vec2(1., 1.1)));
  float pupil = smoothstep(12., 8., length(g2));
  vec3 eyeColor = mix(vec3(.62, .84, .96), mix(vec3(.45, .84, .95), vec3(.08, .36, .72), smoothstep(-9., 12., e.y)), iris);
  eyeColor = mix(eyeColor, vec3(.02, .10, .30), max(pupil, iris * smoothstep(17., 21., length(g2 * vec2(1., 1.1))) * .7));
  eyeColor = mix(eyeColor, vec3(1.), clamp(smoothstep(4.4, 3., length(g2 - vec2(-4.5, 5.))) + .65 * smoothstep(2.6, 1.4, length(g2 - vec2(5., -5.))), 0., 1.));
  eyeColor *= mix(.72, 1., smoothstep(0., 7., shut - e.y));
  drawn = mix(drawn, eyeColor, open);
  float lash = smoothstep(2.6, 1.2, abs(e.y - shut) - 1.1 * q) * smoothstep(-.22, .10, q) * onEye * awake;
  float crease = smoothstep(2.2, .8, abs(e.y - shut - 7.)) * smoothstep(0., .5, q) * onEye * awake;
  drawn = mix(drawn, ice, crease * .5);
  drawn = mix(drawn, vec3(.03, .15, .42), lash);
  day = mix(day, drawn * mix(.97, 1.03, lit), cover);
  day = mix(day, ice, .28 * rim * cover);
  float eye = max(lash, open * iris);
  float cloth = clamp(silk, 0., 1.);
  float up = lit;
  vec3 deep = vec3(.043,.215,.54);
  float light=.17+.19*n1+.14*n2+.24*up+1.15*rim+edge*.54+horn*.12+cloth*.46;
  vec3 glow=mix(vec3(.08,.41,1.),ice,clamp(light-.06,0.,1.));
  glow=mix(glow,deep,eye);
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
