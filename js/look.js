// How everything looks: light, shadow, haze, textures made in code, and the plants. world.js and places.js build with it.
{
const { clamp, lerp, smooth, noise, fbm } = G, C = h => new THREE.Color(h), V = (x, y, z) => new THREE.Vector3(x, y, z);
THREE.ColorManagement.enabled = false;
const U = G.U = { uRefl: { value: 0 }, uPass: { value: 0 }, uExp: { value: 1 }, uGrade: { value: V(1, 1, 1) }, tG: { value: null }, tA: { value: null }, uSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uShOn: { value: 0 }, uShPx: { value: 1024 }, uGust: { value: 1 }, uLow: { value: 0 },
  uFog: { value: 0 }, uRain: { value: 0 }, uWet: { value: 0 }, uCloudy: { value: 0 }, uFlash: { value: 0 }, uT: { value: 0 }, uSunDir: { value: V(0, 1, 0) }, uKey: { value: V(-.62, .62, .48).normalize() }, uMist: { value: 0 }, uStar: { value: 0 }, uLamp: { value: 0 }, uLi: { value: 1 }, uLampPos: { value: V(1.35, 2.35, -1.2) }, uCam: { value: V(0, 0, 0) } };

// ---- textures ------------------------------------------------------------------
G.tex = (n, fn) => { const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = fn(x / n, y / n), i = (y * n + x) * 4; d[i] = clamp(c[0]) * 255; d[i + 1] = clamp(c[1]) * 255; d[i + 2] = clamp(c[2]) * 255; d[i + 3] = c[3] === undefined ? 255 : clamp(c[3]) * 255; } return data(d, n, n); };
const data = (d, w, h, wrap = THREE.RepeatWrapping) => { const t = new THREE.DataTexture(d, w, h); t.wrapS = t.wrapT = wrap; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
// The atlas of plants, eight drawings. Red is shade, green is how yellow, blue is plume white; the real colour comes from each plant.
const atlas = () => {
  const S = 512, W = S * 4, H = S * 2, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true }), r = G.rng(3), R = (a, b) => a + r() * (b - a);
  const cell = (i, f) => { c.save(); c.beginPath(); c.rect(i % 4 * S, (i >> 2) * S, S, S); c.clip(); c.translate(i % 4 * S, (i >> 2) * S); f(); c.restore(); }, col = (l, y = 0, b = 0) => `rgb(${clamp(l, 0, 255) | 0},${clamp(y) * 255 | 0},${b * 255 | 0})`;
  const leaf = (x, y, a, l, w, s, yl) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col(s, yl); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .4, -w, l, 0); c.quadraticCurveTo(l * .4, w, 0, 0); c.fill(); c.fillStyle = col(s * .8, yl); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .4, w, l, 0); c.lineTo(0, 0); c.fill(); c.strokeStyle = col(s * 1.18, yl); c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(l * .92, 0); c.stroke(); c.restore(); };
  const blade = (x, y, a, l, w, bend, s, yl) => { c.fillStyle = col(s, yl); const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, mx = x + dx * l * .55, my = y + dy * l * .55, tx = x + dx * l + nx * bend, ty = y + dy * l + ny * bend + Math.abs(bend) * .35; c.beginPath(); c.moveTo(x - nx * w, y - ny * w); c.quadraticCurveTo(mx - nx * w, my - ny * w, tx, ty); c.quadraticCurveTo(mx + nx * w, my + ny * w, x + nx * w, y + ny * w); c.fill(); };
  // 0 a spray of broad leaves
  cell(0, () => { c.strokeStyle = col(60, .7); for (let i = 0; i < 16; i++) { const a = R(0, 6.28); c.lineWidth = R(1.5, 4); c.beginPath(); c.moveTo(256, 256); c.quadraticCurveTo(256 + Math.cos(a) * 90, 256 + Math.sin(a) * 90 - 20, 256 + Math.cos(a) * 190, 256 + Math.sin(a) * 180); c.stroke(); } const n = 330; for (let i = 0; i < n; i++) { const f = i / n, a = R(0, 6.28), d = Math.pow(r(), .62) * 205, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d * .95; leaf(x, y, a + R(-1, 1), R(28, 50), R(9, 16), lerp(70, 205, f) * R(.8, 1.2), r() < .08 ? .8 : r() * .3); } });
  // 1 pine: tufts of long needles on a drooping branch, base at the left
  cell(1, () => { c.strokeStyle = col(70, .8); c.lineWidth = 7; c.beginPath(); c.moveTo(0, 250); c.quadraticCurveTo(250, 215, 470, 290); c.stroke(); for (let k = 0; k < 44; k++) { const t = Math.pow((k % 22 + .5) / 22, .8), x = 40 + t * 420, y = 250 - Math.sin(t * 2.2) * 24 + t * t * 34 + R(-1, 1) * 80 * (1 - t * .55), s = lerp(80, 190, k / 44); c.lineWidth = 2; for (let i = 0; i < 34; i++) { const a = R(-1.9, 1.9) + .1, l = R(38, 74); c.strokeStyle = col(s * R(.7, 1.25), r() * .25); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * .6, y + Math.sin(a) * l * .6, x + Math.cos(a) * l, y + Math.sin(a) * l + 9); c.stroke(); } } });
  // 2 palm frond, base at the left
  cell(2, () => { for (let k = 0; k < 2; k++) for (let i = 0; i < 52; i++) { const t = i / 51, x = 14 + t * 470, l = 215 * Math.pow(Math.sin(Math.PI * clamp(.1 + t * .84)), .55) * R(.88, 1.04), s = k ? -1 : 1; blade(x, 256, s * lerp(1.2, .3, t * t), l, 3.7, s * R(4, 30), R(95, 200) * (k ? 1.08 : .85), r() < .12 ? .75 : r() * .25); } c.strokeStyle = col(210, .9); c.lineWidth = 6; c.beginPath(); c.moveTo(0, 256); c.lineTo(480, 256); c.stroke(); });
  // 3 bamboo: narrow leaves hanging from thin twigs
  cell(3, () => { for (let k = 0; k < 13; k++) { let x = R(120, 390), y = R(60, 200); const d = R(-1, 1); c.strokeStyle = col(140, .7); c.lineWidth = 2.5; c.beginPath(); c.moveTo(256, 90); c.quadraticCurveTo(x, y - 30, x + d * 60, y + 120); c.stroke(); for (let i = 0; i < 17; i++) { const t = i / 17; leaf(x + d * 60 * t + R(-26, 26), y + t * 120 + R(-20, 20), R(.7, 2.45), R(60, 118), R(6, 10), lerp(85, 215, r()), r() < .16 ? .9 : r() * .4); } } });
  // 4 tall grass
  cell(4, () => { for (let i = 0; i < 64; i++) { const f = i / 64, x = 256 + (r() - .5) * 250, a = -1.57 + (x - 256) / 520 + R(-.16, .16); blade(x, 516, a, R(210, 480), R(3.4, 6.2), (x - 256) * R(.1, .55) + R(-34, 34), lerp(85, 200, f), r() < .3 ? R(.6, 1) : r() * .35); } });
  // 5 glagah: river grass with silver plumes
  cell(5, () => { for (let i = 0; i < 40; i++) { const x = 256 + (r() - .5) * 190, a = -1.57 + (x - 256) / 330 + R(-.2, .2); blade(x, 516, a, R(170, 330), R(3, 5), (x - 256) * R(.3, 1) + R(-30, 30), R(80, 180), r() < .35 ? R(.5, 1) : .2); } for (let k = 0; k < 7; k++) { const x0 = 256 + (k - 3) * 26, lean = (k - 3) * 28 + R(-16, 16), top = R(24, 130), x1 = x0 + lean; c.strokeStyle = col(170, .9); c.lineWidth = 3; c.beginPath(); c.moveTo(x0, 516); c.quadraticCurveTo(x0, 260, x1, top + 90); c.stroke(); for (let i = 0; i < 260; i++) { const t = r(), y = top + t * 165, w = 17 * Math.sin(Math.PI * Math.min(1, t * .85 + .1)), x = lerp(x1 + lean * .28, x1, t) + (r() - .5) * w; c.strokeStyle = col(R(165, 255), 0, 1); c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + R(-5, 5), y - 14, x + R(-16, 16) + lean * .1, y - R(14, 30)); c.stroke(); } } });
  // 6 a whole tree, for the far shore
  cell(6, () => { const drop = 0; c.strokeStyle = col(70, .8); c.lineWidth = 15; c.beginPath(); c.moveTo(256, 516); c.quadraticCurveTo(250, 400, 262, 250); c.stroke(); c.lineWidth = 7; for (const [x, y] of [[140, 230], [370, 220], [200, 130], [330, 120]]) { c.beginPath(); c.moveTo(256, 380); c.quadraticCurveTo(258, 300, x, y); c.stroke(); } const bl = []; for (let i = 0; i < 34; i++) { const a = R(0, 6.28), d = Math.sqrt(r()); bl.push([256 + Math.cos(a) * d * 185, 235 + Math.sin(a) * d * 165 + drop, R(34, 72)]); } bl.sort((a, b) => b[1] - a[1]); for (const [x, y, q] of bl) for (let i = 0; i < 150; i++) { const a = R(0, 6.28), d = Math.sqrt(r()) * q, py = Math.sin(a) * d; leaf(x + Math.cos(a) * d * 1.12, y + py, R(0, 6.28), R(9, 19), R(3, 6), 132 - py * 1.15 + R(-34, 34), r() * .4); } });
  // 7 fern and low undergrowth
  cell(7, () => { for (let k = 0; k < 15; k++) { const a = -1.57 + (k - 7) * .2 + R(-.08, .08), L = R(250, 430), sh = R(95, 200); let x = 256, y = 512, an = a; for (let i = 0; i < 26; i++) { const t = i / 26, st = L / 26; x += Math.cos(an) * st; y += Math.sin(an) * st; an += (a > -1.57 ? 1 : -1) * .035; const l = 62 * Math.sin(Math.PI * clamp(t * .9 + .12)); for (const s of [1, -1]) leaf(x, y, an + s * 1.15, l, 6.5, sh * (s > 0 ? 1.1 : .82), r() * .3); } } });
  const d = c.getImageData(0, 0, W, H).data, o = new Uint8Array(d.length); for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 6) { o[i] = 120; o[i + 1] = 60; o[i + 2] = (i >> 2) % W >= S && (i >> 2) % W < S * 2 && (i >> 2) / W >= S ? 160 : 0; o[i + 3] = 0; } else { o[i] = d[i]; o[i + 1] = d[i + 1]; o[i + 2] = d[i + 2]; o[i + 3] = d[i + 3]; } }
  const t = data(o, W, H, THREE.ClampToEdgeWrapping); return t;
};
G.makeTextures = () => {
  U.tG.value = G.tex(256, (x, y) => { const a = fbm(x * 6, y * 6, 5, 6), b = fbm(x * 24 + 3, y * 24 + 8, 4, 24), q = Math.abs(fbm(x * 10 + 5, y * 10 + 2, 4, 10) - .5) * 5, e = Math.abs(noise(x * 14 + a * 3, y * 14 + b * 2, 14) - .5) * 2.6; return [(a - .5) * 1.9 + .5, (b - .5) * 1.9 + .5, q, 1 - e]; }); U.tG.value.anisotropy = 8;
  U.tA.value = atlas(); U.uSh.value = blank;
};
const blank = data(new Uint8Array([255, 255, 255, 255]), 1, 1);

