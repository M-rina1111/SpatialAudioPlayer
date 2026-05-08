// Three.jsを用いて音源の位置を3D空間内で直感的に操作するコンポーネント
import { Suspense, useRef, useState, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Text, Sphere, Box, ContactShadows, useFBX, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import speakerFbxUrl from '../model/3D/speaker.fbx?url';

// ドラッグ可能な音源（スピーカー）オブジェクト
const DraggableSpeaker = ({ position, onPositionChange, radius }) => {
  const { camera, raycaster } = useThree();
  const [isDragging, setIsDragging] = useState(false);
  const speakerRef = useRef();

  // FBXモデルの読み込み
  const fbx = useFBX(speakerFbxUrl);

  // FBXのサイズを自動計算して正規化（大きすぎても小さすぎても一定の枠内に収める）
  const normalizedFbx = useMemo(() => {
    const clone = fbx.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);

    // 最大寸法が0.8になるようにスケールを自動調整
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = maxDim > 0 ? 0.8 / maxDim : 1;
    clone.scale.set(scale, scale, scale);

    // モデルの中心を原点に合わせる
    const center = new THREE.Vector3();
    box.getCenter(center);
    clone.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

    // 面が裏返っていて見えない対策および、暗い背景でも見えやすいように縁取り（アウトライン）を追加
    clone.traverse((child) => {
      if (child.isMesh) {
        // 両面描画をON
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.side = THREE.DoubleSide);
          } else {
            child.material.side = THREE.DoubleSide;
          }
        }
        
        // オブジェクトの輪郭（エッジ）を明るい色で縁取り
        const edges = new THREE.EdgesGeometry(child.geometry);
        const line = new THREE.LineSegments(
          edges,
          new THREE.LineBasicMaterial({ color: 0x64c8ff, linewidth: 2, transparent: true, opacity: 0.8 })
        );
        child.add(line);
      }
    });

    return clone;
  }, [fbx]);

  // マウス座標から半球上の位置を計算
  const calculatePositionOnHemisphere = (clientX, clientY) => {
    const rect = document.getElementById('three-canvas-container').getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(mouse, camera);

    const sphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), radius);
    let intersectPoint = new THREE.Vector3();

    // まず球との交差を判定（マウスが球の内側にある場合）
    const hit = raycaster.ray.intersectSphere(sphere, intersectPoint);

    if (!hit) {
      // マウスが球の外側にある場合は、レイ上で最も原点（球の中心）に近い点を取得
      raycaster.ray.closestPointToPoint(new THREE.Vector3(0, 0, 0), intersectPoint);
    }

    // Y座標が0未満（地下）に行かないようにコンストレイント
    intersectPoint.y = Math.max(0, intersectPoint.y);

    // ゼロ除算を回避し、半径RADIUSの球面上に正規化して投影
    if (intersectPoint.lengthSq() > 0.001) {
      intersectPoint.normalize().multiplyScalar(radius);
      return intersectPoint;
    }

    return null;
  };

  const handlePointerDown = (e) => {
    e.stopPropagation();
    setIsDragging(true);
    e.target.setPointerCapture(e.pointerId);
  };

  const handlePointerUp = (e) => {
    e.stopPropagation();
    setIsDragging(false);
    e.target.releasePointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    e.stopPropagation();
    const newPos = calculatePositionOnHemisphere(e.clientX, e.clientY);
    if (newPos) {
      onPositionChange(newPos.x, newPos.y, newPos.z);
    }
  };

  return (
    <group
      ref={speakerRef}
      position={[position.x, position.y, position.z]}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerMove={handlePointerMove}
    >
      <group>
        <primitive object={normalizedFbx} />
      </group>

      <Billboard position={[0, 0.7, 0]}>
        <Text fontSize={0.2} color={isDragging ? "#64c8ff" : "white"} anchorX="center" anchorY="middle">
          Sound
        </Text>
      </Billboard>
    </group>
  );
};

