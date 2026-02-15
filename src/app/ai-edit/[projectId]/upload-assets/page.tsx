'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Upload, X, FileVideo, FileImage, ArrowRight, Loader2, Sparkles } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { toast } from '@/components/hooks/use-toast'
import { API_BASE } from '@/utils/utils'

interface AssetItem {
  file: File
  description: string
  previewUrl: string
  id: string
  type: 'image' | 'video'
  backendIndex?: number // index in backend project.assets after upload
}

export default function UploadAssetsPage({ params }: { params: { projectId: string } }) {
  const router = useRouter()
  const [mainVideo, setMainVideo] = useState<File | null>(null)
  const [mainVideoPreview, setMainVideoPreview] = useState<string | null>(null)
  const [isUploadingARoll, setIsUploadingARoll] = useState(false)
  const [aRollUploaded, setARollUploaded] = useState(false)
  const [isUploadingAssets, setIsUploadingAssets] = useState(false)
  const [assetsUploaded, setAssetsUploaded] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [assetsProcessed, setAssetsProcessed] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [assets, setAssets] = useState<AssetItem[]>([])

  // Handle main video selection
  const handleMainVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    const file = files[0]
    const validTypes = ['video/mp4', 'video/quicktime', 'video/x-matroska']

    if (!validTypes.includes(file.type)) {
      toast({ title: 'Invalid file type', description: 'Please upload MP4, MOV or MKV video files only', variant: 'destructive' })
      return
    }

    const previewUrl = URL.createObjectURL(file)
    setMainVideo(file)
    setMainVideoPreview(previewUrl)
    setARollUploaded(false) // reset since new file chosen
    e.target.value = ''
  }

  // Handle asset file selection
  const handleAssetSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    const file = files[0]
    const validImageTypes = ['image/jpeg', 'image/png', 'image/jpg']
    const validVideoTypes = ['video/mp4', 'video/quicktime', 'video/x-matroska']
    const validTypes = [...validImageTypes, ...validVideoTypes]

    if (!validTypes.includes(file.type)) {
      toast({ title: 'Invalid file type', description: 'Please upload JPG, PNG images or MP4, MOV, MKV videos', variant: 'destructive' })
      return
    }

    const type = validImageTypes.includes(file.type) ? 'image' : 'video'
    const previewUrl = URL.createObjectURL(file)

    setAssets(prev => [...prev, {
      file,
      description: '',
      previewUrl,
      id: Math.random().toString(36).substring(2),
      type,
    }])
    setAssetsUploaded(false)
    setAssetsProcessed(false)
    e.target.value = ''
  }

  const handleDescriptionChange = (id: string, description: string) => {
    setAssets(prev => prev.map(a => a.id === id ? { ...a, description } : a))
  }

  const handleRemoveAsset = (id: string) => {
    setAssets(prev => {
      const toRemove = prev.find(a => a.id === id)
      if (toRemove) URL.revokeObjectURL(toRemove.previewUrl)
      return prev.filter(a => a.id !== id)
    })
    setAssetsUploaded(false)
    setAssetsProcessed(false)
  }

  // Upload A-roll to backend
  const handleUploadARoll = async () => {
    if (!mainVideo) return
    setIsUploadingARoll(true)
    try {
      const formData = new FormData()
      formData.append('file', mainVideo)

      const res = await fetch(`${API_BASE}/api/ai-edit/${params.projectId}/upload-a-roll`, {
        method: 'POST',
        body: formData,
      })
      if (!res.ok) throw new Error('Failed to upload main video')

      setARollUploaded(true)
      toast({ title: 'Video uploaded', description: 'Main video uploaded successfully' })
    } catch (err) {
      toast({ title: 'Upload failed', description: err instanceof Error ? err.message : 'Unknown error', variant: 'destructive' })
    } finally {
      setIsUploadingARoll(false)
    }
  }

  // Upload all assets to backend
  const handleUploadAssets = async () => {
    if (assets.length === 0) {
      setAssetsUploaded(true)
      setAssetsProcessed(true) // no assets = nothing to process
      return
    }
    setIsUploadingAssets(true)
    try {
      for (const asset of assets) {
        const formData = new FormData()
        formData.append('file', asset.file)

        const res = await fetch(`${API_BASE}/api/projects/${params.projectId}/assets`, {
          method: 'POST',
          body: formData,
        })
        if (!res.ok) throw new Error(`Failed to upload ${asset.file.name}`)
        const data = await res.json()
        asset.backendIndex = parseInt(data.asset_id)
      }

      setAssetsUploaded(true)
      toast({ title: 'Assets uploaded', description: `${assets.length} asset(s) uploaded` })
    } catch (err) {
      toast({ title: 'Upload failed', description: err instanceof Error ? err.message : 'Unknown error', variant: 'destructive' })
    } finally {
      setIsUploadingAssets(false)
    }
  }

  // Process assets (generate descriptions)
  const handleProcessAssets = async () => {
    if (assets.length === 0) {
      setAssetsProcessed(true)
      return
    }
    setIsProcessing(true)
    try {
      const res = await fetch(`${API_BASE}/api/ai-edit/${params.projectId}/process-assets`, { method: 'POST' })
      if (!res.ok) throw new Error('Failed to process assets')
      const data = await res.json()

      // Update local descriptions from backend
      const processed: Array<{ index: number; description: string }> = data.processed_assets || []
      setAssets(prev => {
        const updated = [...prev]
        for (const p of processed) {
          const match = updated.find(a => a.backendIndex === p.index)
          if (match && p.description) {
            match.description = p.description
          }
        }
        return updated
      })

      setAssetsProcessed(true)
      toast({ title: 'Assets processed', description: 'Descriptions generated. You can edit them below.' })
    } catch (err) {
      toast({ title: 'Processing failed', description: err instanceof Error ? err.message : 'Unknown error', variant: 'destructive' })
    } finally {
      setIsProcessing(false)
    }
  }

  // Save edited descriptions back
  const handleSaveDescriptions = async () => {
    const updates = assets
      .filter(a => a.backendIndex !== undefined)
      .map(a => ({ index: a.backendIndex!, description: a.description }))

    if (updates.length === 0) return

    try {
      const res = await fetch(`${API_BASE}/api/ai-edit/${params.projectId}/assets/descriptions`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates }),
      })
      if (!res.ok) throw new Error('Failed to save descriptions')
      toast({ title: 'Saved', description: 'Asset descriptions updated' })
    } catch (err) {
      toast({ title: 'Save failed', description: err instanceof Error ? err.message : 'Unknown error', variant: 'destructive' })
    }
  }

  // Generate (call llm-edit then go to preview)
  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      // Save any edited descriptions first
      await handleSaveDescriptions()

      const res = await fetch(`${API_BASE}/api/ai-edit/${params.projectId}/llm-edit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      if (!res.ok) throw new Error('AI processing failed')

      router.push(`/ai-edit/${params.projectId}/preview`)
    } catch (err) {
      toast({ title: 'Generation failed', description: err instanceof Error ? err.message : 'Unknown error', variant: 'destructive' })
      setIsGenerating(false)
    }
  }

  // Cleanup
  useEffect(() => {
    return () => {
      if (mainVideoPreview) URL.revokeObjectURL(mainVideoPreview)
      assets.forEach(a => URL.revokeObjectURL(a.previewUrl))
    }
  }, [mainVideoPreview, assets])

  const canGenerate = aRollUploaded && (assets.length === 0 || assetsProcessed)

  return (
    <div className="container mx-auto p-4 max-w-5xl">
      <h1 className="text-2xl font-bold mb-1">Upload Assets</h1>
      <p className="text-muted-foreground mb-8">Upload your main video and supporting assets for AI editing</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* A-roll */}
        <div>
          <h2 className="text-xl font-semibold mb-2">Main Video (A-roll)</h2>
          <p className="text-sm text-muted-foreground mb-4">9:16 ratio, up to 1 minute</p>

          <Card className="mb-4">
            <CardContent className="pt-6">
              {mainVideoPreview ? (
                <div className="relative aspect-[9/16] w-full max-w-xs mx-auto bg-black rounded-md overflow-hidden">
                  <video src={mainVideoPreview} className="w-full h-full object-contain" controls />
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2 rounded-full"
                    onClick={() => {
                      if (mainVideoPreview) URL.revokeObjectURL(mainVideoPreview)
                      setMainVideo(null)
                      setMainVideoPreview(null)
                      setARollUploaded(false)
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div
                  className="border-2 border-dashed border-gray-300 rounded-md p-12 flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-colors"
                  onClick={() => document.getElementById('main-video-input')?.click()}
                >
                  <Upload className="h-12 w-12 text-gray-400 mb-2" />
                  <p className="text-sm font-medium">Click to upload your main video</p>
                  <p className="text-xs text-muted-foreground mt-1">MP4, MOV, or MKV</p>
                  <input type="file" id="main-video-input" className="hidden" accept="video/mp4,video/quicktime,video/x-matroska" onChange={handleMainVideoSelect} />
                </div>
              )}
            </CardContent>
          </Card>

          {mainVideo && !aRollUploaded && (
            <Button onClick={handleUploadARoll} disabled={isUploadingARoll} className="w-full gap-2">
              {isUploadingARoll ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading...</> : <><Upload className="h-4 w-4" /> Upload Video</>}
            </Button>
          )}
          {aRollUploaded && (
            <p className="text-sm text-green-600 font-medium text-center">Video uploaded</p>
          )}
        </div>

        {/* Assets */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-semibold">Assets</h2>
              <p className="text-sm text-muted-foreground">Images/videos for editing overlays</p>
            </div>
            <Button variant="outline" onClick={() => document.getElementById('asset-input')?.click()}>
              Add Asset
              <input type="file" id="asset-input" className="hidden" accept="image/jpeg,image/png,image/jpg,video/mp4,video/quicktime,video/x-matroska" onChange={handleAssetSelect} />
            </Button>
          </div>

          {assets.length === 0 && (
            <Card className="mb-4 border-dashed">
              <CardContent className="p-8 flex flex-col items-center justify-center">
                <FileImage className="h-12 w-12 text-gray-400 mb-2" />
                <p className="text-sm font-medium text-center">No assets added yet</p>
                <p className="text-xs text-muted-foreground mt-1 text-center">Optional: add images or videos to enhance your main video</p>
              </CardContent>
            </Card>
          )}

          <div className="space-y-4 max-h-[500px] overflow-y-auto">
            {assets.map(asset => (
              <Card key={asset.id} className="overflow-hidden">
                <div className="flex flex-col sm:flex-row">
                  <div className="w-full sm:w-32 h-32 relative bg-gray-100 flex-shrink-0">
                    {asset.type === 'image' ? (
                      <Image src={asset.previewUrl} alt="Asset preview" fill className="object-cover" />
                    ) : (
                      <video src={asset.previewUrl} className="w-full h-full object-cover" />
                    )}
                    <div className="absolute top-1 right-1 bg-background rounded-full p-1">
                      {asset.type === 'image' ? <FileImage className="h-4 w-4 text-primary" /> : <FileVideo className="h-4 w-4 text-primary" />}
                    </div>
                  </div>
                  <div className="p-4 flex-grow">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-sm truncate max-w-[180px]">{asset.file.name}</h3>
                      <Button variant="ghost" size="icon" onClick={() => handleRemoveAsset(asset.id)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <Textarea
                      placeholder="Description (auto-generated or manual)..."
                      className="resize-none text-sm"
                      rows={2}
                      value={asset.description}
                      onChange={(e) => handleDescriptionChange(asset.id, e.target.value)}
                    />
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Upload + Process buttons for assets */}
          {assets.length > 0 && (
            <div className="mt-4 flex gap-2">
              {!assetsUploaded && (
                <Button onClick={handleUploadAssets} disabled={isUploadingAssets} variant="outline" className="flex-1 gap-2">
                  {isUploadingAssets ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading...</> : <><Upload className="h-4 w-4" /> Upload Assets</>}
                </Button>
              )}
              {assetsUploaded && !assetsProcessed && (
                <Button onClick={handleProcessAssets} disabled={isProcessing} variant="outline" className="flex-1 gap-2">
                  {isProcessing ? <><Loader2 className="h-4 w-4 animate-spin" /> Processing...</> : <><Sparkles className="h-4 w-4" /> Process Assets</>}
                </Button>
              )}
              {assetsProcessed && (
                <Button onClick={handleSaveDescriptions} variant="outline" className="flex-1 gap-2">
                  Save Descriptions
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      <Separator className="my-8" />

      {/* Generate button */}
      <div className="flex justify-end">
        <Button onClick={handleGenerate} disabled={!canGenerate || isGenerating} size="lg" className="gap-2">
          {isGenerating ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> AI is cooking...</>
          ) : (
            <><ArrowRight className="h-4 w-4" /> Generate</>
          )}
        </Button>
      </div>

      {!aRollUploaded && (
        <p className="text-sm text-muted-foreground text-right mt-2">Upload your A-roll video first to enable generation</p>
      )}
    </div>
  )
}
