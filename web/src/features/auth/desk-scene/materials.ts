import {
  AdditiveBlending,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
} from 'three'

import { BRIDGE_TEX, LOOK, PANEL_TEX } from './look'
import { drawBridge, drawPanel } from './panel-art'
import { drawConcrete, drawDials, drawSoftDot, drawTapes, type Paint, TAPE_ROWS } from './textures'

function printedPlate(paint: Paint, width: number, height: number, art: typeof drawPanel) {
  return new MeshStandardMaterial({
    map: paint(width, height, (g) => art(g, LOOK.inks)),
    roughness: 0.86,
  })
}

export function makeMaterials(paint: Paint) {
  const dial = new MeshBasicMaterial({ map: paint(512, 640, drawDials) })
  dial.color.setScalar(LOOK.dial.light)
  const concrete = paint(512, 512, drawConcrete)
  concrete.wrapS = RepeatWrapping
  concrete.wrapT = RepeatWrapping
  concrete.repeat.set(0.45, 0.9)
  return {
    panel: printedPlate(paint, PANEL_TEX.width, PANEL_TEX.height, drawPanel),
    bridgePanel: printedPlate(paint, BRIDGE_TEX.width, BRIDGE_TEX.height, drawBridge),
    chassis: new MeshStandardMaterial({ color: 0x161615, roughness: 0.9 }),
    cheek: new MeshStandardMaterial({ map: concrete, roughness: 0.95 }),
    leather: new MeshStandardMaterial({ color: 0x1a1a19, roughness: 0.9 }),
    knob: new MeshStandardMaterial({ color: 0x151514, roughness: 0.8 }),
    knobCap: new MeshStandardMaterial({ color: LOOK.cap, roughness: 0.8 }),
    print: new MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.45 }),
    steel: new MeshStandardMaterial({ color: 0x4a4945, roughness: 0.7, metalness: 0.3 }),
    groove: new MeshStandardMaterial({ color: 0x030304, roughness: 0.92 }),
    bezel: new MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.4, metalness: 0.1 }),
    key: new MeshStandardMaterial({ color: 0x2a2a28, roughness: 0.8 }),
    fader: new MeshStandardMaterial({ roughness: 0.85 }),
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
