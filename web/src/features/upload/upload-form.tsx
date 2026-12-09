import { useMutation } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useController, useForm, useWatch } from 'react-hook-form'

import { uploadSong } from '@/api/songs'
import { Field } from '@/components/field'
import { FormFooter } from '@/components/form-footer'
import { SongDetailFields } from '@/components/song-detail-fields'
import { Card } from '@/components/ui/card'
import { useAudio } from '@/hooks/use-audio'
import { useObjectUrl } from '@/hooks/use-object-url'
import { ClipPreview } from './clip-preview'
import { FileWell } from './file-well'
import {
  clipOverruns,
  clipSeconds,
  clipStart,
  uploadBody,
  uploadSchema,
  type UploadValues,
} from './upload-schema'

type Form = ReturnType<typeof useUploadForm>['form']

function useUploadForm(onUploaded: (id: string) => void) {
  const form = useForm({
    resolver: zodResolver(uploadSchema),
    defaultValues: { clipStartSeconds: '0' },
  })
  const upload = useMutation({ mutationFn: uploadSong })
  function send(values: UploadValues, done: () => void) {
    if (upload.isPending) return
    upload.mutate(uploadBody(values), {
      onSuccess: (song) => {
        form.reset()
        done()
        onUploaded(song.id)
      },
    })
  }

  return { form, upload, send }
}

function useSongFile(form: Form) {
  const { field } = useController({ control: form.control, name: 'song' })
  const file = field.value
  const local = useObjectUrl()
  const audio = useAudio(local.urlFor(file))
  const choose = (next: File | undefined) => {
    local.open(next)
    form.setValue('song', next, { shouldValidate: form.formState.isSubmitted })
    if (!form.formState.isSubmitted) form.clearErrors('song')
  }
  const refuse = () => {
    local.open(undefined)
    form.setValue('song', undefined)
    form.setError('song', { message: 'Choose one MP3 file' })
  }

  return { file, audio, choose, refuse, inputRef: field.ref, clear: () => local.open(undefined) }
}

function useClip(form: Form, audio: ReturnType<typeof useAudio>) {
  const start = clipStart(useWatch({ control: form.control, name: 'clipStartSeconds' }))
  const { playing, time, toggle, seek } = audio
  useEffect(() => {
    if (playing && (start === null || time >= start + clipSeconds)) toggle()
  }, [playing, time, start, toggle])
  const field = form.register('clipStartSeconds', {
    onChange: (event: { target: { value: string } }) => {
      const next = clipStart(event.target.value)
      if (playing && next !== null) seek(next)
    },
  })
  const play = () => {
    if (!playing && start !== null) seek(start)
    toggle()
  }
  const fits = (values: UploadValues) => {
    if (!clipOverruns(Number(values.clipStartSeconds), audio.duration)) return true
    form.setError('clipStartSeconds', { message: 'The clip must end before the song does' })
    return false
  }

  return { start, playing, play, field, fits }
}

type UploadFormProps = { className?: string; onUploaded: (id: string) => void }

export function UploadForm({ className, onUploaded }: UploadFormProps) {
  const { form, upload, send } = useUploadForm(onUploaded)
  const errors = form.formState.errors
  const song = useSongFile(form)
  const clip = useClip(form, song.audio)

  return (
    <Card title="Song details" className={className}>
      <form
        noValidate
        onSubmit={form.handleSubmit((values) => clip.fits(values) && send(values, song.clear))}
        className="grid gap-5"
      >
        <FileWell
          file={song.file}
          length={song.audio.duration}
          hint={`Up to 30 MB, with at least ${clipSeconds} seconds after the clip start.`}
          error={errors.song?.message}
          onChoose={song.choose}
          onRefuse={song.refuse}
          inputRef={song.inputRef}
        />
        <SongDetailFields register={form.register} errors={errors} />
        <Field
          label="Clip start (seconds)"
          {...clip.field}
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          className="font-mono"
          error={errors.clipStartSeconds?.message}
        />
        <ClipPreview
          start={clip.start}
          duration={song.audio.duration}
          playing={clip.playing}
          onToggle={clip.play}
        />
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
