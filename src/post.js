import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
const FINAL = {
  uniforms: { tDiffuse: { value: null }, flash: { value: 0 }, fade: { value: 1 }, vig: { value: 1.1 }, grain: { value: .03 }, time: { value: 0 }, flashCol: { value: new THREE.Color(1, .93, .75) }, flashK: { value: 2.4 }, res: { value: new THREE.Vector2(1080, 1920) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float flash,fade,vig,grain,time; uniform vec3 flashCol; uniform float flashK; uniform vec2 res; varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){ vec4 c=texture2D(tDiffuse,vUv); vec2 d=vUv-.5; c.rgb*=1.-dot(d,d)*vig;
    float r=length(d*vec2(1.,1.7)); c.rgb=mix(c.rgb,flashCol*flashK,flash*(1.-.5*smoothstep(0.,.9,r)));
    c.rgb+=(h(vUv*res+fract(time)*37.)-.5)*grain; c.rgb*=fade; gl_FragColor=c; }`,
};
export function makePost(renderer, scene, camera, W, H) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt); composer.setSize(W, H);
  const rp = new RenderPass(scene, camera); composer.addPass(rp);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), .42, .55, 1.5); composer.addPass(bloom);
  const fin = new ShaderPass(FINAL); fin.uniforms.res.value.set(W, H); composer.addPass(fin);
  composer.addPass(new OutputPass());
  return { composer, bloom, fin, rp, setSize(w, h) { composer.setSize(w, h); fin.uniforms.res.value.set(w, h); } };
}
