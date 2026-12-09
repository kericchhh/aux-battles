import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  DirectionalLight,
  DoubleSide,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  SpotLight,
  type Material,
  type WebGLRenderer,
} from 'three'

import { OVERLAY_LAYER, seeded } from './geometry'
import { LOOK } from './look'
import { drawSoftDot, type Paint } from './textures'

const BEAM_VERTEX = `
varying float vDepth;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  vDepth = position.z;
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vView = normalize(-view.xyz);
  gl_Position = projectionMatrix * view;
}`

const BEAM_FRAGMENT = `
uniform vec3 uColor;
uniform float uOpacity;
varying float vDepth;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  float facing = abs(dot(normalize(vNormal), normalize(vView)));
  float alpha = uOpacity * pow(facing, 2.6) * smoothstep(0.0, 0.3, vDepth) * (1.0 - 0.75 * vDepth);
  gl_FragColor = vec4(uColor, alpha);
}`

export function studioEnvironment(renderer: WebGLRenderer) {
  const studio = new Scene()
  const shell = new Mesh(
    new BoxGeometry(34, 18, 34),
    new MeshBasicMaterial({ color: LOOK.studio.walls, side: BackSide }),
  )
  shell.position.y = 6
  studio.add(shell)
  for (const box of LOOK.studio.boxes) {
    const panel = new Mesh(
      new PlaneGeometry(...box.size),
      new MeshBasicMaterial({
        color: new Color(box.color).multiplyScalar(box.power),
        side: DoubleSide,
      }),
    )
    panel.position.fromArray(box.at)
    panel.lookAt(0, 0.6, 0)
    studio.add(panel)
  }
  const pmrem = new PMREMGenerator(renderer)
  const target = pmrem.fromScene(studio, 0.05)
  pmrem.dispose()
  studio.traverse((object) => {
    if (!(object instanceof Mesh)) return
    object.geometry.dispose()
    ;(object.material as Material).dispose()
  })
  return target
}

export function addLights(scene: Scene, shadowSize: number) {
  const { key, rim, fill } = LOOK
  const keyLight = new SpotLight(key.color, key.intensity, 0, key.angle, key.penumbra, 2)
  keyLight.position.fromArray(key.at)
  keyLight.target.position.fromArray(key.aim)
  keyLight.castShadow = true
  const { shadow } = keyLight
  shadow.mapSize.set(shadowSize, shadowSize)
  shadow.camera.near = 4
  shadow.camera.far = 22
  shadow.bias = key.bias
  shadow.normalBias = key.normalBias
  shadow.radius = key.radius
  const rimLight = new DirectionalLight(rim.color, rim.intensity)
  rimLight.position.fromArray(rim.at)
  scene.add(
    keyLight,
    keyLight.target,
    rimLight,
    new HemisphereLight(fill.sky, fill.ground, fill.intensity),
  )
  return keyLight
}

export function buildSpotlight(scene: Scene, paint: Paint) {
  const spot = new SpotLight(
    LOOK.spot.color,
    LOOK.spot.intensity,
    0,
    LOOK.spot.angle,
    LOOK.spot.penumbra,
    2,
  )
  scene.add(spot, spot.target)
  const beamOpacity = { value: LOOK.haze.opacity as number }
  const beam = new Mesh(
    new ConeGeometry(1, 1, 48, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      uniforms: { uColor: { value: new Color(LOOK.haze.color) }, uOpacity: beamOpacity },
      vertexShader: BEAM_VERTEX,
      fragmentShader: BEAM_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
    }),
  )
  beam.layers.set(OVERLAY_LAYER)
  scene.add(beam)

  const random = seeded(5)
  const motes = new Float32Array(120 * 3)
  for (let i = 0; i < motes.length; i += 3) {
    const depth = 0.15 + Math.sqrt(random()) * 0.82
    const angle = random() * Math.PI * 2
    const radius = Math.sqrt(random()) * 0.85 * depth
    motes.set([Math.cos(angle) * radius, Math.sin(angle) * radius, depth], i)
  }
  const dust = new Points(
    new BufferGeometry().setAttribute('position', new BufferAttribute(motes, 3)),
    new PointsMaterial({
      color: new Color(LOOK.dust.color).multiplyScalar(LOOK.dust.gain),
      size: LOOK.dust.size,
      map: paint(64, 64, (g) =>
        drawSoftDot(g, 64, [
          [0, 'rgb(255 255 255 / 1)'],
          [0.4, 'rgb(255 255 255 / 0.5)'],
          [1, 'rgb(255 255 255 / 0)'],
        ]),
      ),
      transparent: true,
      opacity: LOOK.dust.opacity,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  )
  dust.layers.set(OVERLAY_LAYER)
  beam.add(dust)

  return { spot, beam, beamOpacity, dust }
}
