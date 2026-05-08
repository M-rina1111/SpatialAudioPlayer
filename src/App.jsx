import { CookieBanner } from './components/CookieBanner';
import { AudioPlayer } from './components/AudioPlayer';
import { Equalizer } from './components/Equalizer';
import { SurroundController } from './components/SurroundController';
import { ReverbController } from './components/ReverbController';
import { useWebAudio } from './hooks/useWebAudio';
import { useState } from 'react';
import { getCookie, setCookie } from './utils/cookie';

function App() {
  const {
    loadAudioFile,
    togglePlay,
    isPlaying,
    eqGains,
    updateEqGain,
    setEqGainsBatch,
    position,
    updatePosition,
    EQ_BANDS,
    hasAudio,
    currentTime,
    duration,
    seekTo,
    sourceVolume,
    setSourceVolume,
    reverbParams,
    setReverbParams
  } = useWebAudio();

  const [constraintRadius, setConstraintRadius] = useState(() => {
    const r = parseFloat(getCookie('constraintRadius', 4));
    return isNaN(r) ? 4 : r;
  });

  const handleRadiusChange = (r) => {
    setConstraintRadius(r);
    setCookie('constraintRadius', r);
  };

  return (
    <>
      <CookieBanner />
      <div className="layout-container">
        <div className="top-section">
          <AudioPlayer 
            onFileLoad={loadAudioFile} 
            isPlaying={isPlaying} 
            togglePlay={togglePlay} 
            hasAudio={hasAudio} 
            currentTime={currentTime}
            duration={duration}
            onSeek={seekTo}
            volume={sourceVolume}
            onVolumeChange={setSourceVolume}
          />
          <Equalizer 
            eqBands={EQ_BANDS} 
            eqGains={eqGains} 
            onGainChange={updateEqGain} 
            onPresetApply={setEqGainsBatch} 
          />
        </div>
        <SurroundController 
          position={position} 
          onPositionChange={updatePosition} 
          radius={constraintRadius}
          onRadiusChange={handleRadiusChange}
        />
        <ReverbController 
          params={reverbParams}
          onChange={setReverbParams}
        />
      </div>
    </>
  );
}

export default App;
