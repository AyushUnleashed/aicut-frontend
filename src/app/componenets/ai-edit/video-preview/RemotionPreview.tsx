import React, { useEffect, useRef, useState } from 'react';
import { Player } from '@remotion/player';
import { VideoPreviewComposition } from './VideoPreviewComposition';
import { TranscriptBlock } from '@/types/ai-edit';

interface RemotionPreviewProps {
  transcriptBlocks: TranscriptBlock[];
  actorVideoSrc: string;
  currentTime?: number;
  onTimeUpdate?: (time: number) => void;
  fps?: number;
}

export const RemotionPreview: React.FC<RemotionPreviewProps> = ({
  transcriptBlocks,
  actorVideoSrc,
  currentTime,
  onTimeUpdate,
  fps = 30
}) => {
  const playerRef = useRef<any>(null);
  const [compositionDuration, setCompositionDuration] = useState<number>(0);
  
  // Calculate the total duration of the video in frames
  useEffect(() => {
    if (transcriptBlocks.length === 0) {
      setCompositionDuration(0);
      return;
    }
    
    // Find the end time of the last block
    const lastBlockEnd = Math.max(...transcriptBlocks.map(block => block.end || 0));
    setCompositionDuration(Math.ceil(lastBlockEnd * fps) + fps); // Add one second buffer
  }, [transcriptBlocks, fps]);
  
  // Sync with current time if provided
  useEffect(() => {
    if (currentTime !== undefined && playerRef.current) {
      const frameToSeek = Math.floor(currentTime * fps);
      playerRef.current.seekTo(frameToSeek);
    }
  }, [currentTime, fps]);
  
  // No blocks or invalid data
  if (transcriptBlocks.length === 0 || compositionDuration === 0) {
    return (
      <div className="aspect-[9/16] w-full bg-gray-100 rounded-lg flex items-center justify-center">
        <p className="text-gray-500">No transcript data available for preview</p>
      </div>
    );
  }
  
  return (
    <div className="w-full h-full">
      <Player
        ref={playerRef}
        component={VideoPreviewComposition}
        inputProps={{
          transcriptBlocks,
          actorVideoSrc,
          fps,
        }}
        durationInFrames={compositionDuration}
        fps={fps}
        compositionWidth={1080}
        compositionHeight={1920}
        style={{
          width: '100%',
          height: '100%'
        }}
        controls
        autoPlay={false}
        loop
        clickToPlay
        allowFullscreen
      />
    </div>
  );
};