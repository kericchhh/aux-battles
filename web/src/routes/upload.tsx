import { useState } from 'react'
import { Link } from 'react-router'

import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { UploadForm } from '@/features/upload/upload-form'
import { ProcessingList } from '@/features/upload/processing-list'

export function Upload() {
  const [uploads, setUploads] = useState<string[]>([])

  return (
    <div className="grid gap-8">
      <PageHeader
        title="Upload a song"
        description="Only upload tracks you have permission to store, process and play in battles."
        action={
          <Button variant="secondary" asChild>
            <Link to="/admin/songs">All songs</Link>
          </Button>
        }
      />
      <div className="grid items-start gap-5 lg:grid-cols-12">
        <UploadForm
          className="lg:col-span-7"
          onUploaded={(id) => setUploads((current) => [id, ...current])}
        />
        <ProcessingList uploads={uploads} className="lg:col-span-5" />
      </div>
    </div>
  )
}
