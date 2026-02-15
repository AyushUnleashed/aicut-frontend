import React, { useEffect, useState, useMemo } from 'react';
import { AbsoluteFill, Video, useVideoConfig } from 'remotion';

interface ActorOnlyLayoutProps {
  actorVideoSrc: string;
  startTimestamp: number;
  endTimestamp?: number;
}

export const ActorOnlyLayout: React.FC<ActorOnlyLayoutProps> = ({ 
  actorVideoSrc,
  startTimestamp,
  endTimestamp
}) => {
  const [videoError, setVideoError] = useState<string | null>(null);
  const { fps } = useVideoConfig();
  
  // Instead of using startFrom/endAt, we'll handle the timing differently
  // We'll use a simpler approach where we ignore those props and rely on the
  // video URL having the correct starting timestamp
  
  // Log props for debugging
  useEffect(() => {
    console.log('ActorOnlyLayout props:', { 
      actorVideoSrc, 
      startTimestamp, 
      endTimestamp
    });
  }, [actorVideoSrc, startTimestamp, endTimestamp]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#F5F5F5' }}>
      {videoError ? (
        <div style={{ 
          width: '100%', 
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          color: 'red',
          padding: '20px',
          textAlign: 'center'
        }}>
          <h3>Video Error</h3>
          <p>{videoError}</p>
        </div>
      ) : (
        <Video
          src={actorVideoSrc}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover'
          }}
          onError={(e) => {
            console.error('Video error in ActorOnlyLayout:', e);
            setVideoError('Failed to load video');
          }}
        />
      )}
    </AbsoluteFill>
  );
};