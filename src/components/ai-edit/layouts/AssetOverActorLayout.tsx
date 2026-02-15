import React, { useEffect } from 'react';
import { AbsoluteFill, Img, Video, useVideoConfig } from 'remotion';

interface AssetOverActorLayoutProps {
  actorVideoSrc: string;
  assetSrc?: string;
  assetType: 'image' | 'video';
  startTimestamp: number;
  endTimestamp?: number;
}

export const AssetOverActorLayout: React.FC<AssetOverActorLayoutProps> = ({
  actorVideoSrc,
  assetSrc,
  assetType,
  startTimestamp,
  endTimestamp
}) => {
  const { fps } = useVideoConfig();
  
  // Log props for debugging
  useEffect(() => {
    console.log('AssetOverActorLayout props:', { 
      actorVideoSrc, 
      assetSrc,
      assetType,
      startTimestamp, 
      endTimestamp
    });
  }, [actorVideoSrc, assetSrc, assetType, startTimestamp, endTimestamp]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#F5F5F5' }}>
      {/* Full screen actor */}
      <Video
        src={actorVideoSrc}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover'
        }}
      />
      
      {/* Asset overlay */}
      {assetSrc && (
        <div style={{
          position: 'absolute',
          width: '60%',
          height: '35%',
          top: '20%',
          left: '20%',
          backgroundColor: 'white',
          borderRadius: '8px',
          overflow: 'hidden',
          boxShadow: '0 4px 8px rgba(0, 0, 0, 0.2)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '5px'
        }}>
          {assetType === 'image' ? (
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
          )}
        </div>
      )}
    </AbsoluteFill>
  );
};