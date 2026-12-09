import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  Color,
  ExtrudeGeometry,
  type Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Path,
  type Scene,
  Shape,
  Vector2,
  Vector3,
  type Material,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type Vec3 = readonly [number, number, number]
export type AddOptions = { tint?: number; uv?: (part: BufferGeometry) => void }
export type Add = (
  material: Material,
  geometry: BufferGeometry,
  matrix: Matrix4,
  options?: AddOptions,
) => void

export const OVERLAY_LAYER = 1

const dummy = new Object3D()

export function place(frame: Matrix4, at: Vec3, turn: Vec3 = [0, 0, 0], size: Vec3 = [1, 1, 1]) {
  dummy.position.set(...at)
  dummy.rotation.set(...turn)
  dummy.scale.set(...size)
  dummy.updateMatrix()
  return new Matrix4().multiplyMatrices(frame, dummy.matrix)
}

export function frameOf(group: Group) {
  group.updateMatrix()
  return group.matrix.clone()
}

export function outline(points: readonly (readonly [number, number])[]) {
  return new Shape(points.map(([x, y]) => new Vector2(x, y)))
}

function lathe(points: readonly (readonly [number, number])[], segments: number) {
  return new LatheGeometry(
    points.map(([x, y]) => new Vector2(x, y)),
    segments,
  )
}

export function roundedRect<T extends Path>(
  path: T,
  width: number,
  height: number,
  radius: number,
) {
  const x = -width / 2
  const y = -height / 2
  path.moveTo(x + radius, y)
  path.lineTo(x + width - radius, y)
  path.quadraticCurveTo(x + width, y, x + width, y + radius)
  path.lineTo(x + width, y + height - radius)
  path.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  path.lineTo(x + radius, y + height)
  path.quadraticCurveTo(x, y + height, x, y + height - radius)
  path.lineTo(x, y + radius)
  path.quadraticCurveTo(x, y, x + radius, y)
  return path
}

export function bezelFrame(width: number, height: number, border: number, depth: number) {
  const shape = roundedRect(new Shape(), width, height, Math.min(0.03, width / 5))
  shape.holes.push(
    roundedRect(new Path(), width - border * 2, height - border * 2, Math.min(0.016, width / 10)),
  )
  return new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 6,
  })
}

export function stadium(width: number, length: number) {
  const r = width / 2
  const shape = new Shape()
  shape.moveTo(-r, -length / 2 + r)
  shape.lineTo(-r, length / 2 - r)
  shape.absarc(0, length / 2 - r, r, Math.PI, 0, true)
  shape.lineTo(r, -length / 2 + r)
  shape.absarc(0, -length / 2 + r, r, 0, Math.PI, true)
  return shape
}

export function faderCap(width: number) {
  const d = 0.2
  const h = 0.088
  const shape = new Shape()
  shape.moveTo(-d / 2, 0)
  shape.lineTo(d / 2, 0)
  shape.lineTo(d / 2, h - 0.016)
  shape.quadraticCurveTo(d / 2, h, d / 2 - 0.022, h)
  shape.quadraticCurveTo(0, h - 0.024, -d / 2 + 0.022, h)
  shape.quadraticCurveTo(-d / 2, h, -d / 2, h - 0.016)
  shape.closePath()
  return new ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 8,
  })
    .rotateY(Math.PI / 2)
    .translate(-width / 2, 0, 0)
}

function knurl(geometry: LatheGeometry, ribs: number, from: number, to: number, depth: number) {
  const position = geometry.getAttribute('position')
  for (let i = 0; i < position.count; i += 1) {
    const y = position.getY(i)
    if (y < from || y > to) continue
    const angle = Math.atan2(position.getX(i), position.getZ(i))
    const scale = 1 + depth * Math.sign(Math.cos(angle * ribs))
    position.setX(i, position.getX(i) * scale)
    position.setZ(i, position.getZ(i) * scale)
  }
  geometry.computeVertexNormals()
  return geometry
}

