import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import type { z } from 'zod/mini'

import { editSong, songKeys, type AdminSong } from '@/api/songs'
import { Field } from '@/components/field'
import { FormError } from '@/components/form-error'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { songDetailsSchema } from '@/lib/song-details'

type EditSongDialogProps = { song: AdminSong; onSaved: (message: string) => void }

export function EditSongDialog({ song, onSaved }: EditSongDialogProps) {
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()
  const form = useForm({ resolver: zodResolver(songDetailsSchema), defaultValues: song })
  const errors = form.formState.errors
  const save = useMutation({
    mutationFn: (values: z.output<typeof songDetailsSchema>) => editSong(song.id, values),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: songKeys.all })
      setOpen(false)
      onSaved(`Saved ${saved.title}.`)
    },
  })

  function changeOpen(next: boolean) {
    if (next) form.reset(song)
    else save.reset()
    setOpen(next)
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">
          Edit <span className="sr-only">{song.title}</span>
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Edit song</DialogTitle>
        <form
          noValidate
          onSubmit={form.handleSubmit((values) => save.mutate(values))}
          className="grid gap-5"
        >
          <Field
            label="Title"
            {...form.register('title')}
            maxLength={255}
            autoComplete="off"
            error={errors.title?.message}
          />
          <Field
            label="Artist"
            {...form.register('artist')}
            maxLength={255}
            autoComplete="off"
            error={errors.artist?.message}
          />
          <Field
            label="Genre"
            {...form.register('genre')}
            maxLength={50}
            autoComplete="off"
            error={errors.genre?.message}
          />
          <FormError message={save.error?.message} />
          <Button type="submit" disabled={save.isPending} className="w-fit">
            {save.isPending ? 'Saving…' : 'Save'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