// ---- shader pieces --------------------------------------------------------------
// Light is worked out in linear colour and turned into screen colour at the very end, like film.
G.FOG = `
uniform vec3 uHaze,uHor,uSun,uSunDir,uCam,uDeep,uShal,uGrade; uniform float uMist,uFog,uRefl,uExp;
vec4 film(vec3 c,float a){ if(uRefl>.5) return vec4(sqrt(clamp(c*.25,0.,1.)),a); c*=uExp; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(.4545)); float l=dot(c,vec3(.3,.59,.11)); c=mix(mix(vec3(l),c,1.06)*mix(vec3(1.),uGrade,1.-l),c,.35); return vec4(c,a); }
vec3 fogged(vec3 c, vec3 w){
  float d=distance(w,uCam); vec3 dir=(w-uCam)/max(d,.01);
  float s=max(dot(normalize(vec3(dir.x,0.,dir.z)),normalize(vec3(uSunDir.x,0.,uSunDir.z))),0.);
  vec3 hz=mix(uHaze,uHor*.7+uSun*.35,pow(s,5.)*.5);
  float f=.84*(1.-exp(-pow(d*.0031,1.35)))*mix(1.,.66,smoothstep(20.,170.,w.y));
  float m=uMist*exp(-max(w.y,0.)*.11)*smoothstep(18.,150.,d)*.62;
  f=1.-(1.-f)*exp(-max(d-3.,0.)*uFog);
  return mix(c,hz,clamp(max(f,m)+f*m*.25,0.,1.));
}`;
const SHADOW = G.SHADOW = `
uniform highp sampler2D uSh; uniform mat4 uShM; uniform float uShOn,uShPx,uLow;
float cmp(vec2 u,float z){ return step(z,texture2D(uSh,u).r); }
float shadow(vec3 w){ if(uShOn<.5) return 1.; vec3 p=(uShM*vec4(w,1.)).xyz; vec2 g=abs(p.xy-.5); float ed=max(g.x,g.y); if(ed>.5||p.z>1.) return 1.;
  vec2 q=p.xy*uShPx-.5, f=fract(q), b=(floor(q)+.5)/uShPx; float e=1./uShPx, z=p.z-.0011; if(uLow>.5) return mix(cmp(p.xy,z),1.,smoothstep(.42,.5,ed));
  float s=mix(mix(cmp(b,z),cmp(b+vec2(e,0.),z),f.x),mix(cmp(b+vec2(0.,e),z),cmp(b+vec2(e,e),z),f.x),f.y);
  return mix(s,1.,smoothstep(.42,.5,ed)); }`;

