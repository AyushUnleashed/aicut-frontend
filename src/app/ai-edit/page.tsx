'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { API_BASE } from '@/utils/utils'

export default function AIEditIndexPage() {
  const router = useRouter()
  const [isCreating, setIsCreating] = useState(false)

  const handleNewProject = async () => {
    setIsCreating(true)
    try {
      const res = await fetch(`${API_BASE}/api/ai-edit/projects`, { method: 'POST' })
      if (!res.ok) throw new Error('Failed to create project')
      const data = await res.json()
      router.push(`/ai-edit/${data.project_id}/upload-assets`)
    } catch (err) {
      console.error('Failed to create project:', err)
      setIsCreating(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold">AI Edit</h1>
        <p className="text-muted-foreground">Upload raw footage and let AI make it engaging</p>
        <button
          onClick={handleNewProject}
          disabled={isCreating}
          className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50"
        >
          {isCreating ? 'Creating...' : 'New Project'}
        </button>
      </div>
    </div>
  )
}
