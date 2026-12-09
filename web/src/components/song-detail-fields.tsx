import type { FieldErrors, UseFormRegisterReturn } from 'react-hook-form'

import { Field } from '@/components/field'
import { songDetailLimits, type SongDetail } from '@/lib/song-details'

const labels: Record<SongDetail, string> = { title: 'Title', artist: 'Artist', genre: 'Genre' }

type SongDetailFieldsProps = {
  register: (name: SongDetail) => UseFormRegisterReturn
  errors: FieldErrors<Record<SongDetail, string>>
}

export function SongDetailFields({ register, errors }: SongDetailFieldsProps) {
  return (Object.keys(labels) as SongDetail[]).map((name) => (
    <Field
      key={name}
      label={labels[name]}
      {...register(name)}
      maxLength={songDetailLimits[name]}
      autoComplete="off"
      error={errors[name]?.message}
    />
  ))
}
