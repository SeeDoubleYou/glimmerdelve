import * as THREE from 'three';
import { COLS, ROWS } from '../levels.js';
import { scene } from './stage.js';
import { clamp, lerp, worldX, worldY } from '../utils.js';

const MASK_RES = 16,
  MASK_W = (COLS + 2) * MASK_RES,
  MASK_H = (ROWS + 2) * MASK_RES; // one cell of margin on every side
export const maskData = new Uint8Array(MASK_W * MASK_H * 4);
const maskTex = new THREE.DataTexture(maskData, MASK_W, MASK_H);
maskTex.minFilter = maskTex.magFilter = THREE.LinearFilter;

export function stamp(x, y, rad, val = 1, ch = 0, soft = 0.1) {
  // world position, radius in cells
  const px = (x + COLS / 2 + 1) * MASK_RES,
    py = (y + ROWS / 2 + 1) * MASK_RES,
    R = (rad + soft) * MASK_RES;
  for (let j = Math.max(0, (py - R) | 0); j <= Math.min(MASK_H - 1, py + R); j++)
    for (let i = Math.max(0, (px - R) | 0); i <= Math.min(MASK_W - 1, px + R); i++) {
      const d = Math.hypot(i + 0.5 - px, j + 0.5 - py) / MASK_RES,
        v = clamp((rad + soft - d) / (2 * soft), 0, 1) * val * 255,
        k = (j * MASK_W + i) * 4 + ch;
      if (v > maskData[k]) maskData[k] = v;
    }
  maskTex.needsUpdate = true;
}
export const glowCanvas = document.createElement('canvas');
glowCanvas.width = (COLS + 2) * 10;
glowCanvas.height = (ROWS + 2) * 10;
export const glowCtx = glowCanvas.getContext('2d'),
  glowTex = new THREE.CanvasTexture(glowCanvas);

function noiseTexture(N = 256) {
  // R fbm, G cell distance, B cell edge, A fine grain; tileable
  const data = new Uint8Array(N * N * 4),
    lat = (n) => Float32Array.from({ length: n * n }, Math.random),
    oct = [4, 8, 16, 32, 64].map((n) => [n, lat(n)]),
    fine = lat(N);
  const G = 14,
    pts = Array.from({ length: G * G }, () => [Math.random(), Math.random()]),
    sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let v = 0,
        a = 0.5;
      for (const [n, l] of oct) {
        const fx = (x / N) * n,
          fy = (y / N) * n,
          ix = fx | 0,
          iy = fy | 0,
          u = sm(fx - ix),
          w = sm(fy - iy),
          X = (ix + 1) % n,
          Y = (iy + 1) % n;
        v +=
          a * lerp(lerp(l[iy * n + ix], l[iy * n + X], u), lerp(l[Y * n + ix], l[Y * n + X], u), w);
        a *= 0.5;
      }
      const gx = (x / N) * G,
        gy = (y / N) * G,
        cx = gx | 0,
        cy = gy | 0;
      let d1 = 9,
        d2 = 9;
      for (let j = -1; j < 2; j++)
        for (let i = -1; i < 2; i++) {
          const p = pts[((cy + j + G) % G) * G + ((cx + i + G) % G)],
            d = Math.hypot(cx + i + p[0] - gx, cy + j + p[1] - gy);
          if (d < d1) {
            d2 = d1;
            d1 = d;
          } else if (d < d2) d2 = d;
        }
      const k = (y * N + x) * 4;
      data[k] = v * 262;
      data[k + 1] = clamp(d1, 0, 1) * 255;
      data[k + 2] = clamp((d2 - d1) * 2, 0, 1) * 255;
      data[k + 3] = fine[y * N + x] * 255;
    }
  const t = new THREE.DataTexture(data, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
export const MAX_LIGHTS = 8;
export const uniforms = {
  mask: { value: maskTex },
  glow: { value: glowTex },
  noise: { value: noiseTexture() },
  time: { value: 0 },
  hero: { value: new THREE.Vector3() },
  lamp: { value: 1 },
  lampCol: { value: new THREE.Color('#ffc890') },
  cA: { value: new THREE.Color() },
  cB: { value: new THREE.Color() },
  cD: { value: new THREE.Color() },
  amb: { value: new THREE.Color() },
  L: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4()) },
  LC: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Color(0)) },
};
const GLSL_HEIGHT = `
  uniform sampler2D mask,noise;
  vec2 muv(vec2 p){return (p+vec2(${(COLS / 2 + 1).toFixed(1)},${(ROWS / 2 + 1).toFixed(1)}))/vec2(${(COLS + 2).toFixed(1)},${(ROWS + 2).toFixed(1)});}
  vec4 carve(vec2 p){vec2 w=vec2(textureLod(noise,p*.17,0.).r-.5,textureLod(noise,p*.17+.37,0.).r-.5)*.34;vec4 m=textureLod(mask,muv(p+w),0.);m.r=smoothstep(.08,.92,m.r);return m;}
  float land(vec2 p){vec4 m=carve(p);vec4 n=textureLod(noise,p*.085,0.);vec4 k=textureLod(noise,p*.21,0.);
    float s=(n.r-.5)*.6+(textureLod(noise,p*.4,0.).r-.5)*.12+smoothstep(.36,.1,k.g)*.05*smoothstep(.6,.7,k.r);
    float b=smoothstep(.0,.5,textureLod(noise,p*.13+.3,0.).b)*.22+.02;s=mix(s,b,smoothstep(.3,.7,m.g));
    return mix(s,-1.+(k.r-.5)*.3,m.r);}`;

