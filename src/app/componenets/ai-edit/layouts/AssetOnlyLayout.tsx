// components/ai-edit/layouts/AssetOnlyLayout.tsx
import React, { useEffect } from 'react';
import { AbsoluteFill, Img, Video, useVideoConfig } from 'remotion';

interface AssetOnlyLayoutProps {
  actorVideoSrc: string; // Added actor video source for audio
  assetSrc?: string;
  assetType: 'image' | 'video';
  startTimestamp: number;
  endTimestamp?: number;
}

export const AssetOnlyLayout: React.FC<AssetOnlyLayoutProps> = ({
  actorVideoSrc, // Include actor video for audio
  assetSrc,
  assetType,
  startTimestamp,
  endTimestamp
}) => {
  const { fps } = useVideoConfig();
  
  // Log props for debugging
  useEffect(() => {
    console.log('AssetOnlyLayout props:', { 
      actorVideoSrc,
      assetSrc,
      assetType,
      startTimestamp, 
      endTimestamp
    });
  }, [actorVideoSrc, assetSrc, assetType, startTimestamp, endTimestamp]);

  return (
    <AbsoluteFill style={{ 
      backgroundColor: '#F5F5F5',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '20px'
    }}>
      {/* Hidden actor video for audio only - zero opacity */}
      <div style={{ 
        position: 'absolute', 
        width: '1px', 
        height: '1px', 
        overflow: 'hidden',
        opacity: 0
      }}>
        <Video
          src={actorVideoSrc}
          style={{
            width: '100%',
            height: '100%'
          }}
          muted={false} // Ensure audio plays
        />
      </div>
      
      {/* Asset display */}
      {assetSrc ? (
        assetType === 'image' ? (
          <Img
            src={assetSrc}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain'
            }}
          />
        ) : (
          <Video
            src={assetSrc}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain'
            }}
            muted={true} // Mute asset video since we want actor audio
          />
        )
      ) : (
        <div style={{ 
          width: '80%', 
          height: '80%', 
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#E0E0E0',
          borderRadius: '8px'
        }}>
          No asset available
        </div>
      )}
    </AbsoluteFill>
  );
};