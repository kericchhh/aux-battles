import {
  BoxGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  Color,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

import { SEGMENTS } from '@/components/desk/meter-signal'
import type { Kit, screwKit } from './build'
import { atlasRow, bezelFrame, place, planarUv } from './geometry'
import {
  BRIDGE_PLATE,
  BRIDGE_TEX,
  BRIDGE_Z,
  CHANNELS,
  DIAL_Y,
  LED_Y,
  LOOK,
  MASTER,
  SEG,
  WIDTH,
} from './look'

function meterZone(segment: number) {
  if (segment >= SEGMENTS - 2) return LOOK.meter.clip
  return segment >= SEGMENTS - 5 ? LOOK.meter.hot : LOOK.meter.ok
}

function buildLadders({ add, m, bridge, bridgeFrame }: Kit) {
  const frame = bezelFrame(0.15, 0.62, 0.02, 0.012)
  const pane = new PlaneGeometry(0.12, 0.58)
  for (const channel of CHANNELS) {
    add(m.backing, pane, place(bridgeFrame, [channel.x, LED_Y, BRIDGE_Z.backing]))
    add(m.bezel, frame, place(bridgeFrame, [channel.x, LED_Y, BRIDGE_Z.bezel]))
    add(m.tint, pane, place(bridgeFrame, [channel.x, LED_Y, BRIDGE_Z.tint]))
    add(m.shine, pane, place(bridgeFrame, [channel.x, LED_Y, BRIDGE_Z.glass]))
  }
  const colors = Array.from({ length: SEGMENTS }, (_, i) => {
    const { color, gain } = meterZone(i)
    return {
      on: new Color(color).multiplyScalar(gain),
      off: new Color(color).multiplyScalar(LOOK.meter.off),
    }
  })
  const segments = new InstancedMesh(
    new BoxGeometry(0.09, SEG.height, 0.008),
    new MeshBasicMaterial(),
    CHANNELS.length * SEGMENTS,
  )
  const matrix = new Matrix4()
  CHANNELS.forEach((channel, c) => {
    colors.forEach((color, i) => {
      segments.setMatrixAt(
        c * SEGMENTS + i,
        matrix.makeTranslation(channel.x, SEG.y0 + i * SEG.pitch, BRIDGE_Z.light),
      )
      segments.setColorAt(c * SEGMENTS + i, color.off)
    })
  })
  bridge.add(segments)
  return { segments, segmentColors: colors }
}

function buildDials({ add, m, bridge, bridgeFrame }: Kit) {
  const frame = bezelFrame(0.9, 0.62, 0.05, 0.04)
  const face = new PlaneGeometry(0.8, 0.5)
  const glass = new PlaneGeometry(0.81, 0.51)
  const needleShape = new BoxGeometry(0.007, 0.41, 0.003).translate(0, 0.205, 0)
  return [-1, 1].map((side, row) => {
    const x = MASTER.x + side * 0.5
    add(m.bezel, frame, place(bridgeFrame, [x, DIAL_Y, BRIDGE_Z.bezel]))
    add(m.dial, atlasRow(face, row, 2), place(bridgeFrame, [x, DIAL_Y, BRIDGE_Z.dial]))
    add(m.shine, glass, place(bridgeFrame, [x, DIAL_Y, BRIDGE_Z.dialGlass]))
    const needle = new Mesh(needleShape, m.needle)
    needle.position.set(x, DIAL_Y - 0.256, BRIDGE_Z.light)
    bridge.add(needle)
    return { needle, level: 0 }
  })
}

export function buildBridge(kit: Kit, screws: ReturnType<typeof screwKit>) {
  const { add, m, bridgeFrame } = kit
  const uv = planarUv(bridgeFrame, (local) => [
    (local.x + BRIDGE_PLATE.width / 2) / BRIDGE_PLATE.width,
    1 -
      ((BRIDGE_PLATE.height / 2 - local.y) * (BRIDGE_TEX.width / BRIDGE_PLATE.width)) /
        BRIDGE_TEX.height,
  ])
  add(m.chassis, new RoundedBoxGeometry(WIDTH, 0.9, 0.55, 3, 0.05), bridgeFrame)
  add(
    m.bridgePanel,
    new RoundedBoxGeometry(BRIDGE_PLATE.width, BRIDGE_PLATE.height, 0.02, 2, 0.006),
    place(bridgeFrame, [0, 0, BRIDGE_PLATE.z]),
    { uv },
  )
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const at: [number, number, number] = [
        sx * (BRIDGE_PLATE.width / 2 - 0.05),
        sy * (BRIDGE_PLATE.height / 2 - 0.05),
        BRIDGE_PLATE.z + 0.01,
      ]
      screws.at(place(bridgeFrame, at, [Math.PI / 2, sx * sy, 0]))
    }
  }
  return { ...buildLadders(kit), dials: buildDials(kit) }
}

export function buildCables({ add, m }: Kit) {
  const origin = new Matrix4()
  const jack = new CapsuleGeometry(0.045, 0.1, 4, 16)
  LOOK.cables.forEach(({ x, color }, i) => {
    const s = i % 2 ? -1 : 1
    const curve = new CatmullRomCurve3([
      new Vector3(x, 1.74, -2.01),
      new Vector3(x + 0.12 * s, 2.12, -2.2),
      new Vector3(x + 0.5 * s, 1.95, -2.63),
      new Vector3(x + 0.85 * s, 0.7, -3.03),
      new Vector3(x + 1.05 * s, -0.45, -3.23),
    ])
    add(m.cable, new TubeGeometry(curve, 56, 0.028, 8), origin, { tint: color })
    add(m.steel, jack, place(origin, [x, 1.7, -1.98], [-0.3, 0, 0]))
  })
}
