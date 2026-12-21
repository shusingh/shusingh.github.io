import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DynamicDrawUsage,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three';

import { MOTION } from './config';

const VERT = /* glsl */ `
attribute vec3 aColorA;
attribute vec3 aColorB;
attribute float aSizeA;
attribute float aSizeB;
attribute float aOrder;
attribute float aSeed;
attribute float aAlpha;
uniform float uTime;
uniform float uMix;
uniform float uScale;
uniform float uDepthRef;
uniform vec2 uViewport;
uniform float uEdge;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec3 p = position;
  float ph = aSeed * 6.2831853;
  // A sub-pixel shimmer so even resting grains are never quite still.
  p.xy += 0.0015 * vec2(sin(uTime * 1.7 + ph * 3.1), cos(uTime * 1.3 + ph * 2.3));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float m = smoothstep(aOrder * 0.55, aOrder * 0.55 + 0.45, uMix);
  vec3 col = mix(aColorA, aColorB, m);
  float depth = -mv.z;
  // Grains nearer the viewer are a touch brighter, farther ones sink into the water.
  float near = clamp((uDepthRef - depth) * 1.8, -1.0, 1.0);
  col *= 1.0 + 0.14 * near;
  // Fade toward every edge of the canvas, so loose grains thin out instead of meeting a hard line.
  vec2 ndc = gl_Position.xy / gl_Position.w;
  vec2 fromEdge = (1.0 - abs(ndc)) * 0.5 * uViewport;
  float edge = smoothstep(0.0, uEdge, min(fromEdge.x, fromEdge.y));
  vColor = col;
  vAlpha = aAlpha * edge * (0.9 + 0.1 * sin(uTime * (0.7 + aSeed * 1.9) + ph * 5.0)) * (1.0 + 0.1 * near);
  gl_PointSize = max(1.0, mix(aSizeA, aSizeB, m) * uScale / depth);
}`;

const FRAG = /* glsl */ `
uniform float uCover;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c);
  if (d > 0.25) discard;
  float a = vAlpha * (1.0 - smoothstep(0.1, 0.25, d));
  // Premultiplied output; covering less than the grain's own light lets dense areas glow.
  gl_FragColor = vec4(vColor * a, a * uCover);
}`;

export interface Camera {
  distance: number;
  halfW: number;
  halfH: number;
}

export class GLRenderer {
  readonly renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(30, 1, 0.1, 30);
  private geometry: BufferGeometry | null = null;
  private material: ShaderMaterial;
  private points: Points | null = null;
  private attrs: Record<string, BufferAttribute> = {};
  cam: Camera = { distance: 4, halfW: 1, halfH: 1 };

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.material = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      uniforms: {
        uTime: { value: 0 },
        uMix: { value: 0 },
        uScale: { value: 1 },
        uDepthRef: { value: 4 },
        uCover: { value: 0.55 },
        uViewport: { value: [1, 1] },
        uEdge: { value: 90 },
      },
    });
  }

  /**
   * (Re)creates buffers for n grains. Position and opacity are backed by the engine's own arrays,
   * so each frame uploads them without copying.
   */
  allocate(n: number, seed: Float32Array, pos: Float32Array, alpha: Float32Array) {
    if (this.points) this.scene.remove(this.points);
    this.geometry?.dispose();
    const g = new BufferGeometry();
    const add = (name: string, size: number, data: Float32Array, dynamic = false) => {
      const a = new BufferAttribute(data, size);
      if (dynamic) a.setUsage(DynamicDrawUsage);
      g.setAttribute(name, a);
      this.attrs[name] = a;
    };
    add('position', 3, pos, true);
    add('aAlpha', 1, alpha, true);
    add('aColorA', 3, new Float32Array(n * 3));
    add('aColorB', 3, new Float32Array(n * 3));
    add('aSizeA', 1, new Float32Array(n));
    add('aSizeB', 1, new Float32Array(n));
    add('aOrder', 1, new Float32Array(n));
    add('aSeed', 1, seed);
    this.geometry = g;
    this.points = new Points(g, this.material);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  }

  setLook(colorA: Float32Array, colorB: Float32Array, sizeA: Float32Array, sizeB: Float32Array, order: Float32Array) {
    const set = (name: string, src: Float32Array) => {
      (this.attrs[name].array as Float32Array).set(src.subarray(0, this.attrs[name].array.length));
      this.attrs[name].needsUpdate = true;
    };
    set('aColorA', colorA);
    set('aColorB', colorB);
    set('aSizeA', sizeA);
    set('aSizeB', sizeB);
    set('aOrder', order);
  }

  private view = { w: 1, h: 1, dpr: 1, grainPx: 1, extent: 1 };

  resize(w: number, h: number, dpr: number, extent: number, grainPx: number) {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.view = { w, h, dpr, grainPx, extent: -1 };
    this.material.uniforms.uViewport.value = [w * dpr, h * dpr];
    // The fade never takes more than a fifth of a short side, so small canvases keep their form.
    this.material.uniforms.uEdge.value = Math.min(MOTION.edgeFadePx, Math.min(w, h) * 0.2) * dpr;
    this.setExtent(extent);
  }

  /** Fits `extent` units of form space into the shorter side of the canvas. */
  setExtent(extent: number) {
    if (Math.abs(extent - this.view.extent) < 1e-5) return;
    const { w, h, dpr, grainPx } = this.view;
    this.view.extent = extent;
    const aspect = w / Math.max(1, h);
    const tanHalf = Math.tan((this.camera.fov * Math.PI) / 360);
    const halfH = aspect >= 1 ? extent : extent / aspect;
    const distance = halfH / tanHalf;
    this.camera.aspect = aspect;
    this.camera.near = distance * 0.3;
    this.camera.far = distance * 3;
    this.camera.updateProjectionMatrix();
    this.cam = { distance, halfH, halfW: halfH * aspect };
    this.material.uniforms.uScale.value = grainPx * dpr * distance;
    this.material.uniforms.uDepthRef.value = distance;
    this.sway(0, 0);
  }

  /** A slow sway of the camera, so the depth of each form reads without any input. */
  sway(yaw: number, pitch: number) {
    const d = this.cam.distance;
    this.camera.position.set(Math.sin(yaw) * d, Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d);
    this.camera.lookAt(0, 0, 0);
  }

  render(_pos: Float32Array, _alpha: Float32Array, n: number, time: number, mix: number) {
    if (!this.geometry) return;
    const p = this.attrs.position;
    const a = this.attrs.aAlpha;
    p.clearUpdateRanges();
    p.addUpdateRange(0, n * 3);
    p.needsUpdate = true;
    a.clearUpdateRanges();
    a.addUpdateRange(0, n);
    a.needsUpdate = true;
    this.geometry.setDrawRange(0, n);
    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uMix.value = mix;
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.geometry?.dispose();
    this.material.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
