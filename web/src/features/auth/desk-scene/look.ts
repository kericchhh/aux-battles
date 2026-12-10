import { MathUtils } from 'three'

import { STAGE_SIGNALS } from '@/components/desk/meter-signal'

export const LOOK = {
  room: [0.00906, 0.00906, 0.00885],
  fog: { near: 18, far: 38 },
  exposure: 1.15,
  environment: 0.25,
  bloom: { strength: 0.3, radius: 0.35, threshold: 1.8 },
  ao: { radius: 0.18, thickness: 0.6, intensity: 0.75 },
  key: {
    color: 0xffdcae,
    intensity: 260,
    angle: 0.46,
    penumbra: 0.9,
    at: [-1.2, 9.6, 3.6],
    aim: [0.3, 0.5, -0.2],
    radius: 3,
    bias: -0.0004,
    normalBias: 0.01,
  },
  fill: { sky: 0x9a968e, ground: 0x0b0a09, intensity: 0.05 },
  studio: { walls: 0x010101 },
  spot: { color: 0xffb224, intensity: 110, angle: 0.2, penumbra: 0.95 },
  haze: { color: 0xffb224, opacity: 0.1 },
  dust: { color: 0xffd27a, gain: 1.1, size: 0.03, opacity: 0.3 },
  amber: 0xffb224,
  finish: { vignette: 0.6, dof: 0.0045, saturation: 1, contrast: 1.08 },
  meter: {
    ok: { color: 0x45d97e, gain: 2.4 },
    hot: { color: 0xffb224, gain: 2.4 },
    clip: { color: 0xff5b4f, gain: 3.4 },
    off: 0.05,
  },
  inks: {
    base: '#2a2a28',
    ink: '#e4e2da',
    faint: 'rgb(228 226 218 / 0.45)',
    hi: '#bdbab2',
    mid: '#bdbab2',
    lo: '#bdbab2',
    aux: '#ffb224',
  },
  cap: 0x2e2e2c,
  fader: 0x8d8b85,
  concrete: {
    base: '#5d5c58',
    light: '#6c6b66',
    seam: 'rgb(20 20 18 / 0.45)',
    pore: 'rgb(15 15 14 / 0.35)',
  },
  tape: { paper: '#e4e1da', ink: '#131312', bracket: '#9a6608', fibre: 'rgb(40 40 36 / 0.06)' },
  dial: {
    paper: ['#232220', '#141413'],
    ink: '#d9d6cf',
    red: '#ff5b4f',
    needle: 0xffb224,
    light: 1,
  },
  cables: [
    { x: -2.6, color: 0xffb224 },
    { x: -1.7, color: 0x3a3a37 },
    { x: -0.8, color: 0x6b6a66 },
    { x: 0.3, color: 0x232321 },
    { x: 1.5, color: 0x55534e },
    { x: 2.5, color: 0x1c1c1a },
  ],
} as const

export type Inks = { [K in keyof typeof LOOK.inks]: string }

export const FRAME = {
  wideHalf: 4.0,
  narrowHalf: 3.5,
  tallHalf: 2.2,
  narrowView: 560,
  minDistance: 8.6,
  maxDistance: 19,
  yaw: -0.18,
  pitch: 0.74,
  focusY: 0.55,
  focusZ: 0.15,
  wideFocus: 0,
  turn: MathUtils.degToRad(25),
  tilt: MathUtils.degToRad(7),
}

export const WIDTH = 6.3
export const GROUPS = STAGE_SIGNALS.slice(0, -1)
export const FULL = GROUPS.length
export const CHANNEL_WIDTH = 0.5
export const CHANNELS = [
  { name: 'Kick', group: 0, rest: 0.78, up: 0.2 },
  { name: 'Snare', group: 0, rest: 0.84, up: 0.26 },
  { name: 'Hats', group: 0, rest: 0.9, up: 0.34 },
  { name: 'Bass', group: 1, rest: 0.8, up: 0.18 },
  { name: 'Sub', group: 1, rest: 0.92, up: 0.3 },
  { name: 'Keys', group: 2, rest: 0.82, up: 0.28 },
  { name: 'Lead', group: 2, rest: 0.76, up: 0.2 },
  { name: 'Pad', group: 2, rest: 0.88, up: 0.36 },
].map((channel, i) => Object.assign(channel, { x: -2.85 + i * CHANNEL_WIDTH }))
export const GAP = { x: 0.96, width: 0.12 } as const
export const MASTER = { x: 2.06, width: 2.08 } as const

