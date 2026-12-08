import { useMutation } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod/mini'

import { uploadSong } from '@/api/songs'
import { Field } from '@/components/field'
import { FormFooter } from '@/components/form-footer'
import { SongDetailFields } from '@/components/song-detail-fields'
import { songDetailsSchema } from '@/lib/song-details'
import { Card } from '@/components/ui/card'

const schema = z.extend(songDetailsSchema, {
  song: z.custom<FileList>().check(
    z.refine((files) => Boolean(files?.[0]?.size), 'Choose an MP3 file'),
    z.refine(
      (files) => !files?.[0] || files[0].size <= 30 * 1024 * 1024,
      'The file must be 30 MB or smaller',
    ),
  ),
  clipStartSeconds: z.string().check(
    z.trim(),
    z.refine(
      (value) => value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0,
      'Enter a start time of 0 or more seconds',
    ),
  ),
})

function uploadBody(values: z.output<typeof schema>) {
  const body = new FormData()
  const [song] = values.song
  if (song) body.set('song', song)
  for (const name of ['title', 'artist', 'genre', 'clipStartSeconds'] as const)
    body.set(name, values[name])
  return body
}

function useUploadForm(onUploaded: (id: string) => void) {
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { clipStartSeconds: '0' } })
  const upload = useMutation({ mutationFn: uploadSong })
  function submit(values: z.output<typeof schema>) {
    if (upload.isPending) return
    upload.mutate(uploadBody(values), {
      onSuccess: (song) => {
        form.reset()
        onUploaded(song.id)
      },
    })
  }

  return { form, upload, submit }
}

export function UploadForm({
  className,
  onUploaded,
}: {
  className?: string
  onUploaded: (id: string) => void
}) {
  const { form, upload, submit } = useUploadForm(onUploaded)
  const errors = form.formState.errors

  return (
    <Card title="Song details" className={className}>
      <form noValidate onSubmit={form.handleSubmit(submit)} className="grid gap-5">
        <Field
          label="MP3 file"
          {...form.register('song')}
          type="file"
          accept="audio/mpeg,.mp3"
          hint="Up to 30 MB, with at least 12 seconds after the clip start."
          error={errors.song?.message}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <SongDetailFields register={form.register} errors={errors} />
          <Field
            label="Clip start (seconds)"
            {...form.register('clipStartSeconds')}
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            className="font-mono"
            error={errors.clipStartSeconds?.message}
          />
        </div>
        <FormFooter
          error={upload.error?.message}
          pending={upload.isPending}
          pendingLabel="Uploading…"
          className="w-fit"
        >
          Upload
        </FormFooter>
      </form>
    </Card>
  )
}
