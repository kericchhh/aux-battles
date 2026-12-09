import { z } from 'zod/mini'

export const songDetailLimits = { title: 255, artist: 255, genre: 50 } as const

export type SongDetail = keyof typeof songDetailLimits

const textField = (max: number) =>
  z
    .string()
    .check(z.trim(), z.minLength(1, 'Required'), z.maxLength(max, `At most ${max} characters`))

export const songDetailsSchema = z.object({
  title: textField(songDetailLimits.title),
  artist: textField(songDetailLimits.artist),
  genre: textField(songDetailLimits.genre),
})
