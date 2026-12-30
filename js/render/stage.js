import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { $ } from '../utils.js';

export const renderer = new THREE.WebGLRenderer({
  canvas: $('view'),
  antialias: false,
  powerPreference: 'high-performance',
});
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
export const scene = new THREE.Scene();
scene.background = new THREE.Color('#0b060e');
export const camera = new THREE.PerspectiveCamera(30, 1, 1, 90);
export const environment = new THREE.PMREMGenerator(renderer).fromScene(
  new RoomEnvironment(),
  0.04,
).texture;
export const composer = new EffectComposer(
  renderer,
  new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }),
);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.55, 0.65, 0.82);
composer.addPass(bloom);
composer.addPass(new OutputPass());
export const grade = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    t: { value: 0 },
    hurt: { value: 0 },
    flare: { value: 0 },
    asp: { value: 1 },
  },
  vertexShader:
    'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float t,hurt,flare,asp;varying vec2 v;
    void main(){vec2 q=v-.5;float d=dot(q,q);vec2 ab=q*d*(.006+hurt*.05);
    vec3 c=vec3(texture2D(tDiffuse,v+ab).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-ab).b);
    c*=1.-smoothstep(.16,.62,d)*.75;c=mix(c,c*vec3(1.25,.5,.45),hurt*.7);c=mix(c,c*vec3(1.12,1.04,.88)+vec3(.02,.012,0.),flare);
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+t)*43758.5453)-.5)*.018;gl_FragColor=vec4(c,1.);}`,
});
composer.addPass(grade);

export const hemi = new THREE.HemisphereLight('#b9a8d8', '#3a2530', 0.7),
  keyLight = new THREE.DirectionalLight('#cfd8ff', 1.1),
  lampLight = new THREE.PointLight('#ffc890', 5, 9, 1.2);
keyLight.position.set(-4, 8, 9);
scene.add(hemi, keyLight, lampLight);
