// 各周波数帯のゲイン調整とプリセット機能を持つイコライザーコンポーネント
import { Settings2 } from 'lucide-react';

const PRESETS = {
  Flat: [0, 0, 0, 0, 0],
  Voice: [-2, -1, 3, 4, 1],
  Music: [4, 2, -1, 2, 4],
  Movie: [6, 4, 0, 2, 3]
};

export const Equalizer = ({ eqBands, eqGains, onGainChange, onPresetApply }) => {
  return (
    <div className="glass-panel equalizer-section" style={{ display: 'flex', flexDirection: 'column' }}>
      <h2 className="title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Settings2 size={24} color="rgba(255,255,255,0.8)" /> Equalizer
      </h2>
      
      <div style={{ display: 'flex', gap: '10px', marginBottom: '2rem', flexWrap: 'wrap' }}>
        {Object.keys(PRESETS).map(preset => (
          <button 
            key={preset} 
            className="glass-button" 
            onClick={() => onPresetApply(PRESETS[preset])}
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
          >
            {preset}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', flex: 1, padding: '0 1rem' }}>
        {eqBands.map((freq, index) => (
          <div key={freq} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', height: '150px' }}>
              <input
                type="range"
                min="-12"
                max="12"
                step="0.1"
                value={eqGains[index]}
                onChange={(e) => onGainChange(index, parseFloat(e.target.value))}
                style={{ 
                  writingMode: 'vertical-lr', 
                  direction: 'rtl',
                  WebkitAppearance: 'slider-vertical',
                  width: '20px',
                  height: '100%',
                  margin: 0
                }}
              />
            </div>
            <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)', textAlign: 'center', fontWeight: 'bold' }}>
              {eqGains[index] > 0 ? '+' : ''}{eqGains[index].toFixed(1)}dB
              <br />
              <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)', fontWeight: 'normal' }}>
                {freq >= 1000 ? `${(freq/1000).toFixed(1)}k` : freq}Hz
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
