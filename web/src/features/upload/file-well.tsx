import { useEffect, useId, useRef, useState, type DragEvent, type RefCallback } from 'react'

import { FieldNotes } from '@/components/field-notes'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { describedBy } from '@/lib/described-by'
import { clock, megabytes } from '@/lib/format'

const isMp3 = (file: File) => file.type === 'audio/mpeg' || /\.mp3$/i.test(file.name)

type FileWellProps = {
  file: File | undefined
  length: number
  hint: string
  error?: string
  onChoose: (file: File | undefined) => void
  onRefuse: () => void
  inputRef: RefCallback<HTMLInputElement>
}

function useDrop(onChoose: (file: File) => void, onRefuse: () => void) {
  const [over, setOver] = useState(false)
  return {
    'data-over': over || undefined,
    onDragOver: (event: DragEvent) => {
      event.preventDefault()
      setOver(true)
    },
    onDragLeave: () => setOver(false),
    onDrop: (event: DragEvent) => {
      event.preventDefault()
      setOver(false)
      const [file, ...rest] = Array.from(event.dataTransfer.files)
      if (file && rest.length === 0 && isMp3(file)) onChoose(file)
      else onRefuse()
    },
  }
}

type ChosenFileProps = {
  id: string
  file: File
  length: number
  notes: string | undefined
  onChange: () => void
}

function ChosenFile({ id, file, length, notes, onChange }: ChosenFileProps) {
  return (
    <div className="file-well-chosen">
      <span id={`${id}-name`} className="tape file-well-name">
        {file.name}
      </span>
      <span className="file-well-facts">
        <span>{megabytes(file.size)}</span>
        <span>{length ? clock(length) : '–:––'}</span>
      </span>
      <Button
        type="button"
        variant="secondary"
        aria-describedby={[`${id}-name`, notes].filter(Boolean).join(' ')}
        onClick={onChange}
      >
        Change file
      </Button>
    </div>
  )
}

type FilePickProps = {
  id: string
  chosen: boolean
  error?: string
  notes: string | undefined
  inputRef: RefCallback<HTMLInputElement>
  onChoose: (file: File | undefined) => void
}

function FilePick({ id, chosen, error, notes, inputRef, onChoose }: FilePickProps) {
  return (
    <span className="file-pick" data-chosen={chosen || undefined}>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="audio/mpeg,.mp3"
        className="file-well-input"
        tabIndex={chosen ? -1 : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={notes}
        onChange={(event) => onChoose(event.target.files?.[0])}
      />
      {!chosen && (
        <span className="btn" data-variant="secondary" aria-hidden>
          <span className="btn-face">Choose file</span>
        </span>
      )}
    </span>
  )
}

export function FileWell({
  file,
  length,
  hint,
  error,
  onChoose,
  onRefuse,
  inputRef,
}: FileWellProps) {
  const id = useId()
  const input = useRef<HTMLInputElement | null>(null)
  const drop = useDrop(onChoose, onRefuse)
  const notes = describedBy(id, { hint, error })

  useEffect(() => {
    if (!file && input.current) input.current.value = ''
  }, [file])

  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={id}>MP3 file</Label>
      <div role="group" aria-label="Drop an MP3 file" className="file-well" {...drop}>
        <FilePick
          id={id}
          chosen={Boolean(file)}
          error={error}
          notes={notes}
          inputRef={(element) => {
            input.current = element
            inputRef(element)
          }}
          onChoose={onChoose}
        />
        {file ? (
          <ChosenFile
            id={id}
            file={file}
            length={length}
            notes={notes}
            onChange={() => input.current?.click()}
          />
        ) : (
          <p className="file-well-prompt">or drop an MP3 here</p>
        )}
      </div>
      <FieldNotes id={id} hint={hint} error={error} />
    </div>
  )
}
