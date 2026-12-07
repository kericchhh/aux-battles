import {
  Color,
  RawShaderMaterial,
  Vector2,
  type Texture,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three'
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js'

import { LOOK } from './look'

const VERTEX = `
precision highp float;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
attribute vec3 position;
attribute vec2 uv;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const FRAGMENT = `
precision highp float;
uniform sampler2D tDiffuse;
uniform vec3 uRoom;
uniform vec2 uTexel;
uniform float uBlur;
uniform float uGrain;
uniform float uVignette;
uniform float uSaturation;
uniform float uContrast;
#include <tonemapping_pars_fragment>
#include <colorspace_pars_fragment>
varying vec2 vUv;
float grain(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec3 develop(vec3 linear) {
  vec3 color = sRGBTransferOETF(vec4(AgXToneMapping(linear), 1.0)).rgb;
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = mix(vec3(luma), color, uSaturation);
  return clamp((color - 0.5) * uContrast + 0.5, 0.0, 1.0);
}
void main() {
  vec3 scene = texture2D(tDiffuse, vUv).rgb;
  float blur = uBlur * smoothstep(0.14, 0.5, abs(vUv.y - 0.5));
  if (blur > 0.35) {
    vec3 sum = scene;
    for (int i = 0; i < 12; i++) {
      float r = sqrt((float(i) + 0.5) / 12.0) * blur;
      float a = float(i) * 2.39996;
      sum += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * uTexel).rgb;
    }
    scene = sum / 13.0;
  }
  vec3 color = develop(scene);
  float edge = length((vUv - 0.5) * 2.0);
  color = mix(color, develop(uRoom), uVignette * smoothstep(0.6, 1.6, edge));
  color += (grain(gl_FragCoord.xy) - 0.5) * uGrain;
  gl_FragColor = vec4(color, 1.0);
}`

export class FinishPass extends Pass {
  readonly uniforms = {
    tDiffuse: { value: null as Texture | null },
    toneMappingExposure: { value: LOOK.exposure as number },
    uRoom: { value: new Color().setRGB(...LOOK.room) },
    uTexel: { value: new Vector2(1, 1) },
    uBlur: { value: 0 },
    uGrain: { value: LOOK.finish.grain as number },
    uVignette: { value: LOOK.finish.vignette as number },
    uSaturation: { value: LOOK.finish.saturation as number },
    uContrast: { value: LOOK.finish.contrast as number },
  }

  readonly material = new RawShaderMaterial({
    uniforms: this.uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  })

  readonly quad = new FullScreenQuad(this.material)

  focus = true

  setSize(width: number, height: number) {
    this.uniforms.uTexel.value.set(1 / width, 1 / height)
    this.uniforms.uBlur.value = this.focus ? LOOK.finish.dof * height : 0
  }

  render(renderer: WebGLRenderer, _writeBuffer: WebGLRenderTarget, readBuffer: WebGLRenderTarget) {
    this.uniforms.tDiffuse.value = readBuffer.texture
    renderer.setRenderTarget(null)
    this.quad.render(renderer)
  }

  dispose() {
    this.material.dispose()
    this.quad.dispose()
  }
}
