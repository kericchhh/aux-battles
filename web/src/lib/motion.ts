export const spring = { type: 'spring', stiffness: 190, damping: 15, mass: 1 } as const

export const easeOut = [0.16, 1, 0.3, 1] as const

export const easeMove = [0.65, 0, 0.35, 1] as const

export const loadMotionFeatures = () => import('./motion-features').then((mod) => mod.default)
