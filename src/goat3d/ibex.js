export default `precision highp float;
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
  // Material numbers are stored in the first byte of ta. The second holds
  // distance along a horn, or the recessed area of an ear.
  float id = vT.x * 255., u = vT.y;
  float coat = 1. - step(10., id);
  float horn = step(20., id) - step(50., id);
  float ear = step(50., id) - step(80., id);
  float hoof = step(80., id) - step(100., id);
  float beard = step(100., id) - step(135., id);
  float tuft = step(135., id);
  float x = vP.x, y = vP.y, z = abs(vP.z);
  vec3 L = normalize(vec3(-.35,.84,.53));
  vec3 H = normalize(L + V);
  float lit = .5 + .5 * dot(N,L);
  float sky = .5 + .5 * N.y;
  float bounce = pow(max(0.,dot(N,normalize(vec3(.33,-.8,.42)))),3.);
  float value = clamp(lit*.72 + sky*.28 + (n1-.5)*.08,0.,1.);
  float shine = pow(max(0.,dot(N,H)),38.);
  vec3 midnight = vec3(.018,.102,.30);
  vec3 azure = vec3(.012,.29,.704);
  vec3 frost = vec3(.58,.905,1.);
  vec3 day = mix(midnight,azure,smoothstep(.08,.68,value));
  day = mix(day,frost,smoothstep(.6,1.06,value));
  day += vec3(.02,.255,.30)*bounce;
  // Ivory belly, chest and facial blaze follow the rest pose.
  float face = smoothstep(.72,.85,x) * smoothstep(1.17,1.34,y) * coat;
  float blaze = (1.-smoothstep(.023,.048,z)) * smoothstep(1.38,1.55,y+.7*(x-.88));
  float cheek = (1.-smoothstep(1.375,1.435,y+.55*(x-.92)));
  float sock = (1.-smoothstep(.19,.41,y+.035*sin(x*14.)))*coat;
  float bib = smoothstep(.556,.61,x-.41*(y-1.04)) * smoothstep(.78,1.10,y-.36*(x-.54)) * (1.-smoothstep(1.26,1.39,y));
  float belly = (1.-smoothstep(.73,.79,y+.045*x)) * (1.-smoothstep(.15,.34,abs(x)));
  float white = max(max(max(blaze,cheek)*face,tuft),max(max(bib,belly)*coat,sock*.86));
  vec3 pearl = mix(vec3(.17,.52,.76),vec3(.97,.999,1.),clamp(value+.08,0.,1.));
  day = mix(day,pearl,white);
  // Blue silk in the flank mirrors the ribbon beneath the hooves.
  float flank = coat*smoothstep(.11,.2,z)*smoothstep(.59,.84,y)*(1.-smoothstep(1.14,1.35,y));
  float line = y - (.943-.19*x-.091*sin(4.9*x+.51));
  float taper = smoothstep(-.61,-.25,x)*(1.-smoothstep(.17,.51,x));
  float stripe = (1.-smoothstep(.005,.116,abs(line+.046)))*taper;
  float thread = (1.-smoothstep(.001,.007,abs(line-.009)))*taper;
  float wave = y - (.876-.123*x-.080*sin(5.6*x+.31));
  float under = (1.-smoothstep(.001,.059,abs(wave)))*taper;
  day = mix(day,vec3(.20,.882,.964),flank*(.46*stripe+.26*under));
  day = mix(day,frost,flank*thread*.68);
  day = mix(day,mix(vec3(.05,.31,.63),vec3(.86,.978,1.),.12+.89*value),beard);
  day = mix(day,midnight*.76+azure*value*.62,hoof);
  day = mix(day,mix(pearl,azure*.48+midnight*.45,u),ear);
  // Ridges, polished tips and two fine champagne inlays.
  float ridge = sin(6.283185*(12.*u-2.*u*u));
  vec3 enamel = mix(midnight*.82,vec3(.13,.60,.88),value*value);
  enamel += vec3(.08,.14,.18)*ridge*(1.-smoothstep(.57,.88,u));
  float band = max(smoothstep(.77,.795,u),1.-smoothstep(.009,.016,abs(u-.725)));
  vec3 metal = mix(vec3(.55,.28,.075),vec3(1.,.84,.52),smoothstep(.17,.76,value));
  metal = mix(metal,vec3(1.,.98,.86),smoothstep(.72,1.,value));
  day = mix(day,mix(enamel,metal,band),horn);
  day = mix(day,vec3(.77,.96,1.),rim*.77);
  day += vec3(1.)*shine*(.32+.34*horn);
  // Eyes on both cheeks, horizontal pupils, catchlight and a curved mouth.
  vec2 e = vP.xy - vec2(.911,1.548);
  e = vec2(.96*e.x-.28*e.y,.28*e.x+.96*e.y);
  float side = smoothstep(.093,.12,z)*face;
  float eye = (1.-smoothstep(.92,1.08,length(e/vec2(.041,.029))))*side;
  float iris = (1.-smoothstep(.78,1.,length(e/vec2(.030,.025))))*side;
  float pupil = (1.-smoothstep(.85,1.15,length(e/vec2(.025,.014))))*side;
  float glint = (1.-smoothstep(.006,.011,length(e-vec2(.010,.011))))*side;
  float lid = (1.-smoothstep(.002,.006,abs(e.y-.037+7.*e.x*e.x)))*(1.-smoothstep(.029,.047,abs(e.x)))*side;
  float nose = smoothstep(1.117,1.134,x+.14*(y-1.363)-3.*z*z)*face;
  float nostril = (1.-smoothstep(.009,.014,length((vP.xy-vec2(1.13,1.366))*vec2(.71,1.2))))*smoothstep(.03,.058,z)*face;
  float ml = 1.303 + (1.1-x)*.31 + .012*smoothstep(.043,.086,1.1-x);
  float mouth = (1.-smoothstep(.002,.005,abs(y-ml)))*smoothstep(.986,1.045,x)*face;
  vec3 ink = vec3(.014,.043,.125);
  day = mix(day,ink,max(max(eye,mouth),nostril));
  day = mix(day,midnight*.6+vec3(.12,.23,.33)*value,nose*(1.-nostril));
  day = mix(day,vec3(1.,.69,.275),iris*.9);
  day = mix(day,ink,pupil);
  day = mix(day,vec3(1.),max(glint,lid*.85));

  float light = .24 + .25*n1 + .16*n2 + .16*lit + rim*1.35 + edge*.5 + horn*(.15+ridge*.09) + white*.17 + glint;
  vec3 glow = mix(vec3(.10,.42,1.),vec3(.86,.97,1.),clamp(light*1.05-.08,0.,1.));
  glow = mix(glow,ink,eye*.78*(1.-glint));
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
