// reverb.worker.js

// 鏡像法（Image-Source Method）とベルベットノイズを用いて、ステレオのインパルス応答（IR）を動的生成するWeb Worker

// ベルベットノイズ（スパースでノイズ感の少ない高品質な残響元）の生成
function generateVelvetNoise(length, density, sampleRate) {
  const noise = new Float32Array(length);
  // density: 1秒あたりのインパルス数
  const gridSpacing = sampleRate / density;
  for (let i = 0; i < length; i += gridSpacing) {
    const jitter = Math.random() * gridSpacing;
    const idx = Math.floor(i + jitter);
    if (idx < length) {
      noise[idx] = Math.random() > 0.5 ? 1 : -1;
    }
  }
  return noise;
}

// 時間経過に伴い指数関数的にCutoffが下がる1-pole ローパスフィルター
function applyTimeVariantLPF(buffer, sampleRate, rt60, hfDamping) {
  let y_prev = 0;
  for (let i = 0; i < buffer.length; i++) {
    const t = i / sampleRate;
    // 高域の減衰（指数関数的）。hfDampingが高いほど早くこもる
    const cutoff = 500 + 19500 * Math.exp(-hfDamping * t * (5 / rt60));
    
    const dt = 1.0 / sampleRate;
    const rc = 1.0 / (2.0 * Math.PI * cutoff);
    const alpha = dt / (rc + dt);
    
    const x = buffer[i];
    const y = alpha * x + (1 - alpha) * y_prev;
    buffer[i] = y;
    y_prev = y;
  }
}

// 部屋の6つの壁。id, 法線, 点, 吸収率キー
const WALLS = [
  { id: 'left',   n: [1, 0, 0],  p: [0, 0, 0],  key: 'left' },
  { id: 'right',  n: [-1, 0, 0], p: [1, 0, 0],  key: 'right' }, // p[0] will be replaced by width
  { id: 'floor',  n: [0, 1, 0],  p: [0, 0, 0],  key: 'floor' },
  { id: 'ceiling',n: [0, -1, 0], p: [0, 1, 0],  key: 'ceiling' }, // p[1] will be replaced by height
  { id: 'front',  n: [0, 0, 1],  p: [0, 0, 0],  key: 'front' },
  { id: 'back',   n: [0, 0, -1], p: [0, 0, 1],  key: 'back' }, // p[2] will be replaced by depth
];

// ベクトルの鏡像を計算
function reflectPoint(source, wall) {
  // P' = P - 2 * dot(P - P_wall, N) * N
  const dx = source[0] - wall.p[0];
  const dy = source[1] - wall.p[1];
  const dz = source[2] - wall.p[2];
  const dot = dx * wall.n[0] + dy * wall.n[1] + dz * wall.n[2];
  
  return [
    source[0] - 2 * dot * wall.n[0],
    source[1] - 2 * dot * wall.n[1],
    source[2] - 2 * dot * wall.n[2]
  ];
}

// 距離計算
function getDistance(p1, p2) {
  return Math.sqrt(
    Math.pow(p1[0] - p2[0], 2) +
    Math.pow(p1[1] - p2[1], 2) +
    Math.pow(p1[2] - p2[2], 2)
  );
}