export const PLATE_Z = -0.06
export const PLATE_DEPTH = 3.6
export const PANEL_Z0 = PLATE_Z - PLATE_DEPTH / 2
export const PANEL_TEX = { width: 2048, height: 1170 } as const
export const BRIDGE_PLATE = { width: WIDTH - 0.08, height: 0.82, z: 0.276 } as const
export const BRIDGE_TEX = { width: 2048, height: 268 } as const
export const KEYS_Z = -0.06
const PLATE_TOP = 0.03
export const DECK_Y = {
  plate: PLATE_TOP,
  decal: PLATE_TOP + 0.0005,
  tape: PLATE_TOP + 0.0015,
  bezel: PLATE_TOP + 0.01,
  key: PLATE_TOP + 0.034,
} as const
const BRIDGE_FACE = 0.286
export const BRIDGE_Z = {
  bezel: BRIDGE_FACE,
  backing: BRIDGE_FACE + 0.0005,
  dial: BRIDGE_FACE + 0.0015,
  light: BRIDGE_FACE + 0.006,
  tint: BRIDGE_FACE + 0.0115,
  glass: BRIDGE_FACE + 0.012,
  dialGlass: BRIDGE_FACE + 0.036,
} as const
export const DIAL_Y = 0.02
export const TINY_KEYS_Z = -1.45
export const TAPE_Z = 0.14
export const FADER = { z: 0.42, travel: 1.12, from: 0.33, to: 1.62 } as const
export const CAP_Y = 0.046
export const CAP_LINE_Y = 0.132
export const SEG = { y0: -0.2125, pitch: 0.045, height: 0.026 } as const
export const LED_Y = 0.035

export type KnobSpot = {
  dx: number
  z: number
  size: number
  label?: string
  ink?: keyof Inks
}

export const CHANNEL_KNOBS: readonly KnobSpot[] = [
  { dx: 0, z: -1.68, size: 0.72, label: 'GAIN', ink: 'ink' },
  { dx: 0, z: -1.24, size: 0.6, label: 'HF', ink: 'hi' },
  { dx: -0.1, z: -1.03, size: 0.55, label: 'HMF', ink: 'mid' },
  { dx: 0.1, z: -1.03, size: 0.42 },
  { dx: -0.1, z: -0.82, size: 0.55, label: 'LMF', ink: 'lo' },
  { dx: 0.1, z: -0.82, size: 0.42 },
  { dx: 0, z: -0.61, size: 0.6, label: 'LF', ink: 'ink' },
  { dx: -0.1, z: -0.42, size: 0.5, label: 'AUX', ink: 'aux' },
  { dx: 0.1, z: -0.42, size: 0.5 },
  { dx: 0, z: -0.24, size: 0.55, label: 'PAN', ink: 'ink' },
]
export const CHANNEL_LINES = [-1.36, -0.52, -0.14] as const
export const TINY_KEYS = [
  { dx: -0.09, label: 'HPF' },
  { dx: 0.09, label: 'Ø' },
] as const

export const MASTER_KNOBS: readonly KnobSpot[] = [
  { dx: -0.75, z: -1.68, size: 0.62, label: 'AUX 1' },
  { dx: -0.25, z: -1.68, size: 0.62, label: 'AUX 2' },
  { dx: 0.25, z: -1.68, size: 0.62, label: 'AUX 3' },
  { dx: 0.75, z: -1.68, size: 0.62, label: 'AUX 4' },
  { dx: 0, z: -1.02, size: 1.6, label: 'MONITOR' },
  { dx: -0.72, z: -1.28, size: 0.75, label: 'PHONES' },
  { dx: 0.72, z: -1.28, size: 0.75, label: 'TALK' },
]
export const MASTER_KEYS = [
  { dx: -0.72, z: -0.84, label: 'SRC A' },
  { dx: 0.72, z: -0.84, label: 'SRC B' },
  { dx: -0.75, z: -0.44, label: '2TRK' },
  { dx: -0.25, z: -0.44, label: 'EXT' },
  { dx: 0.25, z: -0.44, label: 'CUE' },
  { dx: 0.75, z: -0.44, label: 'TB' },
  { dx: -0.66, z: KEYS_Z, label: 'MONO' },
  { dx: 0.66, z: KEYS_Z, label: 'DIM' },
] as const
export const GROUP_FADERS = [
  { dx: -0.68, v: 0.24, label: 'GRP 1' },
  { dx: 0.68, v: 0.3, label: 'GRP 2' },
] as const
export const MASTER_CAP = 1.5

export const DB_MARKS = [
  ['+10', 0],
  ['+5', 0.1],
  ['0', 0.2],
  ['5', 0.3],
  ['10', 0.4],
  ['20', 0.55],
  ['30', 0.7],
  ['40', 0.82],
  ['60', 0.92],
  ['∞', 1],
] as const
export const METER_MARKS = [
  ['0', 11],
  ['6', 9],
  ['12', 6],
  ['24', 3],
  ['48', 0],
] as const
export const DIAL_MARKS = [
  [20, 0],
  [10, 0.18],
  [7, 0.3],
  [5, 0.41],
  [3, 0.55],
  [2, 0.63],
  [1, 0.71],
  [0, 0.8],
  [1, 0.87],
  [2, 0.94],
  [3, 1],
] as const
export const WEDGE = [
  [2.16, -0.44],
  [2.16, 0.04],
  [-1.5, 0.66],
  [-2.02, 0.66],
  [-2.02, -0.44],
] as const
export const CHEEK = [
  [2.32, -0.44],
  [2.32, 0.36],
  [-1.42, 1.02],
  [-1.58, 1.76],
  [-2.28, 1.76],
  [-2.28, -0.44],
] as const
export const FONT = '"Archivo Variable", sans-serif'
export const MONO = '"Chivo Mono Variable", monospace'
