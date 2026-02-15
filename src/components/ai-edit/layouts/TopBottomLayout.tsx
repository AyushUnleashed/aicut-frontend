import React, { useEffect } from 'react';
import { AbsoluteFill, Img, Video, useVideoConfig } from 'remotion';

interface TopBottomLayoutProps {
  actorVideoSrc: string;
  assetSrc?: string;
  assetType: 'image' | 'video';
  startTimestamp: number;
  endTimestamp?: number;
}

export const TopBottomLayout: React.FC<TopBottomLayoutProps> = ({
  actorVideoSrc,
  assetSrc,
  assetType,
  startTimestamp,
  endTimestamp
}) => {
  const { fps } = useVideoConfig();
  
  // Log props for debugging
  useEffect(() => {
    console.log('TopBottomLayout props:', { 
      actorVideoSrc, 
      assetSrc,
      assetType,
      startTimestamp, 
      endTimestamp
    });
  }, [actorVideoSrc, assetSrc, assetType, startTimestamp, endTimestamp]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#F5F5F5' }}>
      {/* Top half - Asset */}
      <div style={{ 
        width: '100%', 
        height: '50%', 
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        padding: '10px'
      }}>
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
            />
          )
        ) : (
          <div style={{ 
            width: '100%', 
            height: '100%', 
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: '#E0E0E0'
          }}>
            No asset available
          </div>
        )}
      </div>
      
      {/* Bottom half - Actor */}
      <div style={{ 
        width: '100%', 
        height: '50%', 
        position: 'absolute',
        bottom: 0,
        overflow: 'hidden'
      }}>
        <Video
          src={actorVideoSrc}
          style={{
            width: '100%',
            height: 'auto',
            objectFit: 'cover',
            objectPosition: 'center 50%' // Focus more on upper body/face
          }}
        />
      </div>
    </AbsoluteFill>
  );
};