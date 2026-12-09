import { z } from 'zod/mini'

import { songDetailsSchema } from '@/lib/song-details'

export const clipSeconds = 12

export function clipStart(value: string) {
  const seconds = Number(value)
  return value.trim() !== '' && Number.isFinite(seconds) && seconds >= 0 ? seconds : null
}

export const uploadSchema = z.extend(songDetailsSchema, {
  song: z.custom<File | undefined>().check(
    z.refine((file) => Boolean(file?.size), 'Choose an MP3 file'),
    z.refine((file) => !file || file.size <= 30 * 1024 * 1024, 'The file must be 30 MB or smaller'),
  ),
  clipStartSeconds: z.string().check(
    z.trim(),
    z.refine((value) => clipStart(value) !== null, 'Enter a start time of 0 or more seconds'),
  ),
})

export type UploadValues = z.output<typeof uploadSchema>

export const clipOverruns = (start: number, duration: number) =>
  duration > 0 && start + clipSeconds > duration

export function uploadBody(values: UploadValues) {
  const body = new FormData()
  if (values.song) body.set('song', values.song)
  for (const name of ['title', 'artist', 'genre', 'clipStartSeconds'] as const)
    body.set(name, values[name])
  return body
}
