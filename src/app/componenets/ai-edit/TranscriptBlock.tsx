'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Plus, X, FileVideo, FileImage, ChevronDown } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { toast } from '@/components/hooks/use-toast'
import { baseHeaders } from '@/utils/utils'

enum LayoutType {
  ACTOR_ONLY = 'ACTOR_ONLY',
  TOP_BOTTOM = 'TOP_BOTTOM',
  ASSET_ONLY = 'ASSET_ONLY',
  ASSET_OVER_ACTOR_BOXED = 'ASSET_OVER_ACTOR_BOXED'
}

enum RetrievalType {
  GENERATE = 'generate',
  SEARCH = 'search',
  USER_PROVIDED = 'user_provided'
}

interface Asset {
  id: string
  type: 'image' | 'video'
  url: string
  description: string
  filename: string
  retrievalType?: RetrievalType
}

interface TranscriptBlockData {
  id: string
  text: string
  start: string
  end: string
  assets: Asset[]
  layoutType: LayoutType
}

const LAYOUT_IMAGES = {
  [LayoutType.ACTOR_ONLY]: '/assets/layouts/actor-only.webp',
  [LayoutType.TOP_BOTTOM]: '/assets/layouts/top-bottom.webp',
  [LayoutType.ASSET_ONLY]: '/assets/layouts/asset-only.webp',
  [LayoutType.ASSET_OVER_ACTOR_BOXED]: '/assets/layouts/asset-over-actor.webp'
}

const LAYOUT_NAMES = {
  [LayoutType.ACTOR_ONLY]: 'Actor Only',
  [LayoutType.TOP_BOTTOM]: 'Asset Top, Actor Bottom',
  [LayoutType.ASSET_ONLY]: 'Asset Only',
  [LayoutType.ASSET_OVER_ACTOR_BOXED]: 'Asset Over Actor'
}

interface TranscriptBlockProps {
  block: TranscriptBlockData
  projectId: string
  jwtToken: string | null
  onBlockUpdate: (updatedBlock: TranscriptBlockData) => void
}

