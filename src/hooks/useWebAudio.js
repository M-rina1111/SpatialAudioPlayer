// Web Audio APIの初期化と各ノードの管理を行うカスタムフック
import { useState, useRef, useCallback, useEffect } from 'react';
import { getCookie, setCookie } from '../utils/cookie';

const EQ_BANDS = [60, 230, 910, 3600, 14000];
const DEFAULT_EQ = [0, 0, 0, 0, 0];
const DEFAULT_POS = { x: 0, y: 0, z: -2 };

export const useWebAudio = () => {
  const audioContextRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const pannerNodeRef = useRef(null);
  const eqNodesRef = useRef([]);
  const audioElementRef = useRef(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [eqGains, setEqGains] = useState(() => getCookie('eqGains', DEFAULT_EQ));
  const [position, setPosition] = useState(() => getCookie('surroundPos', DEFAULT_POS));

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
    
    // Cookieから取得した初期位置を適用
    panner.positionX.value = position.x;
    panner.positionY.value = position.y;
    panner.positionZ.value = position.z;
    pannerNodeRef.current = panner;

    // 最後のEQ -> Panner -> Destination(スピーカー) の順に接続
    eqNodes[eqNodes.length - 1].connect(panner);
    panner.connect(context.destination);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ユーザーが選択したファイルから音源を読み込む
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
    
    // イベントハンドリング
    audio.addEventListener('ended', () => setIsPlaying(false));
    audio.addEventListener('timeupdate', () => setCurrentTime(audio.currentTime));
    audio.addEventListener('loadedmetadata', () => setDuration(audio.duration));
    
    audioElementRef.current = audio;

    // 既存のソースノードがあれば切断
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
    
    // ブラウザの自動再生ポリシー対策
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

  // EQのゲイン（音量）を更新
  const updateEqGain = useCallback((index, gain) => {
    const newGains = [...eqGains];
    newGains[index] = gain;
    setEqGains(newGains);
    
    if (eqNodesRef.current[index]) {
      // リアルタイムにノードへ適用
      eqNodesRef.current[index].gain.value = gain;
    }
    setCookie('eqGains', newGains);
  }, [eqGains]);

  // 複数のEQゲインを一括で更新（プリセット用）
  const setEqGainsBatch = useCallback((newGains) => {
    setEqGains(newGains);
    newGains.forEach((gain, index) => {
      if (eqNodesRef.current[index]) {
        eqNodesRef.current[index].gain.value = gain;
      }
    });
    setCookie('eqGains', newGains);
  }, []);

  // 3D空間における音源の座標を更新
  const updatePosition = useCallback((x, y, z) => {
    setPosition({ x, y, z });
    if (pannerNodeRef.current && audioContextRef.current) {
      // setTargetAtTimeを使用して滑らかに移動させる
      const time = audioContextRef.current.currentTime;
      pannerNodeRef.current.positionX.setTargetAtTime(x, time, 0.1);
      pannerNodeRef.current.positionY.setTargetAtTime(y, time, 0.1);
      pannerNodeRef.current.positionZ.setTargetAtTime(z, time, 0.1);
    }
    setCookie('surroundPos', { x, y, z });
  }, []);

  const seekTo = useCallback((time) => {
    if (audioElementRef.current) {
      audioElementRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }, []);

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
    seekTo
  };
};
