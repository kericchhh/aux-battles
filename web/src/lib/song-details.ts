import { z } from 'zod'

const textField = (max: number) =>
  z.string().trim().min(1, 'Required').max(max, `At most ${max} characters`)

export const songDetailsSchema = z.object({
  title: textField(255),
  artist: textField(255),
  genre: textField(50),
})