export default function TranscriptBlock({ block, projectId, jwtToken, onBlockUpdate }: TranscriptBlockProps) {
  const [showAddAssetDialog, setShowAddAssetDialog] = useState(false)
  const [showLayoutPopover, setShowLayoutPopover] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [selectedFilePreview, setSelectedFilePreview] = useState<string | null>(null)
  const [assetDescription, setAssetDescription] = useState('')
  
  // Handle file selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    
    if (!files || files.length === 0) return
    
    const file = files[0]
    const validImageTypes = ['image/jpeg', 'image/png', 'image/jpg']
    const validVideoTypes = ['video/mp4', 'video/quicktime', 'video/x-matroska']
    const validTypes = [...validImageTypes, ...validVideoTypes]
    
    if (!validTypes.includes(file.type)) {
      toast({
        title: 'Invalid file type',
        description: 'Please upload JPG, JPEG, PNG images or MP4, MOV, MKV videos',
        variant: 'destructive',
      })
      return
    }
    
    // Create a preview URL
    const previewUrl = URL.createObjectURL(file)
    setSelectedFile(file)
    setSelectedFilePreview(previewUrl)
    
    // Reset the input field
    e.target.value = ''
  }
  
  // Handle asset removal
  const handleRemoveAsset = async (assetId: string) => {
    // Don't allow removing the last asset
    if (block.assets.length <= 1) {
      toast({
        title: 'Cannot remove asset',
        description: 'Each transcript block must have at least one asset',
        variant: 'destructive',
      })
      return
    }
    
    try {
      // Call API to remove asset
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_ENDPOINT}/api/projects/${projectId}/remove-asset`,
        {
          method: 'DELETE',
          headers: {
            ...baseHeaders,
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ 
            asset_id: assetId,
            transcript_block_id: block.id
          }),
        }
      )
      
      if (!response.ok) {
        throw new Error('Failed to remove asset')
      }
      
      // Update local state
      const updatedBlock = {
        ...block,
        assets: block.assets.filter(asset => asset.id !== assetId)
      }
      
      onBlockUpdate(updatedBlock)
      
      toast({
        title: 'Asset removed',
        description: 'The asset has been removed successfully',
      })
    } catch (error) {
      console.error('Error removing asset:', error)
      toast({
        title: 'Failed to remove asset',
        description: error instanceof Error ? error.message : 'An unknown error occurred',
        variant: 'destructive',
      })
    }
  }
  
  // Handle layout change
  const handleLayoutChange = async (newLayout: LayoutType) => {
    try {
      // Call API to update layout
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_ENDPOINT}/api/projects/${projectId}/update-layout`,
        {
          method: 'PUT',
          headers: {
            ...baseHeaders,
            Authorization: `Bearer ${jwtToken}`,
          },
          body: JSON.stringify({ 
            transcript_block_id: block.id,
            layout_type: newLayout
          }),
        }
      )
      
      if (!response.ok) {
        throw new Error('Failed to update layout')
      }
      
      // Update local state
      const updatedBlock = {
        ...block,
        layoutType: newLayout
      }
      
      onBlockUpdate(updatedBlock)
      setShowLayoutPopover(false)
      
      toast({
        title: 'Layout updated',
        description: `Layout changed to ${LAYOUT_NAMES[newLayout]}`,
      })
    } catch (error) {
      console.error('Error updating layout:', error)
      toast({
        title: 'Failed to update layout',
        description: error instanceof Error ? error.message : 'An unknown error occurred',
        variant: 'destructive',
      })
    }
  }
  
  // Handle asset upload
  const handleUploadAsset = async () => {
    if (!selectedFile) {
      toast({
        title: 'No file selected',
        description: 'Please select a file to upload',
        variant: 'destructive',
      })
      return
    }
    
    if (!assetDescription.trim()) {
      toast({
        title: 'Description required',
        description: 'Please provide a description for the asset',
        variant: 'destructive',
      })
      return
    }
    
    setIsUploading(true)
    
    try {
      // Create FormData to upload the file
      const assetFormData = new FormData()
      assetFormData.append('file', selectedFile)
      assetFormData.append('project_id', projectId)
      assetFormData.append('description', assetDescription)
      assetFormData.append('transcript_block_id', block.id)
      
      // Determine file type
      const isImage = selectedFile.type.startsWith('image/')
      assetFormData.append('file_type', isImage ? 'image' : 'video')
      
      // Upload the asset
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_ENDPOINT}/api/projects/${projectId}/upload-asset`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${jwtToken}`,
          },
          body: assetFormData,
        }
      )
      
      if (!response.ok) {
        throw new Error('Failed to upload asset')
      }
      
      const data = await response.json()
      
      // Update local state with the new asset
      const newAsset: Asset = {
        id: data.asset_id,
        type: isImage ? 'image' : 'video',
        url: data.url,
        description: assetDescription,
        filename: selectedFile.name,
        retrievalType: RetrievalType.USER_PROVIDED
      }
      
      const updatedBlock = {
        ...block,
        assets: [...block.assets, newAsset]
      }
      
      onBlockUpdate(updatedBlock)
      
      // Reset states
      setSelectedFile(null)
      setSelectedFilePreview(null)
      setAssetDescription('')
      setShowAddAssetDialog(false)
      
      toast({
        title: 'Asset uploaded',
        description: 'The asset has been uploaded successfully',
      })
    } catch (error) {
      console.error('Error uploading asset:', error)
      toast({
        title: 'Upload failed',
        description: error instanceof Error ? error.message : 'An unknown error occurred',
        variant: 'destructive',
      })
    } finally {
      setIsUploading(false)
    }
  }
  
  return (
    <Card className="mb-4 overflow-hidden hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex flex-col space-y-2">
          {/* Transcript text and timing */}
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <p className="font-medium text-sm">{block.text}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {block.start} - {block.end}
              </p>
            </div>
            
            {/* Layout selector */}
            <Popover open={showLayoutPopover} onOpenChange={setShowLayoutPopover}>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="ml-2 flex gap-2 items-center">
                  <div className="w-5 h-5 relative overflow-hidden rounded-sm">
                    <Image 
                      src={LAYOUT_IMAGES[block.layoutType]} 
                      alt={`Layout: ${LAYOUT_NAMES[block.layoutType]}`}
                      width={20}
                      height={20}
                      className="object-cover"
                    />
                  </div>
                  <span className="text-xs hidden sm:inline">{LAYOUT_NAMES[block.layoutType]}</span>
                  <ChevronDown className="h-3 w-3" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-2" align="end">
                <div className="grid grid-cols-2 gap-2">
                  {Object.values(LayoutType).map((layout) => (
                    <Button
                      key={layout}
                      variant={block.layoutType === layout ? "default" : "outline"}
                      size="sm"
                      className="flex flex-col p-2 h-auto items-center justify-center"
                      onClick={() => handleLayoutChange(layout)}
                    >
                      <div className="w-20 h-20 relative mb-1 overflow-hidden rounded">
                        <Image 
                          src={LAYOUT_IMAGES[layout]} 
                          alt={LAYOUT_NAMES[layout]}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <span className="text-xs text-center">{LAYOUT_NAMES[layout]}</span>
                    </Button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>
          
          {/* Assets list */}
          <div className="mt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium">Assets</span>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-6 w-6" 
                onClick={() => setShowAddAssetDialog(true)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="flex gap-2 overflow-x-auto pb-2">
              {block.assets.map((asset) => (
                <div key={asset.id} className="relative flex-shrink-0 w-16 h-16 bg-muted rounded overflow-hidden">
                  {asset.type === 'image' ? (
                    <Image 
                      src={asset.url} 
                      alt={asset.description}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <video 
                      src={asset.url}
                      className="w-full h-full object-cover"
                    />
                  )}
                  
                  {/* Asset type indicator */}
                  <div className="absolute top-0.5 left-0.5 bg-background/80 rounded-full p-0.5">
                    {asset.type === 'image' ? (
                      <FileImage className="h-3 w-3 text-primary" />
                    ) : (
                      <FileVideo className="h-3 w-3 text-primary" />
                    )}
                  </div>
                  
                  {/* Remove button */}
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-0.5 right-0.5 h-5 w-5 rounded-full opacity-70 hover:opacity-100"
                    onClick={() => handleRemoveAsset(asset.id)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
      
      {/* Add Asset Dialog */}
      <Dialog open={showAddAssetDialog} onOpenChange={setShowAddAssetDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Asset to Transcript Block</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {selectedFilePreview ? (
              <div className="relative w-full h-48 mx-auto bg-muted rounded overflow-hidden">
                {selectedFile?.type.startsWith('image/') ? (
                  <Image 
                    src={selectedFilePreview} 
                    alt="Preview"
                    fill
                    className="object-contain"
                  />
                ) : (
                  <video 
                    src={selectedFilePreview} 
                    controls 
                    className="w-full h-full object-contain"
                  />
                )}
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2 rounded-full"
                  onClick={() => {
                    URL.revokeObjectURL(selectedFilePreview);
                    setSelectedFile(null);
                    setSelectedFilePreview(null);
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div 
                className="border-2 border-dashed border-gray-300 rounded-md p-12 text-center cursor-pointer hover:border-primary transition-colors"
                onClick={() => document.getElementById('asset-upload-input')?.click()}
              >
                <input 
                  type="file" 
                  id="asset-upload-input" 
                  className="hidden" 
                  accept="image/jpeg,image/png,image/jpg,video/mp4,video/quicktime,video/x-matroska" 
                  onChange={handleFileSelect}
                />
                <Plus className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                <p className="text-sm font-medium">Click to upload</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Upload JPG, PNG images or MP4, MOV, MKV videos
                </p>
              </div>
            )}
            
            {selectedFile && (
              <div className="space-y-2">
                <label htmlFor="asset-description" className="text-sm font-medium">
                  Asset Description
                </label>
                <textarea
                  id="asset-description"
                  value={assetDescription}
                  onChange={(e) => setAssetDescription(e.target.value)}
                  placeholder="Describe this asset..."
                  className="w-full p-2 rounded-md border text-sm resize-none h-20"
                />
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddAssetDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleUploadAsset} 
              disabled={isUploading || !selectedFile || !assetDescription.trim()}
            >
              {isUploading ? 'Uploading...' : 'Upload Asset'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