function axis(half, fineHalf, step) {
  // dense inside the board, coarse outside
  const a = [];
  for (let v = -half; v < -fineHalf; v += 0.5) a.push(v);
  const n = Math.round((2 * fineHalf) / step);
  for (let i = 0; i <= n; i++) a.push(-fineHalf + (i * 2 * fineHalf) / n);
  for (let v = fineHalf + 0.5; v <= half; v += 0.5) a.push(v);
  return a;
}
{
  const xs = axis(26, COLS / 2 + 0.5, 1 / 14),
    ys = axis(16, ROWS / 2 + 0.5, 1 / 14),
    pos = new Float32Array(xs.length * ys.length * 3),
    ix = [];
  ys.forEach((y, j) =>
    xs.forEach((x, i) => {
      const k = j * xs.length + i;
      pos[k * 3] = x;
      pos[k * 3 + 1] = y;
      if (i && j) ix.push(k, k - 1, k - xs.length - 1, k, k - xs.length - 1, k - xs.length);
    }),
  );
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(ix);
  const terrain = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader:
        GLSL_HEIGHT +
        `varying vec3 P;void main(){P=vec3(position.xy,land(position.xy));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
      fragmentShader:
        GLSL_HEIGHT +
        `
      uniform sampler2D glow;uniform vec3 hero,lampCol,cA,cB,cD,amb;uniform float lamp,time;uniform vec4 L[${MAX_LIGHTS}];uniform vec3 LC[${MAX_LIGHTS}];varying vec3 P;
      float shadow(vec3 a,vec3 b){float s=0.;float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5);
        for(int i=0;i<12;i++){float t=(float(i)+j)/12.;vec3 q=mix(a,b,t*t*.96+.015);float h=mix(.02,-1.,carve(q.xy).r);s=max(s,smoothstep(.0,.5,h-q.z));}return 1.-s;}
      void main(){
        vec2 p=P.xy;float h=land(p),e=.035;
        vec4 g1=texture2D(noise,p*.21),g2=texture2D(noise,p*.6),g3=texture2D(noise,p*1.7);
        vec3 N=normalize(vec3(h-land(p+vec2(e,0.)),h-land(p+vec2(0.,e)),e));
        vec2 mb=vec2(texture2D(noise,p*.6+vec2(.006,0.)).r-g2.r,texture2D(noise,p*.6+vec2(0.,.006)).r-g2.r)*3.;
        N=normalize(N-vec3(mb,0.));
        vec4 m=carve(p);float dug=m.r,rock=smoothstep(.3,.7,m.g);
        // layered soil with pebbles
        float band=sin((p.y+g1.r*1.7+texture2D(noise,p*.04).r*3.)*2.3)*.5+.5;
        vec3 c=mix(cB,cA,smoothstep(.15,.85,band*.65+g2.r*.45));
        float peb=smoothstep(.36,.2,g1.g)*smoothstep(.6,.7,g1.r);c=mix(c,mix(cA*1.7,vec3(.32,.27,.27),g2.r),peb*.6);c*=.72+g3.r*.55;
        vec3 bas=mix(cD*1.5,cB*1.2,.4)*(.45+.8*smoothstep(0.,.35,texture2D(noise,p*.13+.3).b));c=mix(c,bas,rock*(1.-dug));
        vec3 back=mix(cD*1.35,cB,.35)*(.65+g2.r*.7);float wall=smoothstep(.95,.5,dug)*smoothstep(.02,.3,dug);c=mix(c,back,dug);c=mix(c,cA*1.25,wall*.45);
        // occlusion from neighbouring height
        float ao=0.;for(int i=0;i<6;i++){float a=float(i)*1.047;ao+=clamp(dug-carve(p+vec2(cos(a),sin(a))*.24).r,0.,1.);}ao=1.-ao/6.*.9;
        vec3 q=vec3(p,h),V=normalize(cameraPosition-q);
        vec3 lit=amb*(.62+1.5*max(dot(N,normalize(vec3(-.45,.8,.4))),0.))*mix(1.,1.05,dug)*(1.08+p.y*.04);
        // lantern inside the tunnel, with marched shadows
        vec3 d=hero-q;float r=length(d);float fall=pow(max(0.,1.-r/(10.*lamp)),2.);
        if(fall>.002){float nl=max(dot(N,d/r)*.75+.25,0.);lit+=lampCol*fall*nl*2.6*shadow(q+vec3(0.,0.,.05),hero)*lamp;}
        // softer spill over the front face
        d=hero+vec3(0.,.1,1.7)-q;r=length(d);lit+=lampCol*pow(max(0.,1.-r/(5.2*lamp)),2.)*max(dot(N,d/r),0.)*.95;
        for(int i=0;i<${MAX_LIGHTS};i++){d=L[i].xyz-q;r=length(d);float f=max(0.,1.-r/max(L[i].w,.01));lit+=LC[i]*f*f*(.35+.65*max(dot(N,d/r),0.));}
        vec3 gl=texture2D(glow,muv(p)).rgb;lit+=gl*gl*(.55+dug*1.1)*(.6+.4*N.z);
        vec3 col=c*lit*ao;
        // mica flecks catch the lamp
        float sp=step(.985,g3.a)*step(.45,g2.r);col+=sp*(lit*.55)*(.5+.5*sin(time*2.+p.x*40.+p.y*27.))*(1.-dug);
        float edge=max(abs(p.x)-${(COLS / 2).toFixed(1)},abs(p.y)-${(ROWS / 2).toFixed(1)});col*=1.-smoothstep(-.1,4.5,edge)*.78;
        gl_FragColor=vec4(col,1.);
      }`,
    }),
  );
  terrain.frustumCulled = false;
  scene.add(terrain);
}

export function carveLine(c, r, nc, nr) {
  for (let i = 0; i <= 4; i++)
    stamp(lerp(worldX(c), worldX(nc), i / 4), lerp(worldY(r), worldY(nr), i / 4), 0.37);
}
