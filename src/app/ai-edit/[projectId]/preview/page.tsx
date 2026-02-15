'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import { FileVideo, FileImage, Download, Pencil, Check, Loader2, AlertTriangle, Plus, X, Layout, Upload, Search } from 'lucide-react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { toast } from '@/components/hooks/use-toast'
import { Badge } from '@/components/ui/badge'
import { API_BASE, baseHeaders } from '@/utils/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { calculateVideoDuration } from '@/utils/video-utils'
import { EditingLayoutEnum, RetrievalType, AssetType, Asset, TranscriptBlock, TranscriptWithTools } from '@/types/ai-edit'

// Dynamically import the Remotion preview component
const RemotionPreview = dynamic(
  () => import('@/components/ai-edit/video-preview/RemotionPreview').then(mod => mod.RemotionPreview),
  { ssr: false, loading: () => <div className="h-full flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div> }
)

// Layout display names
const layoutNames: Record<EditingLayoutEnum, string> = {
  [EditingLayoutEnum.ACTOR_ONLY]: 'Actor Only',
  [EditingLayoutEnum.TOP_BOTTOM]: 'Top/Bottom',
  [EditingLayoutEnum.ASSET_ONLY]: 'Asset Only',
  [EditingLayoutEnum.ASSET_OVER_ACTOR_BOXED]: 'Asset Over Actor',
}

const isAssetRequiredForLayout = (layout: EditingLayoutEnum): boolean => {
  return layout !== EditingLayoutEnum.ACTOR_ONLY
}

const getAssetImageUrl = (asset?: Asset): string => {
  if (!asset) return ''
  return asset.asset_url || asset.url || ''
}

export default function PreviewPage({ params }: { params: { projectId: string } }) {
  const router = useRouter()
  const [transcript, setTranscript] = useState<TranscriptWithTools | null>(null)
  const [aRollUrl, setARollUrl] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeAssetDialog, setActiveAssetDialog] = useState<number | null>(null)
  const [previewMode, setPreviewMode] = useState<'original' | 'preview'>('preview')
  const [currentTime, setCurrentTime] = useState(0)
  const [videoFps] = useState(30)
  const [videoDuration, setVideoDuration] = useState(0)
  const videoRef = useRef<HTMLVideoElement>(null)

  // Toggles (default ON from backend)
  const [generateImagesWithAi, setGenerateImagesWithAi] = useState(true)
  const [useSearchForImage, setUseSearchForImage] = useState(true)

  // Fetch transcript data on mount
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const res = await fetch(`${API_BASE}/api/ai-edit/${params.projectId}/transcript`, {
          headers: baseHeaders,
        })

        if (!res.ok) throw new Error('Failed to fetch transcript data')

        const data = await res.json()
        setTranscript(data.transcript_with_tools)
        setARollUrl(data.a_roll_asset_url)
      } catch (err) {
        console.error('Error fetching transcript:', err)
        setError('Failed to load transcript data. Please try again.')
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [params.projectId])

  // Calculate duration from transcript
  useEffect(() => {
    if (transcript && transcript.transcript_blocks.length > 0) {
      setVideoDuration(calculateVideoDuration(transcript.transcript_blocks))
    }
  }, [transcript])

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = Math.floor(seconds % 60)
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const handleLayoutChange = (blockIndex: number, newLayout: EditingLayoutEnum) => {
    if (!transcript) return

    const updatedBlocks = [...transcript.transcript_blocks]
    const block = updatedBlocks[blockIndex]

    if (newLayout !== EditingLayoutEnum.ACTOR_ONLY && !block.asset_used) {
      updatedBlocks[blockIndex] = {
        ...block,
        editing_layout_used: newLayout,
        asset_retrieval_type: RetrievalType.GENERATE,
        asset_retrieval_input: block.words.join(' ').substring(0, 50),
      }
    } else {
      updatedBlocks[blockIndex] = { ...block, editing_layout_used: newLayout }
    }

    setTranscript({ ...transcript, transcript_blocks: updatedBlocks })
  }

  const handleRemoveAsset = (blockIndex: number) => {
    if (!transcript) return

    const updatedBlocks = [...transcript.transcript_blocks]
    updatedBlocks[blockIndex] = {
      ...updatedBlocks[blockIndex],
      asset_retrieval_type: undefined as unknown as RetrievalType,
      asset_retrieval_input: '',
      asset_used: undefined,
      editing_layout_used: EditingLayoutEnum.ACTOR_ONLY,
    }

    setTranscript({ ...transcript, transcript_blocks: updatedBlocks })
    toast({ title: 'Asset removed', description: 'Layout changed to Actor Only' })
  }

  const handleSaveTranscript = async () => {
    if (!transcript) return

    try {
      const res = await fetch(`${API_BASE}/api/ai-edit/${params.projectId}/update-transcript`, {
        method: 'POST',
        headers: baseHeaders,
        body: JSON.stringify(transcript),
      })
      if (!res.ok) throw new Error('Failed to save')
      toast({ title: 'Saved', description: 'Transcript changes saved' })
    } catch (err) {
      toast({ title: 'Save failed', description: err instanceof Error ? err.message : 'Unknown error', variant: 'destructive' })
    }
  }

  const handleRegenerate = async () => {
    setIsProcessing(true)
    try {
      const res = await fetch(`${API_BASE}/api/ai-edit/${params.projectId}/llm-edit`, {
        method: 'POST',
        headers: baseHeaders,
        body: JSON.stringify({
          generate_images_with_ai: generateImagesWithAi,
          use_search_for_image: useSearchForImage,
        }),
      })
      if (!res.ok) throw new Error('Regeneration failed')
      const data = await res.json()
      setTranscript(data.transcript_with_tools)
      setARollUrl(data.a_roll_asset_url)
      toast({ title: 'Regenerated', description: 'Edit plan updated with new settings' })
    } catch (err) {
      toast({ title: 'Regeneration failed', description: err instanceof Error ? err.message : 'Unknown error', variant: 'destructive' })
    } finally {
      setIsProcessing(false)
    }
  }

  const seekToTime = (seconds: number) => {
    if (previewMode === 'original' && videoRef.current) {
      videoRef.current.currentTime = seconds
      videoRef.current.play()
    } else {
      setCurrentTime(seconds)
    }
  }

  const updateAsset = (blockIndex: number, assetType: RetrievalType, input?: string) => {
    if (!transcript) return

    const updatedBlocks = [...transcript.transcript_blocks]
    const block = updatedBlocks[blockIndex]

    updatedBlocks[blockIndex] = {
      ...block,
      asset_retrieval_type: assetType,
      asset_retrieval_input: input || block.words.join(' ').substring(0, 30),
    }

    setTranscript({ ...transcript, transcript_blocks: updatedBlocks })
    setActiveAssetDialog(null)
    toast({ title: 'Asset updated', description: 'Change will apply on next generation' })
  }

  if (isLoading) {
    return (
      <div className="container mx-auto p-4 flex items-center justify-center min-h-[50vh]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <h3 className="text-lg font-medium">Loading project data...</h3>
        </div>
      </div>
    )
  }

  if (error && !transcript) {
    return (
      <div className="container mx-auto p-4">
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button onClick={() => router.push(`/ai-edit/${params.projectId}/upload-assets`)}>
          Back to Upload
        </Button>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 h-[calc(100vh-2rem)]">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold">AI Edit Preview</h1>
          <p className="text-muted-foreground text-sm">Review and customize layouts and assets per line</p>
        </div>
        <div className="flex gap-2 items-center">
          {/* Toggles */}
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={generateImagesWithAi}
              onChange={(e) => setGenerateImagesWithAi(e.target.checked)}
              className="rounded"
            />
            Generate with AI
          </label>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={useSearchForImage}
              onChange={(e) => setUseSearchForImage(e.target.checked)}
              className="rounded"
            />
            Use Search
          </label>
          <Separator orientation="vertical" className="h-6" />
          <Button variant="outline" size="sm" onClick={handleRegenerate} disabled={isProcessing} className="gap-1">
            {isProcessing ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
            Regenerate
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-8rem)]">
        {/* Left: Transcript blocks */}
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Transcript & Assets</h2>
            <Button variant="outline" size="sm" onClick={handleSaveTranscript} className="gap-1">
              <Check className="h-3.5 w-3.5" /> Save
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 space-y-3">
            {!transcript || transcript.transcript_blocks.length === 0 ? (
              <Card className="p-8 flex flex-col items-center justify-center">
                <AlertTriangle className="h-12 w-12 text-amber-500 mb-2" />
                <p className="text-center">No transcript data available</p>
              </Card>
            ) : (
              transcript.transcript_blocks.map((block, index) => (
                <Card key={`block-${index}`} className="overflow-hidden hover:shadow-md transition-shadow">
                  <div className="flex flex-col">
                    {/* Text + timestamp */}
                    <div className="p-3 cursor-pointer border-b" onClick={() => seekToTime(block.start)}>
                      <div className="flex justify-between items-center mb-1">
                        <Badge variant="outline" className="text-xs">
                          {formatTime(block.start)} - {formatTime(block.end)}
                        </Badge>
                        <span className="text-xs text-muted-foreground">Line {block.line_number}</span>
                      </div>
                      <p className="text-sm">{block.words.join(' ')}</p>
                    </div>

                    {/* Layout + Asset */}
                    <div className="p-3 grid grid-cols-2 gap-3">
                      {/* Layout picker */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-medium">Layout</span>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0"><Pencil className="h-3 w-3" /></Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-52 p-2" align="end">
                              {Object.values(EditingLayoutEnum).map((layout) => (
                                <div
                                  key={layout}
                                  className={`p-2 rounded cursor-pointer hover:bg-muted text-sm ${block.editing_layout_used === layout ? 'bg-muted font-medium' : ''}`}
                                  onClick={() => handleLayoutChange(index, layout)}
                                >
                                  {layoutNames[layout]}
                                </div>
                              ))}
                            </PopoverContent>
                          </Popover>
                        </div>
                        <div className="bg-muted rounded p-2 text-center text-xs font-medium">
                          {layoutNames[block.editing_layout_used] || 'Actor Only'}
                        </div>
                      </div>

                      {/* Asset */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-medium">Asset</span>
                          <div className="flex gap-0.5">
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setActiveAssetDialog(index)}>
                              <Plus className="h-3 w-3" />
                            </Button>
                            {block.asset_used && (
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-red-500" onClick={() => handleRemoveAsset(index)}>
                                <X className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        </div>

                        {block.asset_used ? (
                          <div className="aspect-video relative bg-gray-100 rounded overflow-hidden">
                            {block.asset_used.type === AssetType.IMAGE ? (
                              <Image
                                src={getAssetImageUrl(block.asset_used)}
                                alt={block.asset_used.description || 'Asset'}
                                width={200}
                                height={113}
                                className="object-cover w-full h-full"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gray-800 text-white">
                                <FileVideo className="h-6 w-6" />
                              </div>
                            )}
                            <Badge variant="secondary" className="absolute bottom-1 left-1 text-[10px]">
                              {block.asset_retrieval_type === RetrievalType.USER_PROVIDED ? 'Uploaded' :
                               block.asset_retrieval_type === RetrievalType.GENERATE ? 'AI' : 'Search'}
                            </Badge>
                          </div>
                        ) : (
                          <div
                            className={`aspect-video flex flex-col items-center justify-center bg-gray-50 rounded border border-dashed cursor-pointer hover:bg-gray-100 ${
                              isAssetRequiredForLayout(block.editing_layout_used) ? 'border-amber-300 bg-amber-50' : ''
                            }`}
                            onClick={() => setActiveAssetDialog(index)}
                          >
                            <Plus className="h-5 w-5 text-gray-400" />
                            <p className="text-[10px] text-gray-500 mt-0.5">
                              {isAssetRequiredForLayout(block.editing_layout_used) ? 'Asset needed' : 'Add asset'}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* Right: Video preview */}
        <div className="flex flex-col h-full">
          <div className="mb-3">
            <Tabs value={previewMode} onValueChange={(v) => setPreviewMode(v as 'original' | 'preview')} className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="preview" className="gap-2"><Layout className="h-4 w-4" /> Edited</TabsTrigger>
                <TabsTrigger value="original" className="gap-2"><FileVideo className="h-4 w-4" /> Original</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="bg-black rounded-lg overflow-hidden aspect-[9/16] w-full max-w-md mx-auto mb-4">
            {previewMode === 'original' ? (
              aRollUrl ? (
                <video ref={videoRef} src={aRollUrl} className="w-full h-full object-contain" controls />
              ) : (
                <div className="h-full flex items-center justify-center">
                  <p className="text-gray-400">No video available</p>
                </div>
              )
            ) : (
              aRollUrl && transcript ? (
                <RemotionPreview
                  transcriptBlocks={transcript.transcript_blocks}
                  actorVideoSrc={aRollUrl}
                  currentTime={currentTime}
                  onTimeUpdate={setCurrentTime}
                  fps={videoFps}
                />
              ) : (
                <div className="h-full flex items-center justify-center">
                  <p className="text-gray-400">
                    {!aRollUrl ? 'Missing main video' : 'Missing transcript data'}
                  </p>
                </div>
              )
            )}
          </div>

          <Card className="flex-1">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" className="w-full" onClick={() => router.push(`/ai-edit/${params.projectId}/upload-assets`)}>
                Back to Upload
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Asset dialog */}
      {activeAssetDialog !== null && (
        <Dialog open={activeAssetDialog !== null} onOpenChange={() => setActiveAssetDialog(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add or Change Asset</DialogTitle>
              <DialogDescription>Choose how to get an asset for this segment.</DialogDescription>
            </DialogHeader>

            <Tabs defaultValue="generate" className="mt-4">
              <TabsList className="grid grid-cols-3 mb-4">
                <TabsTrigger value="generate">AI Generate</TabsTrigger>
                <TabsTrigger value="search">Search</TabsTrigger>
                <TabsTrigger value="upload">Uploaded</TabsTrigger>
              </TabsList>

              <TabsContent value="generate" className="space-y-3">
                <p className="text-sm">AI will generate an image based on the transcript line.</p>
                <Button onClick={() => updateAsset(activeAssetDialog, RetrievalType.GENERATE)} className="w-full">
                  Generate with AI
                </Button>
              </TabsContent>

              <TabsContent value="search" className="space-y-3">
                <p className="text-sm">Search for images with a keyword.</p>
                <div className="flex gap-2">
                  <input type="text" placeholder="e.g. mountain landscape" className="flex-1 p-2 border rounded text-sm" id="search-input" />
                  <Button onClick={() => {
                    const input = (document.getElementById('search-input') as HTMLInputElement)?.value
                    updateAsset(activeAssetDialog, RetrievalType.SEARCH, input)
                  }}>
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="upload" className="space-y-3">
                <p className="text-sm">Use an asset you already uploaded.</p>
                <div
                  className="border-2 border-dashed border-gray-300 rounded-md p-6 flex flex-col items-center cursor-pointer hover:border-primary transition-colors"
                  onClick={() => updateAsset(activeAssetDialog, RetrievalType.USER_PROVIDED)}
                >
                  <Upload className="h-8 w-8 text-gray-400 mb-1" />
                  <p className="text-sm">Use uploaded asset</p>
                </div>
              </TabsContent>
            </Tabs>

            <DialogFooter>
              <Button variant="outline" onClick={() => setActiveAssetDialog(null)}>Cancel</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
