// components/ai-edit/video-preview/VideoPreviewComposition.tsx
import React, { useMemo, useCallback } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ActorOnlyLayout } from '../layouts/ActorOnlyLayout';
import { TopBottomLayout } from '../layouts/TopBottomLayout';
import { AssetOnlyLayout } from '../layouts/AssetOnlyLayout';
import { AssetOverActorLayout } from '../layouts/AssetOverActorLayout';
import { TranscriptBlock, EditingLayoutEnum, AssetType } from '@/types/ai-edit';

interface VideoPreviewCompositionProps {
  transcriptBlocks: TranscriptBlock[];
  actorVideoSrc: string;
  fps: number;
}

export const VideoPreviewComposition: React.FC<VideoPreviewCompositionProps> = ({ 
  transcriptBlocks, 
  actorVideoSrc,
  fps = 30
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  
  // Current time in seconds (precise calculation)
  const currentTimeInSeconds = frame / fps;
  
  // Debug information
  const debugInfo = useMemo(() => {
    return {
      frame,
      fps,
      currentTimeInSeconds,
      durationInFrames,
      totalBlocks: transcriptBlocks.length
    };
  }, [frame, fps, currentTimeInSeconds, durationInFrames, transcriptBlocks.length]);
  
  console.log('VideoPreviewComposition debugInfo:', debugInfo);
  
  // Find the active transcript block based on current time
  const activeBlock = useMemo(() => {
    const block = transcriptBlocks.find(block => 
      currentTimeInSeconds >= block.start && 
      currentTimeInSeconds < block.end
    );
    
    console.log('Active block at time', currentTimeInSeconds, block ? 
      `Block ${block.line_number} (${block.start}s-${block.end}s)` : 
      'No block found');
    
    return block;
  }, [transcriptBlocks, currentTimeInSeconds]);
  
  // If no active block found, show default empty state
  if (!activeBlock) {
    return (
      <AbsoluteFill style={{ 
        backgroundColor: '#f0f0f0',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <div style={{ textAlign: 'center', color: '#666' }}>
          <p>No transcript block for this timestamp ({currentTimeInSeconds.toFixed(2)}s)</p>
          <p style={{ fontSize: '12px', marginTop: '10px' }}>
            Frame: {frame}, FPS: {fps}, Duration: {durationInFrames} frames
          </p>
        </div>
      </AbsoluteFill>
    );
  }
  
  // Get asset details
  const asset = activeBlock.asset_used;
  const assetSrc = asset?.url || asset?.asset_url;
  const assetType = asset?.type === AssetType.IMAGE ? 'image' : 'video';
  
  // Log the layout and asset information
  console.log('Rendering layout:', {
    layout: activeBlock.editing_layout_used,
    hasAsset: !!asset,
    assetType: asset?.type,
    timeRange: `${activeBlock.start}s-${activeBlock.end}s`,
    words: activeBlock.words.join(' ')
  });
  
  // Render the appropriate layout based on the active block
  switch (activeBlock.editing_layout_used) {
    case EditingLayoutEnum.ACTOR_ONLY:
      return (
        <ActorOnlyLayout 
          actorVideoSrc={actorVideoSrc}
          startTimestamp={activeBlock.start}
          endTimestamp={activeBlock.end}
        />
      );
      
    case EditingLayoutEnum.TOP_BOTTOM:
      return (
        <TopBottomLayout 
          actorVideoSrc={actorVideoSrc}
          assetSrc={assetSrc}
          assetType={assetType}
          startTimestamp={activeBlock.start}
          endTimestamp={activeBlock.end}
        />
      );
      
    case EditingLayoutEnum.ASSET_ONLY:
    return (
        <AssetOnlyLayout 
        actorVideoSrc={actorVideoSrc} 
        assetSrc={assetSrc}
        assetType={assetType}
        startTimestamp={activeBlock.start}
        endTimestamp={activeBlock.end}
        />
    );
      
    case EditingLayoutEnum.ASSET_OVER_ACTOR_BOXED:
      return (
        <AssetOverActorLayout 
          actorVideoSrc={actorVideoSrc}
          assetSrc={assetSrc}
          assetType={assetType}
          startTimestamp={activeBlock.start}
          endTimestamp={activeBlock.end}
        />
      );
      
    default:
      // Fallback to actor only if unknown layout
      console.warn('Unknown layout type:', activeBlock.editing_layout_used);
      return (
        <ActorOnlyLayout 
          actorVideoSrc={actorVideoSrc}
          startTimestamp={activeBlock.start}
          endTimestamp={activeBlock.end}
        />
      );
  }
};