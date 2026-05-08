import React from 'react';

// 環境音響（リバーブ）のプリセット
const PRESETS = {
  'Living Room': {
    roomSize: [6, 3, 6],
    materials: { front: 0.2, back: 0.2, left: 0.3, right: 0.3, ceiling: 0.1, floor: 0.6 },
    scattering: 0.3, maxOrder: 3, rt60: 0.6, hfDamping: 3.0, diffusion: 0.4,
    preDelay: 0.01, erTailMix: 0.5, dryWet: 0.25, modulationRate: 1.0, modulationDepth: 0.001
  },
  'Orchestra Hall': {
    roomSize: [25, 12, 35],
    materials: { front: 0.1, back: 0.1, left: 0.05, right: 0.05, ceiling: 0.1, floor: 0.3 },
    scattering: 0.6, maxOrder: 3, rt60: 2.5, hfDamping: 1.2, diffusion: 0.8,
    preDelay: 0.04, erTailMix: 0.7, dryWet: 0.4, modulationRate: 1.2, modulationDepth: 0.003
  },
  'Tunnel': {
    roomSize: [8, 4, 100],
    materials: { front: 0.01, back: 0.01, left: 0.05, right: 0.05, ceiling: 0.05, floor: 0.1 },
    scattering: 0.2, maxOrder: 2, rt60: 4.5, hfDamping: 0.5, diffusion: 0.9,
    preDelay: 0.05, erTailMix: 0.8, dryWet: 0.5, modulationRate: 0.8, modulationDepth: 0.005
  },
  'Bathroom': {
    roomSize: [3, 2.5, 4],
    materials: { front: 0.05, back: 0.05, left: 0.05, right: 0.05, ceiling: 0.05, floor: 0.05 },
    scattering: 0.8, maxOrder: 4, rt60: 1.2, hfDamping: 0.8, diffusion: 0.6,
    preDelay: 0.005, erTailMix: 0.4, dryWet: 0.35, modulationRate: 2.0, modulationDepth: 0.002
  }
};

export const ReverbController = ({ params, onChange }) => {
  if (!params) return null;

  const applyPreset = (name) => {
    onChange(PRESETS[name]);
  };

  const handleSlider = (key, value) => {
    onChange({ [key]: parseFloat(value) });
  };

  return (
    <div className="glass-panel" style={{ padding: '2rem', marginTop: '2rem' }}>
      <h2 className="title">Environment Acoustics</h2>
      
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        {Object.keys(PRESETS).map(name => (
          <button key={name} className="glass-button" onClick={() => applyPreset(name)}>
            {name}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem' }}>
        
        {/* Early Reflections */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ margin: 0, color: '#64c8ff', fontSize: '1.1rem' }}>Early Reflections</h3>
          
          <label style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', gap: '0.5rem' }}>
            Room Width ({params.roomSize[0]}m)
            <input type="range" min="2" max="50" step="1" value={params.roomSize[0]} 
              onChange={e => onChange({ roomSize: [parseFloat(e.target.value), params.roomSize[1], params.roomSize[2]] })} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', gap: '0.5rem' }}>
            Room Depth ({params.roomSize[2]}m)
            <input type="range" min="2" max="100" step="1" value={params.roomSize[2]} 
              onChange={e => onChange({ roomSize: [params.roomSize[0], params.roomSize[1], parseFloat(e.target.value)] })} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', gap: '0.5rem' }}>
            Scattering ({params.scattering})
            <input type="range" min="0" max="1" step="0.1" value={params.scattering} onChange={e => handleSlider('scattering', e.target.value)} />
          </label>
        </div>

        {/* Late Reverb */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ margin: 0, color: '#64c8ff', fontSize: '1.1rem' }}>Late Reverb</h3>
          <label style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', gap: '0.5rem' }}>
            RT60 ({params.rt60}s)
            <input type="range" min="0.1" max="10" step="0.1" value={params.rt60} onChange={e => handleSlider('rt60', e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', gap: '0.5rem' }}>
            High Freq Damping ({params.hfDamping})
            <input type="range" min="0.1" max="10" step="0.1" value={params.hfDamping} onChange={e => handleSlider('hfDamping', e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', gap: '0.5rem' }}>
            Diffusion ({params.diffusion})
            <input type="range" min="0" max="1" step="0.1" value={params.diffusion} onChange={e => handleSlider('diffusion', e.target.value)} />
          </label>
        </div>

        {/* Envelope & Mix */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 style={{ margin: 0, color: '#64c8ff', fontSize: '1.1rem' }}>Envelope & Mix</h3>
          <label style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', gap: '0.5rem' }}>
            Pre-Delay ({params.preDelay}s)
            <input type="range" min="0" max="0.2" step="0.005" value={params.preDelay} onChange={e => handleSlider('preDelay', e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', gap: '0.5rem' }}>
            Dry / Wet ({Math.round(params.dryWet * 100)}%)
            <input type="range" min="0" max="1" step="0.01" value={params.dryWet} onChange={e => handleSlider('dryWet', e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', gap: '0.5rem' }}>
            Modulation Depth ({(params.modulationDepth * 1000).toFixed(1)}ms)
            <input type="range" min="0" max="0.01" step="0.0005" value={params.modulationDepth} onChange={e => handleSlider('modulationDepth', e.target.value)} />
          </label>
        </div>

      </div>
    </div>
  );
};
