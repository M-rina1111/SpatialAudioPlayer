// Web Audio APIの初期化と各ノードの管理を行うカスタムフック
import { useState, useRef, useCallback, useEffect } from 'react';
import { getCookie, setCookie } from '../utils/cookie';
import ReverbWorker from '../workers/reverb.worker.js?worker';

const EQ_BANDS = [60, 230, 910, 3600, 14000];
const DEFAULT_EQ = [0, 0, 0, 0, 0];
const DEFAULT_POS = { x: 0, y: 0, z: -2 };

export const DEFAULT_REVERB = {
  roomSize: [6, 3, 6], // W, H, D
  materials: { front: 0.1, back: 0.1, left: 0.2, right: 0.2, ceiling: 0.1, floor: 0.5 },
  scattering: 0.3,
  maxOrder: 3,
  rt60: 0.8,
  hfDamping: 2.0,
  diffusion: 0.5,
  preDelay: 0.02,
  erTailMix: 0.6,
  dryWet: 0.3, // 0.0(Dry) to 1.0(Wet)
  modulationRate: 1.5,
  modulationDepth: 0.002
};

export const useWebAudio = () => {
  const audioContextRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const pannerNodeRef = useRef(null);
  const eqNodesRef = useRef([]);
  const audioElementRef = useRef(null);
  
  // Reverb Nodes
  const convolversRef = useRef([]);
  const convolverGainsRef = useRef([]);
  const activeConvolverIndexRef = useRef(0);
  const preDelayNodeRef = useRef(null);
  const wetGainNodeRef = useRef(null);
  const dryGainNodeRef = useRef(null);
  const chorusLfoRef = useRef(null);
  const chorusLfoGainRef = useRef(null);
  const workerRef = useRef(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [sourceVolume, setSourceVolumeState] = useState(() => {
    const vol = parseFloat(getCookie('sourceVolume', 1.0));
    return isNaN(vol) ? 1.0 : vol;
  });
  const [eqGains, setEqGains] = useState(() => getCookie('eqGains', DEFAULT_EQ));
  const [position, setPosition] = useState(() => getCookie('surroundPos', DEFAULT_POS));
  const [reverbParams, setReverbParamsState] = useState(() => {
    const saved = getCookie('reverbParams', null);
    if (!saved) return DEFAULT_REVERB;
    return { ...DEFAULT_REVERB, ...saved, materials: { ...DEFAULT_REVERB.materials, ...(saved.materials || {}) } };
  });

  const generateReverbIR = useCallback((params) => {
    if (!workerRef.current || !audioContextRef.current) return;
    workerRef.current.postMessage({
      sampleRate: audioContextRef.current.sampleRate,
      ...params
    });
  }, []);

  // AudioContextとノード群の初期化
  const initAudio = useCallback(() => {
    if (audioContextRef.current) return;
    
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContext();
    audioContextRef.current = context;

    // EQノードの作成
    const eqNodes = EQ_BANDS.map((freq, index) => {
      const filter = context.createBiquadFilter();
      filter.type = index === 0 ? 'lowshelf' : index === EQ_BANDS.length - 1 ? 'highshelf' : 'peaking';
      filter.frequency.value = freq;
      filter.gain.value = eqGains[index];
      return filter;
    });
    eqNodesRef.current = eqNodes;

    // EQノードを直列に接続
    for (let i = 0; i < eqNodes.length - 1; i++) {
      eqNodes[i].connect(eqNodes[i + 1]);
    }

    // PannerNodeの作成 (3D空間サラウンド)
    const panner = context.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1;
    panner.maxDistance = 10000;
    panner.rolloffFactor = 1;
    panner.coneInnerAngle = 360;
    panner.coneOuterAngle = 0;
    panner.coneOuterGain = 0;
    panner.positionX.value = position.x;
    panner.positionY.value = position.y;
    panner.positionZ.value = position.z;
    pannerNodeRef.current = panner;

    eqNodes[eqNodes.length - 1].connect(panner);

    // --- 高度なリバーブエンジンのルーティング ---
    const dryGain = context.createGain();
    dryGain.gain.value = 1.0 - reverbParams.dryWet;
    dryGainNodeRef.current = dryGain;
    panner.connect(dryGain);
    dryGain.connect(context.destination);

    // Pre-Delay
    const preDelay = context.createDelay(1.0);
    preDelay.delayTime.value = reverbParams.preDelay;
    preDelayNodeRef.current = preDelay;
    panner.connect(preDelay);

    // ピンポンバッファ用コンボルバー
    const convolverA = context.createConvolver();
    const convolverB = context.createConvolver();
    convolversRef.current = [convolverA, convolverB];

    const gainA = context.createGain();
    const gainB = context.createGain();
    gainA.gain.value = 1.0;
    gainB.gain.value = 0.0;
    convolverGainsRef.current = [gainA, gainB];

    preDelay.connect(convolverA);
    preDelay.connect(convolverB);
    convolverA.connect(gainA);
    convolverB.connect(gainB);

    // Chorus (Modulation) for Wet signal
    const chorusDelay = context.createDelay(0.1);
    chorusDelay.delayTime.value = 0.02; // Base delay 20ms
    
    const lfo = context.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = reverbParams.modulationRate;
    const lfoGain = context.createGain();
    lfoGain.gain.value = reverbParams.modulationDepth;
    lfo.connect(lfoGain);
    lfoGain.connect(chorusDelay.delayTime);
    lfo.start();
    
    chorusLfoRef.current = lfo;
    chorusLfoGainRef.current = lfoGain;

    gainA.connect(chorusDelay);
    gainB.connect(chorusDelay);

    const wetGain = context.createGain();
    wetGain.gain.value = reverbParams.dryWet;
    wetGainNodeRef.current = wetGain;
    chorusDelay.connect(wetGain);
    wetGain.connect(context.destination);

    // Workerセットアップ
    workerRef.current = new ReverbWorker();
    workerRef.current.onmessage = (e) => {
      const { left, right } = e.data;
      if (!context) return;
      const buffer = context.createBuffer(2, left.length, context.sampleRate);
      buffer.copyToChannel(left, 0);
      buffer.copyToChannel(right, 1);

      const activeIdx = activeConvolverIndexRef.current;
      const nextIdx = 1 - activeIdx;
      
      const activeGain = convolverGainsRef.current[activeIdx];
      const nextGain = convolverGainsRef.current[nextIdx];
      const nextConvolver = convolversRef.current[nextIdx];

      nextConvolver.buffer = buffer;
      
      // ピンポン・クロスフェード
      const time = context.currentTime;
      activeGain.gain.setTargetAtTime(0, time, 0.05); // Fade out old
      nextGain.gain.setTargetAtTime(1, time, 0.05); // Fade in new

      activeConvolverIndexRef.current = nextIdx;
    };

    // 初回IR生成
    generateReverbIR(reverbParams);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadAudioFile = useCallback((file) => {
    if (!file) return;
    initAudio();

    if (audioElementRef.current) {
      audioElementRef.current.pause();
      URL.revokeObjectURL(audioElementRef.current.src);
    }

    const url = URL.createObjectURL(file);
    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = sourceVolume;
    
    audio.addEventListener('ended', () => setIsPlaying(false));
    audio.addEventListener('timeupdate', () => setCurrentTime(audio.currentTime));
    audio.addEventListener('loadedmetadata', () => setDuration(audio.duration));
    
    audioElementRef.current = audio;

    if (sourceNodeRef.current) {
      sourceNodeRef.current.disconnect();
    }
    
    const source = audioContextRef.current.createMediaElementSource(audio);
    source.connect(eqNodesRef.current[0]);
    sourceNodeRef.current = source;

    setIsPlaying(false);
    setHasAudio(true);
  }, [initAudio]);

  const togglePlay = useCallback(() => {
    if (!audioElementRef.current) return;
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    if (isPlaying) {
      audioElementRef.current.pause();
    } else {
      audioElementRef.current.play();
    }
    setIsPlaying(!isPlaying);
  }, [isPlaying]);

  const seekTo = useCallback((time) => {
    if (audioElementRef.current) {
      audioElementRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }, []);

  const setSourceVolume = useCallback((vol) => {
    setSourceVolumeState(vol);
    if (audioElementRef.current) {
      audioElementRef.current.volume = vol;
    }
    setCookie('sourceVolume', vol);
  }, []);

  const updateEqGain = useCallback((index, gain) => {
    const newGains = [...eqGains];
    newGains[index] = gain;
    setEqGains(newGains);
    if (eqNodesRef.current[index]) {
      eqNodesRef.current[index].gain.value = gain;
    }
    setCookie('eqGains', newGains);
  }, [eqGains]);

  const setEqGainsBatch = useCallback((newGains) => {
    setEqGains(newGains);
    newGains.forEach((gain, index) => {
      if (eqNodesRef.current[index]) {
        eqNodesRef.current[index].gain.value = gain;
      }
    });
    setCookie('eqGains', newGains);
  }, []);

  const updatePosition = useCallback((x, y, z) => {
    setPosition({ x, y, z });
    if (pannerNodeRef.current && audioContextRef.current) {
      const time = audioContextRef.current.currentTime;
      pannerNodeRef.current.positionX.setTargetAtTime(x, time, 0.1);
      pannerNodeRef.current.positionY.setTargetAtTime(y, time, 0.1);
      pannerNodeRef.current.positionZ.setTargetAtTime(z, time, 0.1);
    }
    setCookie('surroundPos', { x, y, z });
  }, []);

  const setReverbParams = useCallback((newParams) => {
    const updatedParams = { ...reverbParams, ...newParams };
    setReverbParamsState(updatedParams);
    setCookie('reverbParams', updatedParams);

    // リアルタイムに反映できるものはノードを直接操作
    if (audioContextRef.current) {
      const time = audioContextRef.current.currentTime;
      if (newParams.dryWet !== undefined) {
        dryGainNodeRef.current.gain.setTargetAtTime(1.0 - newParams.dryWet, time, 0.05);
        wetGainNodeRef.current.gain.setTargetAtTime(newParams.dryWet, time, 0.05);
      }
      if (newParams.preDelay !== undefined && preDelayNodeRef.current) {
        preDelayNodeRef.current.delayTime.setTargetAtTime(newParams.preDelay, time, 0.05);
      }
      if (newParams.modulationRate !== undefined && chorusLfoRef.current) {
        chorusLfoRef.current.frequency.setTargetAtTime(newParams.modulationRate, time, 0.05);
      }
      if (newParams.modulationDepth !== undefined && chorusLfoGainRef.current) {
        chorusLfoGainRef.current.gain.setTargetAtTime(newParams.modulationDepth, time, 0.05);
      }
    }

    // IRの再計算が必要なパラメータ群
    const needsIrRegen = ['roomSize', 'materials', 'scattering', 'maxOrder', 'rt60', 'hfDamping', 'diffusion', 'erTailMix'].some(key => newParams[key] !== undefined);
    
    if (needsIrRegen) {
      generateReverbIR(updatedParams);
    }
  }, [reverbParams, generateReverbIR]);

  return {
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
  };
};
