import { z } from 'zod/mini'

const textField = (max: number) =>
  z
    .string()
    .check(z.trim(), z.minLength(1, 'Required'), z.maxLength(max, `At most ${max} characters`))

export const songDetailsSchema = z.object({
  title: textField(255),
  artist: textField(255),
  genre: textField(50),
})
