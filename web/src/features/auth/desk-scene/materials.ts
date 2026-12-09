import {
  AdditiveBlending,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  Vector2,
} from 'three'

import { BRIDGE_TEX, LOOK, PANEL_TEX } from './look'
import { drawBridge, drawPanel } from './panel-art'
import {
  drawDials,
  drawPebbleNormals,
  drawSoftDot,
  drawTapes,
  drawWood,
  type Paint,
  TAPE_ROWS,
} from './textures'

function brushedMetal(paint: Paint, width: number, height: number, art: typeof drawPanel) {
  const surface = paint(width / 2, height / 2, (g) => art(g, LOOK.inks.surface), false)
  return new MeshPhysicalMaterial({
    map: paint(width, height, (g) => art(g, LOOK.inks.color)),
    roughnessMap: surface,
    metalnessMap: surface,
  })
}

export function makeMaterials(paint: Paint) {
  const dial = new MeshBasicMaterial({ map: paint(512, 640, drawDials) })
  dial.color.setScalar(LOOK.dial.light)
  const wood = paint(512, 512, drawWood)
  wood.wrapS = RepeatWrapping
  wood.wrapT = RepeatWrapping
  wood.repeat.set(0.45, 0.9)
  const pebbles = paint(256, 256, drawPebbleNormals, false)
  pebbles.wrapS = RepeatWrapping
  pebbles.wrapT = RepeatWrapping
  pebbles.repeat.set(3, 26)
  return {
    panel: brushedMetal(paint, PANEL_TEX.width, PANEL_TEX.height, drawPanel),
    bridgePanel: brushedMetal(paint, BRIDGE_TEX.width, BRIDGE_TEX.height, drawBridge),
    chassis: new MeshStandardMaterial({ color: 0x15171b, roughness: 0.62, metalness: 0.55 }),
    cheek: new MeshPhysicalMaterial({
      map: wood,
      roughness: 0.5,
      clearcoat: 0.4,
      clearcoatRoughness: 0.45,
    }),
    leather: new MeshStandardMaterial({
      color: 0x111214,
      roughness: 0.68,
      normalMap: pebbles,
      normalScale: new Vector2(0.6, 0.6),
    }),
    knob: new MeshStandardMaterial({ color: 0x101215, roughness: 0.6 }),
    knobCap: new MeshPhysicalMaterial({
      roughness: 0.55,
      clearcoat: 0.2,
      clearcoatRoughness: 0.6,
    }),
    print: new MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.45 }),
    steel: new MeshStandardMaterial({ color: 0x80868e, roughness: 0.6, metalness: 0.9 }),
    groove: new MeshStandardMaterial({ color: 0x030304, roughness: 0.92 }),
    bezel: new MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.4, metalness: 0.1 }),
    key: new MeshPhysicalMaterial({
      color: 0x3c424a,
      roughness: 0.48,
      clearcoat: 0.2,
      clearcoatRoughness: 0.5,
    }),
    fader: new MeshStandardMaterial({ color: 0x9aa1aa, roughness: 0.62 }),
    faderLine: new MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.6 }),
    tape: new MeshStandardMaterial({
      map: paint(384, 128 * TAPE_ROWS, drawTapes),
      roughness: 0.88,
    }),
    cable: new MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }),
    backing: new MeshBasicMaterial({ color: 0x010102 }),
    dial,
    needle: new MeshBasicMaterial({ color: LOOK.dial.needle }),
    tint: new MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
    shine: new MeshPhysicalMaterial({
      color: 0x000000,
      roughness: 0.05,
      ior: 1.7,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
    decal: new MeshBasicMaterial({
      color: 0x000000,
      alphaMap: paint(
        128,
        128,
        (g) =>
          drawSoftDot(g, 128, [
            [0, '#ffffff'],
            [0.5, '#8c8c8c'],
            [1, '#000000'],
          ]),
        false,
      ),
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  }
}

export type Materials = ReturnType<typeof makeMaterials>