export const SurroundController = ({ position, onPositionChange, radius, onRadiusChange }) => {
  return (
    <div id="three-canvas-container" className="glass-panel surround-section">
      <div style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', zIndex: 10, pointerEvents: 'none' }}>
        <h2 className="title" style={{ margin: 0 }}>Surround Position</h2>
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.8rem', margin: '4px 0 0 0' }}>
          Drag speaker to move. Right-click to rotate camera.
        </p>
      </div>

      {/* 半径（距離）調整スライダー */}
      <div style={{ 
        position: 'absolute', bottom: '1.5rem', left: '1.5rem', right: '1.5rem', 
        zIndex: 10, display: 'flex', alignItems: 'center', gap: '1rem',
        background: 'rgba(0,0,0,0.3)', padding: '1rem', borderRadius: '12px',
        backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.1)'
      }}>
        <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.9rem', whiteSpace: 'nowrap' }}>
          距離 (Radius): {radius.toFixed(1)}m
        </span>
        <input 
          type="range" 
          min="1" max="10" step="0.1" 
          value={radius} 
          onChange={(e) => onRadiusChange(parseFloat(e.target.value))}
          style={{ flex: 1, cursor: 'pointer' }}
        />
      </div>

      <Canvas className="canvas-container" camera={{ position: [0, 4, 10], fov: 45 }}>
        <ambientLight intensity={0.4} />
        <directionalLight position={[10, 10, 5]} intensity={1.5} color="#ffffff" />
        <pointLight position={[-10, -10, -10]} intensity={0.5} color="#64c8ff" />

        {/* OrbitControls: 右クリックとミドルクリックのみ有効化 */}
        <OrbitControls
          enablePan={false}
          enableZoom={true}
          mouseButtons={{
            LEFT: null,
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.ROTATE
          }}
          maxPolarAngle={Math.PI / 2 - 0.05} // 床より下に行かないように制限
          minDistance={3}
          maxDistance={15}
        />

        {/* 中心オブジェクト（リスナーの頭部代わりの球体） */}
        <group position={[0, 0, 0]}>
          <Sphere args={[0.5, 32, 32]}>
            <meshPhysicalMaterial
              color="#222"
              metalness={0.9}
              roughness={0.3}
              clearcoat={1}
            />
          </Sphere>
          <Text position={[-0.5, 0.2, 0]} rotation={[0, -Math.PI / 2, 0]} fontSize={0.3} color="rgba(255,255,255,0.8)">L</Text>
          <Text position={[0.5, 0.2, 0]} rotation={[0, Math.PI / 2, 0]} fontSize={0.3} color="rgba(255,255,255,0.8)">R</Text>
          <Text position={[0, 0.2, -0.5]} rotation={[0, Math.PI, 0]} fontSize={0.25} color="rgba(255,255,255,0.4)">Front</Text>
          <Text position={[0, 0.2, 0.5]} rotation={[0, 0, 0]} fontSize={0.25} color="rgba(255,255,255,0.4)">Back</Text>
        </group>

        {/* 半球の軌道ガイドライン */}
        <Sphere args={[radius, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} position={[0, 0, 0]}>
          <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.03} />
        </Sphere>

        {/* ドラッグ可能なスピーカー (FBX読み込みのためSuspenseを使用) */}
        <Suspense fallback={
          <Box position={[position.x, position.y, position.z]} args={[0.5, 0.5, 0.5]}>
            <meshBasicMaterial color="#64c8ff" wireframe />
          </Box>
        }>
          <DraggableSpeaker position={position} onPositionChange={onPositionChange} radius={radius} />
        </Suspense>

        {/* 床面（反射） */}
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[30, 30]} />
          <meshStandardMaterial color="#050505" transparent opacity={0.5} />
        </mesh>

        <ContactShadows position={[0, 0.01, 0]} opacity={0.5} scale={20} blur={2.5} far={10} color="#000000" />
      </Canvas>
    </div>
  );
};
