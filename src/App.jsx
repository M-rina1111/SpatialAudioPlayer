import { CookieBanner } from './components/CookieBanner';
import { AudioPlayer } from './components/AudioPlayer';
import { Equalizer } from './components/Equalizer';
import { SurroundController } from './components/SurroundController';
import { useWebAudio } from './hooks/useWebAudio';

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
    seekTo
  } = useWebAudio();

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
        />
      </div>
    </>
  );
}

export default App;
