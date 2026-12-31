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
  float id=vT.x*255.;
  float horn=step(20.,id)-step(50.,id);
  float ear=step(50.,id)-step(80.,id);
  float hoof=step(80.,id);
  float x=vP.x,y=vP.y,z=abs(vP.z);
  vec3 ice=vec3(.87,.997,1.);
  vec3 sky=vec3(.26,.77,.97);
  vec3 royal=vec3(.044,.325,.71);
  vec3 deep=vec3(.043,.215,.54);
  float up=dot(N,normalize(vec3(-.45,.86,.4)))*.5+.5;
  float thin=1.-nv;
  float curve=clamp(.3*up+.74*thin+.15*max(0.,-N.y)+.032*n1,0.,1.);
  vec3 day=mix(deep,royal,smoothstep(.0,.35,curve));
  day=mix(day,sky,smoothstep(.28,.72,curve));
  day=mix(day,ice,smoothstep(.67,.99,curve));
  float side=smoothstep(.088,.125,z)*smoothstep(.77,.86,x)*(1.-step(12.,id));
  vec2 p=vP.xy-vec2(.913,1.528);
  vec2 e=vec2(.83*p.x-.56*p.y,.56*p.x+.83*p.y);
  float eyeArc=e.y+.006*sin(e.x*61.);
  float eyelid=max(0.,1.-pow(abs(e.x)/.055,2.));
  float eye=side*(1.-smoothstep(.0,.004,abs(eyeArc)-.0078*eyelid))*smoothstep(.0,.1,eyelid);
  float lidLight=side*(1.-smoothstep(.0,.005,abs(eyeArc+.011*eyelid)))*eyelid;
  float nose=(1.-smoothstep(.002,.005,abs(y-1.278-.54*(x-1.12)-10.*(x-1.124)*(x-1.124))))*
      smoothstep(1.088,1.109,x)*(1.-smoothstep(1.126,1.142,x))*smoothstep(.021,.04,z);
  float stripe=y-(.914-.14*x-.09*sin(5.9*x+.4));
  float cloth=smoothstep(.12,.2,z)*smoothstep(-.64,-.22,x)*(1.-smoothstep(.14,.56,x))*
      (1.-smoothstep(.0,.135,abs(stripe)))*.48;
  float neck=x-.35*(y-1.15)+.95*(y-1.21)*(y-1.21);
  float arc=smoothstep(.9,1.14,y)*(1.-smoothstep(1.42,1.52,y))*smoothstep(.08,.15,z)*
    ((1.-smoothstep(.0,.024,abs(neck-.466)))+.65*(1.-smoothstep(.0,.025,abs(neck-.376))));
  day=mix(day,vec3(.37,.932,.98),cloth+.36*arc);
  day=mix(day,vec3(.17,.69,.79),.54*(1.-smoothstep(.06,.83,y)));
  day=mix(day,royal*.76,hoof*.85);
  day=mix(day,mix(sky,royal,vT.y),ear*.55);
  float gleam=clamp(.65*thin+.44*abs(N.y)+.50*smoothstep(.43,.99,vT.y),0.,1.);
  vec3 hornColor=mix(royal,sky,smoothstep(.04,.67,gleam));
  hornColor=mix(hornColor,ice,smoothstep(.59,.94,gleam));
  day=mix(day,hornColor,horn);
  day=mix(day,ice,.86*rim);
  day=mix(day,vec3(.025,.175,.44),eye);
  day=mix(day,ice,max(nose,lidLight*.56));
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
