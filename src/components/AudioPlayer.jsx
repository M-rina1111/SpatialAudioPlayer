// 音源ファイルの読み込みと再生制御を行うコンポーネント
import { useRef } from 'react';
import { Play, Pause, Upload } from 'lucide-react';

export const AudioPlayer = ({ onFileLoad, isPlaying, togglePlay, hasAudio, currentTime, duration, onSeek, volume, onVolumeChange }) => {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      onFileLoad(file);
    }
  };

  const formatTime = (time) => {
    if (isNaN(time)) return "0:00";
    const min = Math.floor(time / 60);
    const sec = Math.floor(time % 60);
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className="glass-panel player-section">
      <h2 className="title">Audio Source</h2>
      
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <input 
          type="file" 
          accept="audio/*" 
          ref={fileInputRef} 
          style={{ display: 'none' }} 
          onChange={handleFileChange}
        />
        
        <button className="glass-button" onClick={() => fileInputRef.current.click()}>
          <Upload size={18} />
          ファイルを選択
        </button>

        {hasAudio && (
          <button className={`glass-button ${isPlaying ? 'active' : ''}`} onClick={togglePlay}>
            {isPlaying ? <Pause size={18} /> : <Play size={18} />}
            {isPlaying ? '一時停止' : '再生'}
          </button>
        )}
      </div>

      {hasAudio && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>
          {/* ボリュームコントロール */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)' }}>
              <span>Volume</span>
              <span>{Math.round(volume * 100)}%</span>
            </div>
            <input 
              type="range" 
              min="0" max="1" step="0.01" 
              value={volume} 
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              style={{ width: '100%', margin: 0, cursor: 'pointer' }}
            />
          </div>

          {/* シークバー */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)' }}>
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
            <input 
              type="range" 
              min="0" 
              max={duration || 100} 
              step="0.1" 
              value={currentTime} 
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              style={{ width: '100%', margin: 0, cursor: 'pointer' }}
            />
          </div>
        </div>
      )}

      <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.8rem', marginTop: 'auto', paddingTop: '1rem' }}>
        ※音声はサーバーに送信されず、すべてブラウザ内で処理されます。
      </p>
    </div>
  );
};