self.onmessage = function(e) {
  const params = e.data;
  const sampleRate = params.sampleRate || 48000;
  const room = params.roomSize || [10, 5, 10];
  const source = params.source || [room[0]*0.5, room[1]*0.5, room[2]*0.2];
  
  // ステレオのリスナー位置（耳の幅 0.2m を想定）
  const listenerCenter = params.listener || [room[0]*0.5, room[1]*0.5, room[2]*0.8];
  const headWidth = 0.2;
  const L_left = [listenerCenter[0] - headWidth/2, listenerCenter[1], listenerCenter[2]];
  const L_right = [listenerCenter[0] + headWidth/2, listenerCenter[1], listenerCenter[2]];

  const materials = params.materials || {};
  const maxOrder = params.maxOrder || 3;
  const scattering = params.scattering || 0.5;
  
  const rt60 = params.rt60 || 2.0;
  const hfDamping = params.hfDamping || 1.0;
  const diffusion = params.diffusion || 0.5;
  const preDelay = params.preDelay || 0.02;
  const erTailMix = params.erTailMix !== undefined ? params.erTailMix : 0.5;

  // 壁の座標を実際の部屋サイズに更新
  WALLS[1].p[0] = room[0];
  WALLS[3].p[1] = room[1];
  WALLS[5].p[2] = room[2];

  const c = 343; // 音速 (m/s)
  const lengthSamples = Math.floor(sampleRate * rt60);
  const leftBuffer = new Float32Array(lengthSamples);
  const rightBuffer = new Float32Array(lengthSamples);

  // --- 1. Early Reflections (Image-Source Method) ---
  const threshold = 0.001; // 枝刈りの閾値（これより減衰したら計算打ち切り）

  function computeISM(currentSource, order, lastWallId, currentAmpL, currentAmpR) {
    if (order > maxOrder) return;

    for (const wall of WALLS) {
      if (wall.id === lastWallId) continue; // 同じ壁の連続反射はスキップ

      const absorption = materials[wall.key] !== undefined ? materials[wall.key] : 0.2;
      const refCoeff = Math.sqrt(1 - absorption); // 反射率

      // 材質の違いによるステレオ感の差異（角度ではなく簡易的に壁ごとに微小なITD/ILDシフトを付与）
      const wallBiasL = (wall.id === 'left') ? 1.05 : (wall.id === 'right') ? 0.95 : 1.0;
      const wallBiasR = (wall.id === 'right') ? 1.05 : (wall.id === 'left') ? 0.95 : 1.0;

      const ampL = currentAmpL * refCoeff * wallBiasL;
      const ampR = currentAmpR * refCoeff * wallBiasR;

      // 枝刈り
      if (ampL < threshold && ampR < threshold) continue;

      const imgSource = reflectPoint(currentSource, wall);
      
      const distL = getDistance(imgSource, L_left);
      const distR = getDistance(imgSource, L_right);
      
      const timeL = distL / c;
      const timeR = distR / c;

      const idxL = Math.floor(timeL * sampleRate);
      const idxR = Math.floor(timeR * sampleRate);

      // 距離減衰 (1/r)
      const finalAmpL = ampL / Math.max(1, distL);
      const finalAmpR = ampR / Math.max(1, distR);

      // メインパルス
      if (idxL < lengthSamples) leftBuffer[idxL] += finalAmpL;
      if (idxR < lengthSamples) rightBuffer[idxR] += finalAmpR;

      // 散乱（Scattering）: 次数が上がるにつれてマイクロリフレクションを増やす
      if (scattering > 0) {
        const numScatters = order * 3;
        for (let i = 0; i < numScatters; i++) {
          const jitterMax = (order * 0.005) * scattering; // 次数が高いほどばらつく
          const jL = (Math.random() * 2 - 1) * jitterMax;
          const jR = (Math.random() * 2 - 1) * jitterMax;
          
          const sIdxL = Math.floor((timeL + jL) * sampleRate);
          const sIdxR = Math.floor((timeR + jR) * sampleRate);
          
          const sAmpL = finalAmpL * scattering * (Math.random() * 0.5);
          const sAmpR = finalAmpR * scattering * (Math.random() * 0.5);

          if (sIdxL > 0 && sIdxL < lengthSamples) leftBuffer[sIdxL] += sAmpL;
          if (sIdxR > 0 && sIdxR < lengthSamples) rightBuffer[sIdxR] += sAmpR;
        }
      }

      computeISM(imgSource, order + 1, wall.id, ampL, ampR);
    }
  }

  // 初回呼び出し (order=1)
  computeISM(source, 1, null, 1.0, 1.0);

  // --- 2. Late Reverb (Tail) ---
  const tailDensity = 1000 + diffusion * 9000;
  const tailL = generateVelvetNoise(lengthSamples, tailDensity, sampleRate);
  const tailR = generateVelvetNoise(lengthSamples, tailDensity, sampleRate); // 左右で完全に独立したノイズ

  // 指数減衰エンベロープの適用
  const preDelaySamples = Math.floor(preDelay * sampleRate);
  for (let i = 0; i < lengthSamples; i++) {
    if (i < preDelaySamples) {
      tailL[i] = 0;
      tailR[i] = 0;
      continue;
    }
    const t = (i - preDelaySamples) / sampleRate;
    const env = Math.exp(-6.91 * t / rt60); // 60dB減衰
    tailL[i] *= env;
    tailR[i] *= env;
  }

  // 時間変化するローパスフィルター（高域の吸収）
  applyTimeVariantLPF(tailL, sampleRate, rt60, hfDamping);
  applyTimeVariantLPF(tailR, sampleRate, rt60, hfDamping);

  // --- 3. 合成と正規化 ---
  let maxAbs = 0;
  const erGain = 1.0 - erTailMix;
  const tailGain = erTailMix * 0.5; // Tailはエネルギー密度が高いので少し下げる

  for (let i = 0; i < lengthSamples; i++) {
    leftBuffer[i] = leftBuffer[i] * erGain + tailL[i] * tailGain;
    rightBuffer[i] = rightBuffer[i] * erGain + tailR[i] * tailGain;
    
    const absL = Math.abs(leftBuffer[i]);
    const absR = Math.abs(rightBuffer[i]);
    if (absL > maxAbs) maxAbs = absL;
    if (absR > maxAbs) maxAbs = absR;
  }

  // 正規化 (Headroom 0.9)
  if (maxAbs > 0) {
    const norm = 0.9 / maxAbs;
    for (let i = 0; i < lengthSamples; i++) {
      leftBuffer[i] *= norm;
      rightBuffer[i] *= norm;
    }
  }

  // メインスレッドへ返却（Transferable Objectsでゼロコピー転送）
  self.postMessage({ left: leftBuffer, right: rightBuffer }, [leftBuffer.buffer, rightBuffer.buffer]);
};