export function makeKnob() {
  const body = knurl(
    lathe(
      [
        [0, 0],
        [0.098, 0],
        [0.101, 0.003],
        [0.101, 0.012],
        [0.096, 0.017],
        [0.079, 0.018],
        [0.076, 0.024],
        [0.074, 0.03],
        [0.072, 0.08],
        [0.07, 0.086],
        [0.069, 0.093],
        [0.063, 0.097],
        [0.057, 0.098],
        [0, 0.098],
      ],
      72,
    ),
    18,
    0.029,
    0.081,
    0.018,
  )
  const cap = lathe(
    [
      [0.055, 0.094],
      [0.055, 0.0995],
      [0.051, 0.1025],
      [0.036, 0.105],
      [0, 0.106],
    ],
    36,
  )
  const marks = mergeGeometries([
    new BoxGeometry(0.009, 0.003, 0.04).translate(0, 0.1062, -0.026),
    new BoxGeometry(0.007, 0.003, 0.02).translate(0, 0.0178, -0.088),
  ])
  if (!marks) throw new Error('Could not merge the knob marks')
  return { body, cap, marks }
}

export function makeScrew() {
  const slots = mergeGeometries([
    new BoxGeometry(0.026, 0.004, 0.005).translate(0, 0.0105, 0),
    new BoxGeometry(0.005, 0.004, 0.026).translate(0, 0.0105, 0),
  ])
  if (!slots) throw new Error('Could not merge the screw slots')
  return {
    head: lathe(
      [
        [0.022, 0],
        [0.022, 0.003],
        [0.019, 0.0075],
        [0.012, 0.0105],
        [0, 0.011],
      ],
      18,
    ),
    slots,
  }
}

export function atlasRow(geometry: BufferGeometry, row: number, rows: number) {
  const part = geometry.clone()
  const uv = part.getAttribute('uv')
  for (let i = 0; i < uv.count; i += 1) uv.setY(i, (rows - 1 - row + uv.getY(i)) / rows)
  return part
}

export function seeded(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

export function planarUv(frame: Matrix4, map: (local: Vector3) => [number, number]) {
  const inverse = frame.clone().invert()
  const local = new Vector3()
  return (part: BufferGeometry) => {
    const position = part.getAttribute('position')
    const uv = part.getAttribute('uv')
    for (let i = 0; i < position.count; i += 1) {
      local.fromBufferAttribute(position, i).applyMatrix4(inverse)
      uv.setXY(i, ...map(local))
    }
  }
}

type MergeOptions = {
  casters: ReadonlySet<Material>
  overlays: ReadonlyMap<Material, number>
}

export function partsKit() {
  const parts = new Map<Material, BufferGeometry[]>()
  const add: Add = (material, geometry, matrix, options) => {
    const part = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    part.applyMatrix4(matrix)
    if (options?.tint !== undefined) {
      const color = new Color(options.tint)
      const values = new Float32Array(part.getAttribute('position').count * 3)
      for (let i = 0; i < values.length; i += 3) color.toArray(values, i)
      part.setAttribute('color', new BufferAttribute(values, 3))
    }
    options?.uv?.(part)
    const list = parts.get(material)
    if (list) list.push(part)
    else parts.set(material, [part])
  }
  const merge = (scene: Scene, { casters, overlays }: MergeOptions) => {
    for (const [material, list] of parts) {
      const geometry = mergeGeometries(list)
      if (!geometry) throw new Error('Could not merge the desk geometry')
      for (const part of list) part.dispose()
      const mesh = new Mesh(geometry, material)
      mesh.castShadow = casters.has(material)
      mesh.receiveShadow = material instanceof MeshStandardMaterial
      const order = overlays.get(material)
      if (order !== undefined) {
        mesh.renderOrder = order
        mesh.layers.set(OVERLAY_LAYER)
      }
      scene.add(mesh)
    }
  }
  return { add, merge }
}