const VERT = `uniform float uT,uGust,uPass; attribute float k; varying vec3 vC,vN,vW; varying vec2 vUv; varying float vK;
#ifdef SWIM
uniform float uPh,uAmp;
#endif
#ifdef ARM
uniform mat4 uArm;
#endif
void main(){ vUv=uv; vC=color; vK=k; vec3 p=position,n=normal;
#ifdef ARM
  { float w=smoothstep(.066,.118,p.y); p=mix(p,(uArm*vec4(p,1.)).xyz,w); n=normalize(mix(n,mat3(uArm)*n,w)); }
#endif
#ifdef SWIM
  float q=smoothstep(.34,-.62,p.x); float a=sin(uPh+p.x*5.2)*uAmp*q; p.z+=a; n.x+=cos(uPh+p.x*5.2)*uAmp*q*n.z*2.;
#endif
vec4 w=vec4(p,1.); vec4 root=vec4(0.,0.,0.,1.);
#ifdef USE_INSTANCING
  #ifdef BILL
    vec3 rt=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); float sx=length(instanceMatrix[0].xyz); w=vec4(instanceMatrix[3].xyz+rt*p.x*sx+vec3(0.,p.y*length(instanceMatrix[1].xyz),0.),1.); n=normalize(rt*n.x+vec3(0.,n.y,0.)+cross(rt,vec3(0.,1.,0.))*n.z);
  #else
    w=instanceMatrix*w; n=mat3(instanceMatrix)*n;
  #endif
  root=instanceMatrix*root;
#endif
#ifdef USE_INSTANCING_COLOR
  vC*=instanceColor;
#endif
w=modelMatrix*w; n=mat3(modelMatrix)*n; root=modelMatrix*root;
#ifdef SWAY
  float h=max(w.y-root.y,0.), s=h*h*SWAY, wv=sin(uT*1.35-root.x*.16-root.z*.11)*.6+sin(uT*2.3+root.x*.4)*.3+.35; w.x+=wv*s*uGust; w.z+=wv*s*.35*uGust;
  if(k>7.5){ float fl=sin(uT*4.1+w.x*2.7+w.z*3.1+uv.x*31.)*.028*uGust; w.y+=fl; w.x+=fl*.6; }
#endif
#ifdef GRASS
  float bl=p.y*p.y, gu=.45+.55*sin(uT*1.15-root.x*.19-root.z*.12)+.25*sin(uT*2.9+root.x*1.7+root.z); w.x+=bl*gu*.34*uGust; w.z+=bl*gu*.12*uGust; w.y-=bl*abs(gu)*.07*uGust;
#endif
vN=n; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;

// What a surface is made of (the k attribute): 0 plain, 1 wood, 2 metal, 3 skin, 4 cloth, 5 bark, 6 rock, 7 lacquer, 8 plant drawing, 9 thatch.
const FRAG = `varying vec3 vC,vN,vW; varying vec2 vUv; varying float vK;
uniform vec3 uKey,uLs,uAs,uAg,uLampPos; uniform float uLi,uLamp,uFlash,uPass,uT,uWet; uniform sampler2D tG,tA; ${G.FOG}${SHADOW}
#ifdef MAP
uniform sampler2D map;
#endif
#ifdef GLOW
uniform float uGlow;
#endif
vec3 bump(vec3 n, vec3 p, float h){ vec3 dx=dFdx(p),dy=dFdy(p); vec3 a=cross(dy,n),b=cross(n,dx); float t=dot(dx,a); vec3 g=sign(t)*(dFdx(h)*a+dFdy(h)*b); return normalize(abs(t)*n-g+n*1e-9); }
void main(){ vec3 n=normalize(vN), alb=vC*vC; float k=floor(vK+.5), gloss=0., shine=18., tr=0., al=1., metal=0., d=distance(vW,uCam);
#ifdef PLANT
if(k>7.5&&k<8.5){ vec4 t=texture2D(tA,vUv); float lod=max(0.,.5*log2(max(dot(dFdx(vUv),dFdx(vUv)),dot(dFdy(vUv),dFdy(vUv)))*4194304.)); al=t.a*(1.+lod*.3); 
  if(uPass>.5){ if(al<.4) discard; gl_FragColor=vec4(1.); return; }
  al=clamp((al-.42)/max(fwidth(al),.02)+.5,0.,1.); if(al<.1) discard;
  float s=t.r*1.75; alb=mix(alb,alb*vec3(1.45,1.1,.6),t.g*.7)*(.22+s*s*.56); alb=mix(alb,vec3(.40,.36,.29)*t.r*1.1,smoothstep(.5,.9,t.b)); tr=.75+t.b*.3; gloss=.1; }
else
#endif
{ if(uPass>.5){ gl_FragColor=vec4(1.); return; } if(!gl_FrontFacing) n=-n;
#ifdef MAP
if(dot(n,uCam-vW)<0.) n=-n;
#endif
}
float hb=0.;
#ifdef TER
{ vec4 a=texture2D(tG,vW.xz*.021), b=texture2D(tG,vW.xz*.17), c=texture2D(tG,vW.xz*.83+a.xy*.3); float sl=1.-n.y, near=1.-smoothstep(25.,90.,d);
  alb*=mix(vec3(.72,.8,.7),vec3(1.32,1.18,1.05),a.r)*(.45+.75*b.g)*mix(1.,.5+c.g,near); float rk=smoothstep(.26,.5,sl+(b.r-.5)*.3)*step(0.,vW.y);
  alb=mix(alb,mix(vec3(.085,.075,.06),vec3(.24,.22,.19),b.b)*(.6+.8*c.g),rk); float wet=smoothstep(.34,-.02,vW.y+(b.g-.5)*.16); alb*=mix(1.,.46,wet); gloss=wet*.5+uWet*.25; shine=40.; hb=(c.g*.05+b.g*.16)*(.35+rk)*near; }
#endif
#ifdef FAR
{ vec4 a=texture2D(tG,vUv*.011), b=texture2D(tG,vUv*.052), c=texture2D(tG,vUv*.19); float w=b.g*.6+c.r*.55; alb*=mix(vec3(.7,.8,.72),vec3(1.3,1.15,.95),a.r)*(.25+w*1.05); hb=(b.g*4.+c.r*1.6)*.55; alb=mix(alb,vec3(.12,.108,.095)*(.55+.7*b.r),smoothstep(.5,.95,a.r*.5+(1.-n.y)*.6)*ROCKY); }
#endif
if(k>.5&&k<1.5){ vec4 a=texture2D(tG,vec2(vUv.x*.31,vUv.y*2.3)), b=texture2D(tG,vec2(vUv.x*1.3+.3,vUv.y*6.1)); float g=a.r*.5+b.r*.32+texture2D(tG,vec2(vUv.x*4.1,vUv.y*11.)).r*.18; alb*=mix(vec3(.5,.48,.47),vec3(1.32,1.26,1.18),g); alb*=1.-.45*smoothstep(.93,1.,b.a); alb=mix(alb,vec3(dot(alb,vec3(.33)))*1.25,.3*a.b); hb=g*.006; gloss=.12+uWet*.55; shine=30.; }
else if(k>1.5&&k<2.5){ metal=1.; gloss=1.; shine=70.; }
else if(k>11.5){ gloss=.55; shine=46.; }
else if(k>2.5&&k<3.5){ vec4 b=texture2D(tG,vUv*7.); alb*=.95+.1*b.g; hb=b.g*.00008; gloss=.22; shine=16.; }
else if(k>3.5&&k<4.5){ vec2 q=vUv*95.; float wv=sin(q.x*6.28)*sin(q.y*6.28); vec4 b=texture2D(tG,vUv*vec2(1.4,2.6)); alb*=.78+.36*b.r+.1*wv; hb=b.r*.003; }
else if(k>4.5&&k<5.5){ vec4 a=texture2D(tG,vec2(vUv.x*.3,vUv.y*1.3)), b=texture2D(tG,vec2(vUv.x*1.4,vUv.y*3.6)); float g=a.r*.55+b.r*.5; alb*=.3+1.15*g; alb=mix(alb,vec3(.07,.09,.035),smoothstep(.6,.8,a.r)*.55); hb=a.r*.02+b.r*.006; gloss=uWet*.4; }
else if(k>5.5&&k<6.5){ vec3 an=abs(n); vec2 q=an.y>max(an.x,an.z)?vW.xz:an.x>an.z?vW.zy:vW.xy; vec4 a=texture2D(tG,q*.13), b=texture2D(tG,q*.6+a.xy*.2); float g=a.r*.5+b.g*.5; alb*=mix(.35,1.5,g)*mix(1.,.55,smoothstep(.55,.95,1.-b.b)*.6); alb=mix(alb,vec3(.075,.1,.035)*(.6+b.g),smoothstep(.42,.7,n.y*.7+a.g*.5-.2)*.75*smoothstep(.2,1.,vW.y)); float wet=smoothstep(.4,.0,vW.y+(b.g-.5)*.2); alb*=mix(1.,.42,wet); gloss=wet*.7+uWet*.4; shine=36.; hb=(b.g*.07+a.r*.16-b.b*.03); }
else if(k>6.5&&k<7.5){ vec4 b=texture2D(tG,vUv*3.); alb*=.8+.4*b.r; gloss=.5; shine=60.; }
else if(k>9.5){ vec4 b=texture2D(tG,vUv*5.); alb*=.7+.45*b.g; alb*=1.-.4*smoothstep(.6,.9,b.b); }
else if(k>8.5){ vec4 a=texture2D(tG,vec2(vUv.x*.5,vUv.y*6.)); alb*=.3+1.3*a.g; hb=a.g*.05; }
#ifdef MAP
{ vec4 t=vUv.x<0.?vec4(1.):texture2D(map,vUv); alb=vC*vC*t.rgb*t.rgb; float gy=dot(alb,vec3(.33)); alb=mix(vec3(gy),alb,.86)*.86; hb=vUv.x<0.?0.:dot(t.rgb,vec3(.33))*.004*MAPB; gloss=vUv.x<0.?2.2:.8; shine=vUv.x<0.?160.:42.; tr=step(.884,vUv.x)*.6; metal=vUv.x<0.||tr>0.?0.:.18; }
#endif
if(hb!=0.&&uRefl+uLow<.5&&d<120./HB&&vW.y>-.3) n=bump(n,vW,hb*smoothstep(260.,20.,d*HB));
vec3 v=normalize(uCam-vW); float nl=dot(n,uKey), sh=1.;
#ifndef NOSH
if(uRefl<.5||tr>0.) sh=shadow(vW+uKey*(tr>0.?.22:.05)+n*.05); if(tr>0.) sh=mix(sh,1.,.12);
#endif
float dif=tr>0.?max(nl*.62+.2,0.):max(nl,0.);
if(k>2.5&&k<3.5) dif=mix(dif,max(nl*.7+.3,0.)*.86,.6);
vec3 amb=mix(uAg,uAs,n.y*.5+.5); float occ=1.;
vec3 L=amb*1.05+uLs*(dif*sh*uLi*2.7)+vec3(.7,.8,1.)*uFlash*(.35+max(n.y,0.)*.6);
if(tr>0.){ float bk=pow(max(dot(-v,uKey),0.),3.); L+=uLs*uLi*sh*(max(-nl,0.)*.38+bk*.95)*vec3(.88,1.05,.42)*tr; }
#ifndef NOLAMP
vec3 lp=uLampPos-vW; float d2=dot(lp,lp); L+=vec3(1.,.5,.16)*uLamp*uLamp*(max(dot(n,normalize(lp)),0.)*.85+.15)*5.5/(1.+d2*1.1);
#endif
if(k>2.5&&k<3.5) L+=uLs*uLi*sh*vec3(.34,.09,.05)*smoothstep(-.35,.1,nl)*(1.-smoothstep(.1,.6,nl));
vec3 c=alb*L*(1.-metal*.6);
vec3 hv=normalize(v+uKey); float fr=pow(1.-max(dot(n,v),0.),5.);
c+=uLs*uLi*sh*pow(max(dot(n,hv),0.),shine)*gloss*mix(vec3(.55),alb*4.,metal*.7)*(.3+shine*.02);
c+=mix(amb,uHor,clamp(reflect(-v,n).y<.25?.6:0.,0.,1.))*(gloss*(.05+.5*fr)+metal*alb*.9);
#ifdef MAP
{ vec3 r=reflect(-v,n); c+=mix(uAg*.35,mix(uHor,uAs,smoothstep(.1,.7,r.y)),smoothstep(-.25,.25,r.y))*(.05+.7*fr)*(tr>0.?.3:1.); }
#endif
#ifdef GLOW
c=mix(c,vC*vC*vec3(1.7,1.15,.75)*(.75+.8*max(dot(n,v),0.)),uGlow);
#endif
if(vW.y<0.){ if(uLow<.5&&d<45.&&vW.y>-3.5){ vec2 q=vW.xz*.42; float ca=texture2D(tG,q+uT*vec2(.021,.013)).a*texture2D(tG,q*.83-uT*vec2(.017,.02)+.4).a; c+=alb*uLs*uLi*sh*pow(ca,3.)*2.6*exp(vW.y*.9)*max(n.y,0.)*(1.-uMist*.3); } float e=1.-exp(vW.y*.8); c=mix(c*mix(vec3(1.),vec3(.55,.92,.85),min(1.,-vW.y*.6)),mix(uShal,uDeep,clamp(-vW.y*.3,0.,1.))*(uAs*.55+uLs*uLi*.3)*.62,e); }
gl_FragColor=film(fogged(c,vW),al); }`;
// One material family for everything solid, so the whole scene shares its light.
G.mat = (o = {}) => { const d = { HB: '1.', ...(o.defines || {}) }; return new THREE.ShaderMaterial({ uniforms: { ...U, ...(o.uniforms || {}) }, vertexColors: true, side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, alphaToCoverage: !!d.PLANT, ...(d.PLANT ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : {}), defines: d, vertexShader: VERT, fragmentShader: FRAG }); };

// ---- small geometry kit: paint parts, then weld them into one mesh ----------
const M4 = G.M4 = (p = [0, 0, 0], r = [0, 0, 0], s = 1) => new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? V(...s) : V(s, s, s));
let grainN = 0;
// Each part: g shape, c and c2 colours from bottom to top, m placement, k material. The grain follows the longest side.
G.weld = (parts, kind = 0) => {
  const P = [], N = [], K = [], T = [], Q = [];
  for (let { g, c, m, c2, flat = false, shade, k = kind, uv } of parts) {
    g = g.clone(); g.computeBoundingBox(); const bb = g.boundingBox, sz = bb.getSize(V(0, 0, 0)), ax = sz.x >= sz.y && sz.x >= sz.z ? 0 : sz.y >= sz.z ? 1 : 2, off = (grainN++ * .377) % 1 * 7, u0 = g.attributes.uv && g.attributes.uv.clone(), p0 = g.attributes.position.clone(), ix = g.index;
    if (m) g.applyMatrix4(m); if (flat) { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); }
    const a = g.attributes.position, n = g.attributes.normal, col = C(c), col2 = c2 ? C(c2) : col, t = C(0), own = g.attributes.color;
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = Math.max(1e-6, g.boundingBox.max.y - y0), count = g.index ? g.index.count : a.count;
    for (let q = 0; q < count; q++) { const i = g.index ? g.index.array[q] : q, j = flat && ix ? ix.array[q] : i; P.push(a.getX(i), a.getY(i), a.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); t.copy(col).lerp(col2, (a.getY(i) - y0) / yh); if (own) t.setRGB(t.r * own.getX(i), t.g * own.getY(i), t.b * own.getZ(i)); if (shade) t.multiplyScalar(shade(a.getX(i), a.getY(i), a.getZ(i))); K.push(t.r, t.g, t.b);
      if (uv || k === 8) T.push(u0 ? u0.getX(j) : 0, u0 ? u0.getY(j) : 0); else { const e = [p0.getX(j), p0.getY(j), p0.getZ(j)], l = e[ax], o1 = e[(ax + 1) % 3], o2 = e[(ax + 2) % 3]; T.push(l + off, o1 * 1.0 + o2 * .8 + off * .31); } Q.push(k); }
  }
  const b = new THREE.BufferGeometry(), f = (n, d, s) => b.setAttribute(n, new THREE.Float32BufferAttribute(d, s)); f('position', P, 3); f('normal', N, 3); f('color', K, 3); f('uv', T, 2); f('k', Q, 1); return b;
};
G.setKind = (g, k) => { g.setAttribute('k', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1)); return g; };

// A smooth skin around any distance function: used for hands and boulders.
G.skin = (sdf, lo, hi, n) => {
  const s = [0, 1, 2].map(i => (hi[i] - lo[i]) / n), N = n + 1, F = new Float32Array(N * N * N), at = (i, j, k) => (k * N + j) * N + i, id = new Int32Array(n * n * n).fill(-1), P = [], Nn = [], I = [];
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) F[at(i, j, k)] = sdf(lo[0] + i * s[0], lo[1] + j * s[1], lo[2] + k * s[2]);
  const cid = (i, j, k) => id[(k * n + j) * n + i];
  for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0, c = 0; const v = []; for (let q = 0; q < 8; q++) v.push(F[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]); for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) { const u = v[a], w = v[a | b]; if (u < 0 !== w < 0) { const t = u / (u - w); x += (a & 1) + (b === 1 ? t : 0); y += (a >> 1 & 1) + (b === 2 ? t : 0); z += (a >> 2) + (b === 4 ? t : 0); c++; } } if (c) { id[(k * n + j) * n + i] = P.length / 3; const p = [lo[0] + (i + x / c) * s[0], lo[1] + (j + y / c) * s[1], lo[2] + (k + z / c) * s[2]], e = s[0] * .5, g = V(sdf(p[0] + e, p[1], p[2]) - sdf(p[0] - e, p[1], p[2]), sdf(p[0], p[1] + e, p[2]) - sdf(p[0], p[1] - e, p[2]), sdf(p[0], p[1], p[2] + e) - sdf(p[0], p[1], p[2] - e)).normalize(); P.push(...p); Nn.push(g.x, g.y, g.z); } }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < n; k++) for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) { const o = F[at(i, j, k)] < 0; if (o !== F[at(i + 1, j, k)] < 0) quad(cid(i, j - 1, k - 1), cid(i, j, k - 1), cid(i, j, k), cid(i, j - 1, k), o); if (o !== F[at(i, j + 1, k)] < 0) quad(cid(i - 1, j, k - 1), cid(i - 1, j, k), cid(i, j, k), cid(i, j, k - 1), o); if (o !== F[at(i, j, k + 1)] < 0) quad(cid(i - 1, j - 1, k), cid(i, j - 1, k), cid(i, j, k), cid(i - 1, j, k), o); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setIndex(I); return g;
};
// Distance to a capsule from a to b with radii ra and rb, and a soft union.
G.capsule = (a, b, ra, rb = ra) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; return (x, y, z) => { const t = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l), p = x - a[0] - d[0] * t, q = y - a[1] - d[1] * t, r = z - a[2] - d[2] * t; return Math.sqrt(p * p + q * q + r * r) - ra - (rb - ra) * t; }; };
G.smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };
// An arm: a hand closed round a shaft, bending at the wrist toward the elbow. side -1 is the left hand, 1 the right.
{ let base; const v = () => V(), Z = v(), Y = v(), X = v(), E = v(), W = v(), A0 = v(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), T = new THREE.Matrix4();
  G.handGeo = side => {
    if (!base) { const h = G.HAND, s = atob(h.data), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const n = h.n, q = new Uint16Array(u.buffer, 0, n * 3), P = new Float32Array(n * 3), K = new Float32Array(n * 3), U = new Float32Array(n * 2), k = new Float32Array(n); for (let i = 0; i < n * 3; i++) { P[i] = h.lo[i % 3] + q[i] / 65535 * (h.hi[i % 3] - h.lo[i % 3]); K[i] = u[n * 8 + i] / 255; } for (let i = 0; i < n * 2; i++) U[i] = u[n * 6 + i] / 255; for (let i = 0; i < n; i++) k[i] = u[n * 11 + i]; const at = n * 12; base = { P, K, U, k, I: new Uint16Array(u.buffer, at, h.t * 3) }; h.data = ''; }
    const g = new THREE.BufferGeometry(), P = base.P.slice(), I = base.I.slice(); if (side > 0) { for (let i = 2; i < P.length; i += 3) P[i] = -P[i]; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } }
    for (const [n, d, s] of [['position', P, 3], ['color', base.K, 3], ['uv', base.U, 2], ['k', base.k, 1]]) g.setAttribute(n, new THREE.BufferAttribute(d, s)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); return g;
  };
  G.makeArm = (side, size = 1) => { const uArm = { value: new THREE.Matrix4() }, a = new THREE.Mesh(G.handGeo(side), G.mat({ side: THREE.DoubleSide, defines: { ARM: 1 }, uniforms: { uArm } })); a.frustumCulled = false; a.scale.setScalar(size); a.userData = { side, uArm, size }; return a; };
  // p: where the shaft is held, t: along the shaft on the thumb's side, elbow: where the forearm comes from (all in the world), k: 0 to 1, how fast to follow
  G.poseArm = (a, p, t, elbow, k = 1) => {
    const { side, uArm, size } = a.userData, H = G.HAND; Z.copy(t).multiplyScalar(side).normalize(); E.copy(elbow).sub(p); Y.copy(E).addScaledVector(Z, -E.dot(Z)).normalize(); X.crossVectors(Y, Z); m.makeBasis(X, Y, Z); q.setFromRotationMatrix(m); a.quaternion.slerp(q, k); a.position.copy(p);
    A0.set(H.axis[0], H.axis[1], -side * H.axis[2]); W.set(H.wrist[0], H.wrist[1], -side * H.wrist[2]); q.copy(a.quaternion).invert(); E.applyQuaternion(q).divideScalar(size).sub(W).normalize(); const an = A0.angleTo(E), mx = .72; if (an > mx) E.lerpVectors(A0, E, Math.sin(mx) / (Math.sin(mx) + Math.sin(Math.max(.01, an - mx)))).normalize();
    q.setFromUnitVectors(A0, E); uArm.value.makeRotationFromQuaternion(q); T.makeTranslation(-W.x, -W.y, -W.z); uArm.value.multiply(T); uArm.value.premultiply(T.makeTranslation(W.x, W.y, W.z));
  };
}

// ---- plants ------------------------------------------------------------------------
// uv of one drawing in the atlas; s runs right and t runs up
const cellUv = (i, s, t) => [(i % 4 + .004 + s * .992) / 4, ((i >> 2) + 1 - (.004 + t * .992)) / 2];
const card = (i, w, h, seg = 1, bend = null) => { const g = new THREE.PlaneGeometry(w, h, seg, seg > 1 && bend ? 2 : 1), p = g.attributes.position, u = g.attributes.uv; for (let q = 0; q < p.count; q++) { const [a, b] = cellUv(i, u.getX(q), u.getY(q)); if (bend) { const r = bend(u.getX(q), u.getY(q) * 2 - 1); p.setXYZ(q, ...r); } u.setXY(q, a, b); } if (bend) g.computeVertexNormals(); return g; };
// Give a card soft round light: its normals point away from the middle of the crown, and it is darker inside.
const round = (g, c, r, dark = .45) => { const p = g.attributes.position, n = g.attributes.normal, K = new Float32Array(p.count * 3), v = V(0, 0, 0); let mx = 0, my = 0, mz = 0; for (let i = 0; i < p.count; i++) { mx += p.getX(i); my += p.getY(i); mz += p.getZ(i); } mx /= p.count; my /= p.count; mz /= p.count; const o = clamp(Math.hypot(mx - c[0], my - c[1], mz - c[2]) / r), l = lerp(dark, 1.08, smooth(.25, 1, o)) * lerp(.72, 1.1, clamp((my - c[1]) / r * .5 + .5)); for (let i = 0; i < p.count; i++) { v.set(p.getX(i) - c[0], (p.getY(i) - c[1]) * 1.15 + r * .22, p.getZ(i) - c[2]).normalize(); n.setXYZ(i, v.x, v.y, v.z); K.fill(l, i * 3, i * 3 + 3); } g.setAttribute('color', new THREE.BufferAttribute(K, 3)); return g; };
const tube = (pts, r0, r1, c, c2, n = 6, k = 5) => pts.slice(1).map((b, i) => { const a = pts[i], A = V(...a), B = V(...b), D = B.clone().sub(A), l = D.length(), f = i / (pts.length - 1), f2 = (i + 1) / (pts.length - 1); return { g: new THREE.CylinderGeometry(lerp(r0, r1, f2), lerp(r0, r1, f), l * 1.04, n, 1, true), c, c2, k, m: new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), D.normalize()), V(1, 1, 1)) }; });
G.tube = tube; G.card = card; G.round = round;
G.makePlants = () => {
  const r = G.rng(21), R = (a, b) => a + r() * (b - a), kinds = {};
  const crown = (blobs, per, size, c, c2, cell = 0) => { let y0 = 1e9, y1 = -1e9; for (const b of blobs) { y0 = Math.min(y0, b[1] - b[3]); y1 = Math.max(y1, b[1] + b[3]); } const mid = [0, 0, 0]; blobs.forEach(b => { mid[0] += b[0] / blobs.length; mid[2] += b[2] / blobs.length; }); mid[1] = lerp(y0, y1, .4); const rad = (y1 - y0) * .62; return blobs.flatMap(([x, y, z, q]) => Array.from({ length: per }, (_, i) => { const a = R(0, 6.28), u = R(-.75, 1), s = Math.sqrt(1 - u * u), d = q * R(.62, 1), g = card(cell, size * R(.85, 1.2), size * R(.85, 1.2)); g.applyMatrix4(M4([x + Math.cos(a) * s * d, y + u * d * .8, z + Math.sin(a) * s * d], [R(-1.1, 1.1), R(0, 6.28), R(0, 6.28)])); return { g: round(g, mid, rad), c, c2, k: 8 }; })); };
  const bk = '#75614c', bk2 = '#8c7a63';
  const tree = (h, blobs, per, size, c, c2, lean = .2) => { const top = [lean, h, lean * .4]; return G.weld([...tube([[0, -.4, 0], [lean * .15, h * .35, 0], [lean * .7, h * .7, .05], top], .27, .13, bk, bk2, 7), ...blobs.slice(0, 6).flatMap(b => tube([[lean * .6, h * .66, 0], [(b[0] + lean) * .55, (b[1] + h * .8) * .5, b[2] * .5], [b[0], b[1], b[2]]], .1, .035, bk, bk2, 4)), ...crown(blobs, per, size, c, c2)]); };
  kinds.broad = tree(2.9, [[0, 4.1, 0, 1.3], [1.35, 3.4, .4, 1.05], [-1.25, 3.5, -.5, 1.1], [.2, 3.3, 1.25, 1], [-.1, 3.4, -1.3, 1], [.3, 4.9, -.2, .95]], 11, 1.55, '#445629', '#6f7f3c');
  kinds.tall = tree(5.2, [[0, 6.5, 0, 1.3], [1.6, 5.9, .5, 1.05], [-1.6, 6, -.5, 1.1], [.3, 5.8, 1.5, 1], [-.4, 5.9, -1.5, 1], [.8, 7, -.3, .9]], 10, 1.65, '#42582c', '#74863f', .4);
  kinds.pine = G.weld([...tube([[0, -.3, 0], [.05, 2.6, 0], [0, 6.2, 0]], .2, .04, '#6b5240', '#8a6a50', 6), ...Array.from({ length: 46 }, (_, i) => { const f = i / 46, y = 1.7 + f * 4.6, l = lerp(2.5, .75, Math.pow(f, .9)) * R(.8, 1.15), a = i * 2.4 + R(-.3, .3), g = card(1, l, l * .8, 1); g.translate(l * .47, 0, 0); g.applyMatrix4(M4([0, y, 0], [i % 2 ? 1.25 : .5, 0, 0])); g.applyMatrix4(M4([0, 0, 0], [0, a, 0])); const q = g.attributes.position; for (let j = 0; j < q.count; j++) { const e = Math.hypot(q.getX(j), q.getZ(j)); q.setY(j, q.getY(j) - e * e * .07 + e * .1); } return { g: round(g, [0, y - .5, 0], 1.7, .5), c: '#33492d', c2: '#5f7440', k: 8 }; })]);
  const palm = (h, lean, nf) => { const at = f => [lean * f * f, h * f, 0], top = at(1); return G.weld([...tube(Array.from({ length: 8 }, (_, i) => at(i / 7)), .17, .095, '#8a7a66', '#a3927b', 7), ...Array.from({ length: nf }, (_, i) => { const f = i / nf, el = lerp(1.15, -.75, f), len = R(2.5, 3.1), w = .92, g = card(2, 1, 1, 6, (u, v) => { const an = el - u * u * lerp(1.15, .7, f), x = u * len * Math.cos(el - u * .55 * (1.2 - f * .5)), y = u * len * Math.sin(an) * .82; return [x, y - Math.abs(v) * .16 * Math.sin(Math.PI * Math.min(1, u + .1)), v * w * .5]; }); g.applyMatrix4(M4(top, [0, i * 2.4 + .3, 0])); return { g: round(g, [top[0], top[1] - 1.2, 0], 2.3, .7), c: '#50652b', c2: '#8a9a44', k: 8 }; }), ...[0, 1, 2, 3].map(a => ({ g: new THREE.SphereGeometry(.14, 7, 6), c: '#6d6a34', c2: '#8f7a3a', k: 7, m: M4([top[0] + Math.cos(a * 1.7) * .22, top[1] - .2, Math.sin(a * 1.7) * .22]) }))]); };
  kinds.palm = palm(6.1, 1.5, 17);
  kinds.bamboo = G.weld(Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, q = .18 + .085 * i, h = 6.6 - q * 1.3, ln = .6 + q * 1.1, x = Math.cos(a) * q, z = Math.sin(a) * q, at = f => [x + Math.cos(a) * ln * f * f, h * f * (1 - .1 * f * f), z + Math.sin(a) * ln * f * f]; return [...tube([0, .3, .6, .85, 1].map(at), .05, .014, '#7d7b3c', '#9a9a52', 5, 7), ...[.42, .6, .75, .88, 1].map((t, j) => { const g = card(3, 1.5, 1.5), p = at(t); g.applyMatrix4(M4([p[0], p[1] - .25, p[2]], [R(-.35, .35), a + j * 1.9, R(-.3, .3)])); return { g: round(g, [0, h * .55, 0], 2.6, .75), c: '#55662c', c2: '#838f42', k: 8 }; })]; }).flat());
  kinds.bush = G.weld([...crown([[0, .42, 0, .6], [.6, .3, .25, .42], [-.55, .3, .15, .45]], 7, .95, '#405426', '#69793a'), ...[0, 1, 2, 3].map(i => { const g = card(7, 1.3, .95); g.translate(0, .42, 0); g.applyMatrix4(M4([Math.cos(i * 1.6) * .5, 0, Math.sin(i * 1.6) * .5], [.2, i * 1.6, 0])); return { g: round(g, [0, -.2, 0], 1.2, .8), c: '#4f632c', c2: '#7f9042', k: 8 }; })]);
  const tuft = (cell, w, h, n) => G.weld(Array.from({ length: n }, (_, i) => { const g = card(cell, w, h, 1), g2 = new THREE.PlaneGeometry(w, h, 1, 2), u = g2.attributes.uv; for (let q = 0; q < u.count; q++) { const e = cellUv(cell, u.getX(q), u.getY(q)); u.setXY(q, e[0], e[1]); } g.dispose(); g2.translate(0, h / 2 - .03, 0); g2.applyMatrix4(M4([0, 0, 0], [0, i / n * Math.PI + .3, 0])); const nn = g2.attributes.normal; for (let q = 0; q < nn.count; q++) nn.setXYZ(q, nn.getX(q) * .35, .9, nn.getZ(q) * .35); return { g: g2, c: '#4a5628', c2: '#80854a', k: 8 }; }));
  kinds.grass = tuft(4, 1.15, .95, 2); kinds.plume = tuft(5, 1.5, 2.15, 3); kinds.fern = tuft(7, 1.3, .8, 3);
  { const g = new THREE.PlaneGeometry(1, 1, 1, 1), u = g.attributes.uv, n = g.attributes.normal; g.translate(0, .5, 0); for (let q = 0; q < 4; q++) { const a = u.getX(q), b = u.getY(q); n.setXYZ(q, (a - .5) * 1.5, b * 1.5 - .4, .75); u.setXY(q, ...cellUv(6, a, b)); } kinds.far = G.weld([{ g, c: '#42532b', c2: '#6b7a3d', k: 8 }]); }
  return kinds;
};

// ---- shadows ------------------------------------------------------------------------
// The sun's view of the scenery (layer 2), drawn again only when the sun or the angler has moved.
G.makeShadows = (R, scene) => {
  let rt = null, half = 46; const cam = new THREE.OrthographicCamera(-half, half, half, -half, 1, 260), last = V(9, 9, 9), at = V(1e9, 0, 0), c = V(0, 0, 0), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); let wait = 0; cam.layers.set(2);
  G.shadowSize = n => { if (rt && rt.width === n) return; if (rt) { rt.depthTexture.dispose(); rt.dispose(); } rt = null; U.uShOn.value = n ? 1 : 0; if (!n) { U.uSh.value = blank; return; } rt = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); rt.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.NearestFilter; U.uShPx.value = n; at.x = 1e9; };
  G.shadowDirty = () => { at.x = 1e9; };
  G.drawShadows = dt => {
    if (!rt) return; wait -= dt; const e = U.uCam.value, K = U.uKey.value; if (last.distanceTo(K) < .004 && Math.hypot(at.x - e.x, at.z - e.z) < 7 || wait > 0 && at.x < 1e8) return; wait = .22; last.copy(K); at.set(e.x, 0, e.z);
    c.set(Math.round(e.x / 4) * 4, 0, Math.round(e.z / 4) * 4 - 24); cam.position.copy(c).addScaledVector(K, 120); cam.up.set(0, 1, 0); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); U.uShM.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    U.uSh.value = blank; U.uPass.value = 1; R.setRenderTarget(rt); R.clear(); R.render(scene, cam); R.setRenderTarget(null); U.uPass.value = 0; U.uSh.value = rt.depthTexture;
  };
};
}
