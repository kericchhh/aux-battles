import {
  BoxGeometry,
  CapsuleGeometry,
  Color,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type BufferGeometry,
  type Material,
  type Scene,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

import { newMeter, type Signal } from '@/components/desk/meter-signal'
import { buildBridge, buildCables } from './bridge'
import {
  type Add,
  atlasRow,
  faderCap,
  frameOf,
  makeKnob,
  makeScrew,
  outline,
  partsKit,
  place,
  planarUv,
  seeded,
  stadium,
} from './geometry'
import {
  CHANNEL_KNOBS,
  CHANNEL_WIDTH,
  CHANNELS,
  CHEEK,
  DECK_Y,
  FADER,
  GAP,
  GROUP_FADERS,
  GROUPS,
  KEYS_Z,
  LOOK,
  MASTER,
  MASTER_CAP,
  MASTER_KEYS,
  MASTER_KNOBS,
  PANEL_TEX,
  PANEL_Z0,
  PLATE_DEPTH,
  PLATE_Z,
  TAPE_Z,
  TINY_KEYS,
  TINY_KEYS_Z,
  WEDGE,
  WIDTH,
} from './look'
import { makeMaterials, type Materials } from './materials'
import { TAPE_ROWS, type Paint } from './textures'

export type Spring = { v: number; vel: number; t: number }
export const spring = (v: number): Spring => ({ v, vel: 0, t: v })

export type Kit = {
  add: Add
  m: Materials
  deck: Group
  deckFrame: Matrix4
  bridge: Group
  bridgeFrame: Matrix4
}

type Placement = { matrix: Matrix4; color?: number }

function instanced(geometry: BufferGeometry, material: Material, items: readonly Placement[]) {
  const mesh = new InstancedMesh(geometry, material, items.length)
  const color = new Color()
  items.forEach((item, i) => {
    mesh.setMatrixAt(i, item.matrix)
    if (item.color !== undefined) mesh.setColorAt(i, color.setHex(item.color))
  })
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

export function screwKit(scene: Scene, m: Materials) {
  const screw = makeScrew()
  const spots: Placement[] = []
  return {
    at: (matrix: Matrix4) => spots.push({ matrix }),
    build() {
      scene.add(instanced(screw.head, m.steel, spots), instanced(screw.slots, m.groove, spots))
    },
  }
}

function buildChassis({ add, m, deckFrame }: Kit) {
  const origin = new Matrix4()
  add(
    m.chassis,
    new ExtrudeGeometry(outline(WEDGE), { depth: WIDTH - 0.12, bevelEnabled: false })
      .rotateY(-Math.PI / 2)
      .translate((WIDTH - 0.12) / 2, 0, 0),
    origin,
  )
  const cheek = new ExtrudeGeometry(outline(CHEEK), {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 4,
  }).rotateY(-Math.PI / 2)
  add(m.cheek, cheek, place(origin, [-WIDTH / 2 - 0.02, 0, 0]))
  add(m.cheek, cheek, place(origin, [WIDTH / 2 + 0.18, 0, 0]))
  add(
    m.chassis,
    new RoundedBoxGeometry(WIDTH, 0.16, 3.96, 3, 0.05),
    place(deckFrame, [0, -0.08, 0]),
  )
  add(
    m.leather,
    new CapsuleGeometry(0.17, WIDTH - 0.34, 10, 40),
    place(deckFrame, [0, -0.02, 2.08], [0, 0, Math.PI / 2]),
  )
}

function buildSurface(kit: Kit, scene: Scene, screws: ReturnType<typeof screwKit>) {
  const { add, m, deckFrame } = kit
  const panelUv = planarUv(deckFrame, (local) => [
    (local.x + WIDTH / 2) / WIDTH,
    1 - ((local.z - PANEL_Z0) * (PANEL_TEX.width / WIDTH)) / PANEL_TEX.height,
  ])
  const key = new RoundedBoxGeometry(0.15, 0.045, 0.11, 3, 0.016)
  const bezel = new RoundedBoxGeometry(0.19, 0.02, 0.15, 2, 0.007)
  const decal = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const slot = (length: number) =>
    new ExtrudeGeometry(stadium(0.034, length), { depth: 0.004, bevelEnabled: false }).rotateX(
      -Math.PI / 2,
    )
  const knobs: Matrix4[] = []
  const random = seeded(41)

  const plate = (x: number, width: number) => {
    add(
      m.panel,
      new RoundedBoxGeometry(width, DECK_Y.plate, PLATE_DEPTH, 2, 0.008),
      place(deckFrame, [x, DECK_Y.plate / 2, PLATE_Z]),
      { uv: panelUv },
    )
    for (const sx of width > 0.4 ? [-1, 1] : [0]) {
      for (const sz of [-1, 1]) {
        const sxOffset = sx * (width / 2 - 0.05)
        screws.at(place(deckFrame, [x + sxOffset, DECK_Y.plate, PLATE_Z + sz * 1.75], [0, sz, 0]))
      }
    }
  }
  const knob = (x: number, z: number, size: number) => {
    const turn = -MathUtils.degToRad(-135 + random() * 270)
    knobs.push(place(deckFrame, [x, DECK_Y.plate, z], [0, turn, 0], [size, size, size]))
    const spread = 0.34 * size
    add(m.decal, decal, place(deckFrame, [x, DECK_Y.decal, z], [0, 0, 0], [spread, 1, spread]))
  }
  const keyAt = (x: number, z: number, scale: number, cap: boolean) => {
    add(m.bezel, bezel, place(deckFrame, [x, DECK_Y.bezel, z], [0, 0, 0], [scale, 1, scale]))
    add(
      m.decal,
      decal,
      place(deckFrame, [x, DECK_Y.decal, z], [0, 0, 0], [0.3 * scale, 1, 0.22 * scale]),
    )
    if (cap) add(m.key, key, place(deckFrame, [x, DECK_Y.key, z], [0, 0, 0], [scale, 1, scale]))
  }
  const tape = (x: number, row: number, width: number, tilt: number) => {
    add(
      m.tape,
      atlasRow(new PlaneGeometry(width, 0.14), row, TAPE_ROWS),
      place(deckFrame, [x, DECK_Y.tape, TAPE_Z], [-Math.PI / 2, 0, tilt]),
    )
  }
  const slotAt = (x: number) =>
    add(
      m.groove,
      slot(FADER.to - FADER.from),
      place(deckFrame, [x, DECK_Y.plate, (FADER.from + FADER.to) / 2]),
    )

  plate(GAP.x, GAP.width)
  const channels = CHANNELS.map((channel, index) => {
    const { x } = channel
    plate(x, CHANNEL_WIDTH - 0.02)
    for (const spot of CHANNEL_KNOBS) knob(x + spot.dx, spot.z, spot.size)
    for (const tiny of TINY_KEYS) keyAt(x + tiny.dx, TINY_KEYS_Z, 0.62, true)
    keyAt(x + 0.1, KEYS_Z, 1, true)
    keyAt(x - 0.1, KEYS_Z, 1, true)
    tape(x, index, 0.4, 0)
    slotAt(x)
    return {
      ...channel,
      signal: GROUPS[channel.group] as Signal,
      fader: spring(channel.rest),
      lit: 0,
      litTarget: 0,
      source: undefined as Signal | undefined,
      meter: newMeter(),
      smooth: 0,
      shownLit: -1,
      shownPeak: -1,
    }
  })

  plate(MASTER.x, MASTER.width - 0.02)
  for (const spot of MASTER_KNOBS) knob(MASTER.x + spot.dx, spot.z, spot.size)
  for (const spot of MASTER_KEYS) keyAt(MASTER.x + spot.dx, spot.z, 1, true)
  keyAt(MASTER.x, KEYS_Z, 1.9, true)
  tape(MASTER.x, CHANNELS.length, 0.5, 0)
  slotAt(MASTER.x)
  for (const group of GROUP_FADERS) slotAt(MASTER.x + group.dx)
  const master = { fader: spring(0.2), lit: 0, litTarget: 0 }

  const shape = makeKnob()
  const items = knobs.map((matrix) => ({ matrix }))
  scene.add(
    instanced(shape.body, m.knob, items),
    instanced(shape.cap, m.knobCap, items),
    instanced(shape.marks, m.print, items),
  )
  return { channels, master }
}

function buildFaders({ m, deck }: Kit) {
  const count = CHANNELS.length + GROUP_FADERS.length + 1
  const bodies = new InstancedMesh(faderCap(0.22), m.fader, count)
  const lines = new InstancedMesh(
    new BoxGeometry(0.2, 0.005, 0.02),
    m.faderLine,
    CHANNELS.length + GROUP_FADERS.length,
  )
  const masterLine = new Mesh(lines.geometry, new MeshBasicMaterial({ color: LOOK.amber }))
  masterLine.scale.x = MASTER_CAP
  const base = new Color(LOOK.fader)
  for (let i = 0; i < count; i += 1) bodies.setColorAt(i, base)
  bodies.castShadow = true
  bodies.receiveShadow = true
  bodies.frustumCulled = false
  lines.frustumCulled = false
  deck.add(bodies, lines, masterLine)
  return { bodies, lines, masterLine }
}

export function buildDesk(scene: Scene, paint: Paint) {
  const m = makeMaterials(paint)
  const { add, merge } = partsKit()
  const deck = new Group()
  deck.position.set(0, 0.56, 0.35)
  deck.rotation.x = 0.17
  const bridge = new Group()
  bridge.position.set(0, 1.27, -1.83)
  bridge.rotation.x = -0.3
  scene.add(deck, bridge)
  const kit: Kit = {
    add,
    m,
    deck,
    deckFrame: frameOf(deck),
    bridge,
    bridgeFrame: frameOf(bridge),
  }
  const screws = screwKit(scene, m)
  buildChassis(kit)
  const surface = buildSurface(kit, scene, screws)
  const caps = buildFaders(kit)
  const meters = buildBridge(kit, screws)
  buildCables(kit)
  screws.build()
  merge(scene, {
    casters: new Set<Material>([m.key, m.bezel, m.cheek, m.leather, m.chassis]),
    overlays: new Map<Material, number>([
      [m.decal, 1],
      [m.tint, 2],
      [m.shine, 3],
    ]),
  })
  return { ...surface, caps, ...meters }
}

export type DeskParts = ReturnType<typeof buildDesk>
