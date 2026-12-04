import { Component, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useReducedMotion } from '../../hooks/useReducedMotion';

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function StaticBackdropFallback({ accentColor, secondaryColor, className = '' }) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 opacity-35 ${className}`}
      style={{
        background: `radial-gradient(circle at 30% 30%, ${accentColor}33, transparent 55%), radial-gradient(circle at 75% 70%, ${secondaryColor}2b, transparent 60%)`,
      }}
    />
  );
}

const SPEED_MULTIPLIERS = {
  calm: 0.48,
  balanced: 1,
  dynamic: 1.65,
};

const INTENSITY_SCALES = {
  subtle: 0.68,
  normal: 1,
  intense: 1.35,
};

const GLOW_PROFILES = {
  soft: { sizeMult: 0.85, opacityMult: 0.62, meshOpacity: 0.24 },
  studio: { sizeMult: 1.2, opacityMult: 0.88, meshOpacity: 0.38 },
  vivid: { sizeMult: 1.6, opacityMult: 1.0, meshOpacity: 0.56 },
};

let cachedGlowTexture = null;

function getGlowTexture() {
  if (cachedGlowTexture || typeof document === 'undefined') return cachedGlowTexture;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.2)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  cachedGlowTexture = new THREE.CanvasTexture(canvas);
  cachedGlowTexture.needsUpdate = true;
  return cachedGlowTexture;
}

function AtmosphericCameraRig({ pointerRef, parallaxDepth = 'immersive', scrollProgressRef = null }) {
  const { camera } = useThree();
  const amplitude = parallaxDepth === 'off' ? 0 : parallaxDepth === 'subtle' ? 0.16 : 0.36;

  useFrame(() => {
    const scrollP = scrollProgressRef?.current || 0;
    const targetX = (pointerRef.current?.x || 0) * amplitude;
    const targetY = -(pointerRef.current?.y || 0) * amplitude * 0.75 - scrollP * 0.72;
    const targetZ = 5.8 - Math.sin(scrollP * Math.PI) * 0.5 + scrollP * 0.35;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 0.06);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.06);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.06);
    camera.lookAt(0, -scrollP * 0.35, 0);
  });

  return null;
}

const TREE_LIGHT_COLORS = ['#ef4444', '#fde047', '#22c55e', '#38bdf8', '#e879f9'];

function ChristmasTreeCluster({ position, scale = 1, phaseOffset = 0, speedMult, glowProfile }) {
  const treeRef = useRef();
  const starRef = useRef();
  const bulbMeshRefs = useRef([]);
  const bulbMatRefs = useRef([]);

  const bulbs = useMemo(() => {
    const list = [];
    const totalBulbs = 26;
    for (let i = 0; i < totalBulbs; i++) {
      const progress = i / (totalBulbs - 1);
      const y = -0.62 + progress * 1.95;
      const tierRadius = Math.max(0.12, (1 - progress * 0.88) * 0.92);
      const angle = i * 1.25 + phaseOffset;
      list.push({
        x: Math.cos(angle) * tierRadius,
        y,
        z: Math.sin(angle) * tierRadius,
        color: TREE_LIGHT_COLORS[i % TREE_LIGHT_COLORS.length],
        phase: i * 0.65 + phaseOffset,
      });
    }
    return list;
  }, [phaseOffset]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * speedMult;
    if (treeRef.current) {
      treeRef.current.rotation.y = Math.sin(t * 0.28 + phaseOffset) * 0.32 + t * 0.14;
    }
    if (starRef.current) {
      starRef.current.rotation.y = t * 1.3;
      const starPulse = 1.2 + Math.sin(t * 3.5 + phaseOffset) * 0.6;
      starRef.current.scale.setScalar(1 + Math.sin(t * 3.5 + phaseOffset) * 0.08);
      if (starRef.current.material) {
        starRef.current.material.emissiveIntensity = starPulse * glowProfile.opacityMult;
      }
    }

    bulbs.forEach((b, idx) => {
      const mat = bulbMatRefs.current[idx];
      const mesh = bulbMeshRefs.current[idx];
      if (!mat || !mesh) return;
      // Distinct ON / OFF multicolor blink wave
      const wave = Math.sin(t * 3.6 + b.phase);
      const onRatio = wave > -0.15 ? Math.min(1, (wave + 0.15) / 0.55) : 0.04;
      mat.emissiveIntensity = (0.05 + onRatio * 2.5) * glowProfile.opacityMult;
      mat.opacity = 0.25 + onRatio * 0.75;
      mesh.scale.setScalar(0.82 + onRatio * 0.42);
    });
  });

  return (
    <group ref={treeRef} position={position} scale={scale}>
      {/* Wooden Trunk */}
      <mesh position={[0, -1.02, 0]}>
        <cylinderGeometry args={[0.14, 0.18, 0.56, 12]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.85} />
      </mesh>
      {/* 4 Pine Cones */}
      <mesh position={[0, -0.45, 0]}>
        <coneGeometry args={[1.0, 0.95, 16]} />
        <meshStandardMaterial color="#064e3b" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <coneGeometry args={[0.82, 0.85, 16]} />
        <meshStandardMaterial color="#065f46" roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.65, 0]}>
        <coneGeometry args={[0.62, 0.75, 16]} />
        <meshStandardMaterial color="#047857" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.12, 0]}>
        <coneGeometry args={[0.42, 0.65, 16]} />
        <meshStandardMaterial color="#059669" roughness={0.68} />
      </mesh>

      {/* Glowing Bethlehem Star Topper */}
      <mesh ref={starRef} position={[0, 1.56, 0]}>
        <octahedronGeometry args={[0.19, 0]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#facc15"
          emissiveIntensity={1.6}
          metalness={0.35}
          roughness={0.2}
        />
      </mesh>

      {/* Blinking Multi-Color Fairy Lights */}
      {bulbs.map((b, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            bulbMeshRefs.current[idx] = el;
          }}
          position={[b.x, b.y, b.z]}
        >
          <sphereGeometry args={[0.068, 10, 10]} />
          <meshStandardMaterial
            ref={(el) => {
              bulbMatRefs.current[idx] = el;
            }}
            color={b.color}
            emissive={b.color}
            emissiveIntensity={1.5}
            transparent
            opacity={0.95}
          />
        </mesh>
      ))}
    </group>
  );
}

function ChristmasTreesScene({ speedMult, glowProfile }) {
  return (
    <group>
      <ChristmasTreeCluster
        position={[2.05, -0.35, -0.9]}
        scale={1.0}
        phaseOffset={0}
        speedMult={speedMult}
        glowProfile={glowProfile}
      />
      <ChristmasTreeCluster
        position={[-2.15, -0.58, -1.45]}
        scale={0.78}
        phaseOffset={1.9}
        speedMult={speedMult}
        glowProfile={glowProfile}
      />
    </group>
  );
}

function SantaSleighScene({ speedMult, glowProfile }) {
  const caravanRef = useRef();
  const rudolphNoseRef = useRef();
  const reindeerRefs = useRef([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * speedMult;
    if (caravanRef.current) {
      // Smooth continuous flight loop from left to right across winter moon sky
      const loopDur = 11;
      const progress = ((t * 0.85) % loopDur) / loopDur;
      const x = -5.4 + progress * 10.8;
      const y = 0.82 + Math.sin(progress * Math.PI * 2) * 0.42 + Math.sin(t * 2.6) * 0.06;
      const z = -1.25 + Math.cos(progress * Math.PI) * 0.45;
      caravanRef.current.position.set(x, y, z);
      caravanRef.current.rotation.z = Math.cos(progress * Math.PI * 2) * 0.11;
      caravanRef.current.rotation.y = -0.18 + Math.sin(progress * Math.PI) * 0.2;
    }

    reindeerRefs.current.forEach((deer, idx) => {
      if (!deer) return;
      deer.position.y = Math.sin(t * 6.5 + idx * 1.1) * 0.09;
      deer.rotation.z = Math.sin(t * 6.5 + idx * 1.1) * 0.09;
    });

    if (rudolphNoseRef.current) {
      rudolphNoseRef.current.emissiveIntensity = (1.1 + Math.sin(t * 7) * 0.9) * glowProfile.opacityMult;
    }
  });

  const reindeerOffsets = [1.05, 1.95, 2.85];

  return (
    <group>
      {/* Luminous Winter Full Moon */}
      <mesh position={[-1.9, 1.45, -3.1]}>
        <sphereGeometry args={[0.92, 28, 28]} />
        <meshStandardMaterial color="#fef9c3" emissive="#fde68a" emissiveIntensity={0.75} roughness={0.4} />
      </mesh>
      <mesh position={[-1.9, 1.45, -3.18]}>
        <sphereGeometry args={[1.18, 24, 24]} />
        <meshBasicMaterial color="#fde68a" transparent opacity={0.14 * glowProfile.opacityMult} depthWrite={false} />
      </mesh>

      {/* Flying Santa Sleigh + Reindeer Caravan */}
      <group ref={caravanRef} scale={0.78}>
        {/* Santa Sleigh */}
        <group position={[-0.45, 0, 0]}>
          {/* Gold Runners */}
          <mesh position={[0, -0.34, 0.24]}>
            <boxGeometry args={[1.38, 0.05, 0.05]} />
            <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.45} metalness={0.7} roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.34, -0.24]}>
            <boxGeometry args={[1.38, 0.05, 0.05]} />
            <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.45} metalness={0.7} roughness={0.2} />
          </mesh>
          {/* Crimson Sleigh Carriage */}
          <mesh position={[0, -0.06, 0]}>
            <boxGeometry args={[1.05, 0.44, 0.56]} />
            <meshStandardMaterial color="#dc2626" metalness={0.2} roughness={0.35} />
          </mesh>
          <mesh position={[-0.42, 0.26, 0]} rotation={[0, 0, 0.25]}>
            <boxGeometry args={[0.22, 0.36, 0.56]} />
            <meshStandardMaterial color="#b91c1c" />
          </mesh>
          {/* Gold Trim */}
          <mesh position={[0, 0.16, 0]}>
            <boxGeometry args={[1.08, 0.05, 0.58]} />
            <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.35} metalness={0.6} />
          </mesh>
          {/* Gift Boxes in Sleigh */}
          <mesh position={[-0.28, 0.28, 0.08]}>
            <boxGeometry args={[0.24, 0.24, 0.24]} />
            <meshStandardMaterial color="#10b981" />
          </mesh>
          <mesh position={[-0.24, 0.25, -0.14]}>
            <boxGeometry args={[0.2, 0.2, 0.2]} />
            <meshStandardMaterial color="#38bdf8" />
          </mesh>

          {/* Santa Claus Figure */}
          <group position={[0.14, 0.32, 0]}>
            {/* Coat */}
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.16, 0.22, 0.36, 12]} />
              <meshStandardMaterial color="#ef4444" />
            </mesh>
            {/* White Collar & Hat Brim */}
            <mesh position={[0, 0.18, 0]}>
              <torusGeometry args={[0.14, 0.04, 8, 16]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
            {/* Head */}
            <mesh position={[0, 0.3, 0]}>
              <sphereGeometry args={[0.13, 12, 12]} />
              <meshStandardMaterial color="#fed7aa" />
            </mesh>
            {/* White Beard */}
            <mesh position={[0.08, 0.24, 0]}>
              <sphereGeometry args={[0.09, 10, 10]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
            {/* Santa Hat */}
            <mesh position={[-0.03, 0.46, 0]} rotation={[0, 0, 0.35]}>
              <coneGeometry args={[0.12, 0.26, 12]} />
              <meshStandardMaterial color="#dc2626" />
            </mesh>
            <mesh position={[-0.09, 0.58, 0]}>
              <sphereGeometry args={[0.045, 8, 8]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          </group>
        </group>

        {/* Golden Reins */}
        <mesh position={[1.45, 0.02, 0.14]}>
          <boxGeometry args={[2.65, 0.018, 0.018]} />
          <meshBasicMaterial color="#fde047" transparent opacity={0.8} />
        </mesh>
        <mesh position={[1.45, 0.02, -0.14]}>
          <boxGeometry args={[2.65, 0.018, 0.018]} />
          <meshBasicMaterial color="#fde047" transparent opacity={0.8} />
        </mesh>

        {/* Reindeer Caravan (with Rudolph Leading) */}
        {reindeerOffsets.map((rx, idx) => {
          const isRudolph = idx === reindeerOffsets.length - 1;
          return (
            <group
              key={idx}
              ref={(el) => {
                reindeerRefs.current[idx] = el;
              }}
              position={[rx, 0, idx % 2 === 0 ? 0.1 : -0.1]}
            >
              {/* Body */}
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.46, 0.22, 0.2]} />
                <meshStandardMaterial color="#92400e" roughness={0.65} />
              </mesh>
              {/* Neck & Head */}
              <mesh position={[0.2, 0.16, 0]} rotation={[0, 0, -0.45]}>
                <boxGeometry args={[0.12, 0.24, 0.12]} />
                <meshStandardMaterial color="#92400e" />
              </mesh>
              <mesh position={[0.28, 0.28, 0]}>
                <boxGeometry args={[0.18, 0.12, 0.13]} />
                <meshStandardMaterial color="#b45309" />
              </mesh>
              {/* Antlers */}
              <mesh position={[0.24, 0.42, 0.06]} rotation={[0.2, 0, -0.2]}>
                <cylinderGeometry args={[0.014, 0.022, 0.2, 6]} />
                <meshStandardMaterial color="#fcd34d" />
              </mesh>
              <mesh position={[0.24, 0.42, -0.06]} rotation={[-0.2, 0, -0.2]}>
                <cylinderGeometry args={[0.014, 0.022, 0.2, 6]} />
                <meshStandardMaterial color="#fcd34d" />
              </mesh>
              {/* Galloping Legs */}
              <mesh position={[0.16, -0.18, 0.06]} rotation={[0, 0, 0.35]}>
                <boxGeometry args={[0.05, 0.22, 0.05]} />
                <meshStandardMaterial color="#78350f" />
              </mesh>
              <mesh position={[-0.16, -0.18, -0.06]} rotation={[0, 0, -0.35]}>
                <boxGeometry args={[0.05, 0.22, 0.05]} />
                <meshStandardMaterial color="#78350f" />
              </mesh>
              {/* Rudolph's Glowing Red Nose */}
              {isRudolph && (
                <mesh position={[0.38, 0.28, 0]}>
                  <sphereGeometry args={[0.048, 10, 10]} />
                  <meshStandardMaterial
                    ref={rudolphNoseRef}
                    color="#ef4444"
                    emissive="#ef4444"
                    emissiveIntensity={2.2}
                  />
                </mesh>
              )}
            </group>
          );
        })}
      </group>
    </group>
  );
}

function Floating3DShapes({
  scene3d,
  accent,
  secondary,
  speedMult,
  glowProfile,
  lightBg,
  scrollProgressRef = null,
}) {
  const groupRef = useRef();
  const ringARef = useRef();
  const ringBRef = useRef();
  const auroraARef = useRef();
  const auroraBRef = useRef();
  const meshRefs = useRef([]);

  const showRings = scene3d === 'rings' || scene3d === 'aurora';
  const showAuroraRibbons = scene3d === 'aurora';
  const shapeMode =
    scene3d === 'crystal-prisms' ||
    scene3d === 'bokeh-orbs' ||
    scene3d === 'lanterns' ||
    scene3d === 'floating-lotus' ||
    scene3d === 'hearts' ||
    scene3d === 'confetti'
      ? scene3d
      : null;

  const shapeItems = useMemo(() => {
    if (!shapeMode) return [];
    const itemCount = shapeMode === 'bokeh-orbs' ? 12 : shapeMode === 'crystal-prisms' ? 10 : 9;
    return Array.from({ length: itemCount }, (_, i) => ({
      x: (((i * 37) % 100) / 100 - 0.5) * 9.5,
      y: (((i * 53) % 100) / 100 - 0.5) * 5.8,
      z: -2.4 + ((i * 29) % 100) / 32,
      scale: shapeMode === 'bokeh-orbs' ? 0.45 + (i % 4) * 0.25 : 0.55 + (i % 3) * 0.25,
      phase: i * 0.85,
      riseSpeed: 0.28 + (i % 3) * 0.14,
      color: i % 2 === 0 ? accent : secondary || accent,
    }));
  }, [shapeMode, accent, secondary]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * speedMult;
    const scrollP = scrollProgressRef?.current || 0;

    if (ringARef.current && ringBRef.current) {
      ringARef.current.rotation.x = t * 0.22 + scrollP * 0.9;
      ringARef.current.rotation.y = t * 0.18 + scrollP * 1.4;
      ringARef.current.scale.setScalar(1 + scrollP * 0.18);
      ringBRef.current.rotation.x = -t * 0.16 + 0.9 - scrollP * 0.75;
      ringBRef.current.rotation.z = t * 0.2 + scrollP * 1.25;
      ringBRef.current.scale.setScalar(1 + scrollP * 0.12);
    }

    if (auroraARef.current && auroraBRef.current) {
      auroraARef.current.position.y = Math.sin(t * 0.45) * 0.35 + 0.65 + scrollP * 0.45;
      auroraARef.current.rotation.z = Math.sin(t * 0.25) * 0.12 - 0.18 + scrollP * 0.35;
      auroraBRef.current.position.y = Math.cos(t * 0.38) * 0.32 - 0.85 - scrollP * 0.45;
      auroraBRef.current.rotation.z = Math.cos(t * 0.22) * 0.12 + 0.16 - scrollP * 0.35;
    }

    shapeItems.forEach((item, idx) => {
      const mesh = meshRefs.current[idx];
      if (!mesh) return;
      if (shapeMode === 'lanterns' || shapeMode === 'floating-lotus' || shapeMode === 'hearts') {
        mesh.position.y = (((item.y + 4 + t * item.riseSpeed) % 8) - 4);
        mesh.position.x = item.x + Math.sin(t * 0.65 + item.phase) * 0.28;
        mesh.rotation.y = t * 0.5 + item.phase;
        mesh.rotation.z = Math.sin(t * 0.7 + item.phase) * 0.15;
      } else if (shapeMode === 'bokeh-orbs') {
        mesh.position.y = item.y + Math.sin(t * 0.35 + item.phase) * 0.45;
        mesh.position.x = item.x + Math.cos(t * 0.28 + item.phase) * 0.35;
      } else {
        mesh.position.y = item.y + Math.sin(t * 0.55 + item.phase) * 0.32;
        mesh.rotation.x = t * 0.45 + item.phase;
        mesh.rotation.y = t * 0.6 + item.phase;
      }
    });
  });

  const meshOpacity = glowProfile.meshOpacity * (lightBg ? 0.95 : 1);

  return (
    <group ref={groupRef}>
      {showRings && (
        <group>
          <mesh ref={ringARef}>
            <torusGeometry args={[2.55, 0.028, 16, 100]} />
            <meshBasicMaterial color={accent} transparent opacity={Math.min(0.75, meshOpacity * 1.1)} />
          </mesh>
          <mesh ref={ringBRef}>
            <torusGeometry args={[1.95, 0.022, 16, 100]} />
            <meshBasicMaterial color={secondary || accent} transparent opacity={Math.min(0.68, meshOpacity * 0.95)} />
          </mesh>
        </group>
      )}

      {showAuroraRibbons && (
        <group>
          <mesh ref={auroraARef} position={[0, 0.65, -2.1]} rotation={[0.45, 0, -0.18]}>
            <torusGeometry args={[3.4, 0.14, 14, 90, Math.PI * 1.25]} />
            <meshBasicMaterial color={accent} transparent opacity={meshOpacity * 0.45} />
          </mesh>
          <mesh ref={auroraBRef} position={[0, -0.85, -2.4]} rotation={[-0.4, 0.3, 0.16]}>
            <torusGeometry args={[3.1, 0.12, 14, 90, Math.PI * 1.3]} />
            <meshBasicMaterial color={secondary || accent} transparent opacity={meshOpacity * 0.4} />
          </mesh>
        </group>
      )}

      {shapeItems.map((item, idx) => (
        <mesh
          key={`${shapeMode}-${idx}`}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          position={[item.x, item.y, item.z]}
          scale={item.scale}
        >
          {shapeMode === 'bokeh-orbs' && (
            <>
              <sphereGeometry args={[0.45, 18, 18]} />
              <meshBasicMaterial color={item.color} transparent opacity={meshOpacity * 0.42} depthWrite={false} />
            </>
          )}
          {shapeMode === 'crystal-prisms' && (
            <>
              <octahedronGeometry args={[0.3, 0]} />
              <meshStandardMaterial
                color={item.color}
                emissive={item.color}
                emissiveIntensity={lightBg ? 0.15 : 0.45}
                metalness={0.65}
                roughness={0.18}
                transparent
                opacity={Math.min(0.85, meshOpacity * 1.4)}
              />
            </>
          )}
          {(shapeMode === 'lanterns' || shapeMode === 'floating-lotus') && (
            <>
              <cylinderGeometry args={[0.14, 0.1, 0.28, 6]} />
              <meshStandardMaterial
                color={item.color}
                emissive={item.color}
                emissiveIntensity={lightBg ? 0.25 : 0.7}
                transparent
                opacity={Math.min(0.88, meshOpacity * 1.35)}
              />
            </>
          )}
          {shapeMode === 'hearts' && (
            <>
              <octahedronGeometry args={[0.2, 1]} />
              <meshStandardMaterial
                color={item.color}
                emissive={item.color}
                emissiveIntensity={lightBg ? 0.2 : 0.55}
                roughness={0.25}
                transparent
                opacity={Math.min(0.82, meshOpacity * 1.3)}
              />
            </>
          )}
          {shapeMode === 'confetti' && (
            <>
              <boxGeometry args={[0.22, 0.14, 0.03]} />
              <meshStandardMaterial color={item.color} roughness={0.3} transparent opacity={Math.min(0.88, meshOpacity * 1.5)} />
            </>
          )}
        </mesh>
      ))}
    </group>
  );
}

function SceneParticles({
  scene3d = 'aurora',
  accent = '#e5b84b',
  secondary = '#f43f5e',
  atmosphereSpeed = 'balanced',
  atmosphereGlow = 'studio',
  motionIntensity = 'normal',
  lightBg = false,
  scrollProgressRef = null,
}) {
  const pointsRef = useRef();
  const secondaryRef = useRef();
  const rainGroupRef = useRef();
  const meteorGroupRef = useRef();

  const speedMult = SPEED_MULTIPLIERS[atmosphereSpeed] || 1;
  const intensityMult = INTENSITY_SCALES[motionIntensity] || 1;
  const glowProfile = GLOW_PROFILES[atmosphereGlow] || GLOW_PROFILES.studio;
  const glowTexture = useMemo(() => getGlowTexture(), []);

  const baseCount =
    scene3d === 'galaxy'
      ? 260
      : scene3d === 'snowfall' || scene3d === 'christmas-tree' || scene3d === 'santa-sleigh'
      ? 210
      : scene3d === 'bokeh-orbs'
      ? 95
      : 170;
  const count = Math.max(48, Math.round(baseCount * intensityMult));

  const { positions, colors, edgePositions } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c1 = new THREE.Color(accent);
    const c2 = new THREE.Color(secondary || accent);
    const snowWhite = new THREE.Color('#f8fafc');
    const isSnowyHoliday =
      scene3d === 'snowfall' || scene3d === 'christmas-tree' || scene3d === 'santa-sleigh';

    for (let i = 0; i < count; i++) {
      if (scene3d === 'galaxy') {
        const radius = Math.random() * 5.8 + 0.25;
        const branchAngle = ((i % 4) / 4) * Math.PI * 2;
        const spin = radius * 1.15;
        pos[i * 3] = Math.cos(branchAngle + spin) * radius + (Math.random() - 0.5) * 0.65;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 1.4;
        pos[i * 3 + 2] = Math.sin(branchAngle + spin) * radius + (Math.random() - 0.5) * 0.65;
      } else if (scene3d === 'aurora') {
        const x = (Math.random() - 0.5) * 12;
        const z = (Math.random() - 0.5) * 5;
        pos[i * 3] = x;
        pos[i * 3 + 1] = Math.sin(x * 0.55 + z * 0.4) * 1.35 + (Math.random() - 0.5) * 1.6;
        pos[i * 3 + 2] = z;
      } else if (scene3d === 'fireworks') {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 1.0 + Math.random() * 3.8;
        pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        pos[i * 3 + 2] = (Math.random() - 0.5) * 4;
      } else {
        pos[i * 3] = (Math.random() - 0.5) * 14;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 9;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 7;
      }

      const mixed = isSnowyHoliday
        ? (i % 5 === 0 ? c1 : snowWhite)
        : c1.clone().lerp(c2, (i % 7) / 6);
      col[i * 3] = mixed.r;
      col[i * 3 + 1] = mixed.g;
      col[i * 3 + 2] = mixed.b;
    }

    const edgeVerts = [];
    if (scene3d === 'constellation') {
      const nodeCount = Math.min(48, count);
      for (let i = 0; i < nodeCount; i++) {
        for (let j = i + 1; j < nodeCount; j++) {
          const dx = pos[i * 3] - pos[j * 3];
          const dy = pos[i * 3 + 1] - pos[j * 3 + 1];
          const dz = pos[i * 3 + 2] - pos[j * 3 + 2];
          if (dx * dx + dy * dy + dz * dz < 6.5) {
            edgeVerts.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
            edgeVerts.push(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]);
          }
        }
      }
    } else if (scene3d === 'rain') {
      const dropCount = Math.round(64 * intensityMult);
      for (let i = 0; i < dropCount; i++) {
        const x = (Math.random() - 0.5) * 13;
        const y = (Math.random() - 0.5) * 10;
        const z = (Math.random() - 0.5) * 5;
        edgeVerts.push(x, y, z, x - 0.14, y - 0.55, z);
      }
    } else if (scene3d === 'meteor-shower') {
      const meteorCount = Math.round(18 * intensityMult);
      for (let i = 0; i < meteorCount; i++) {
        const x = (Math.random() - 0.5) * 13;
        const y = (Math.random() - 0.5) * 8;
        const z = (Math.random() - 0.5) * 4;
        edgeVerts.push(x, y, z, x + 0.95, y + 0.52, z);
      }
    }

    return {
      positions: pos,
      colors: col,
      edgePositions: new Float32Array(edgeVerts),
    };
  }, [count, scene3d, accent, secondary, intensityMult]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * speedMult;
    const scrollP = scrollProgressRef?.current || 0;

    if (pointsRef.current) {
      if (scene3d === 'galaxy') {
        pointsRef.current.rotation.y = t * 0.14 + scrollP * 0.6;
        pointsRef.current.rotation.x = 0.45 + scrollP * 0.2;
      } else if (scene3d === 'aurora') {
        pointsRef.current.rotation.y = Math.sin(t * 0.14) * 0.28 + scrollP * 0.55;
        pointsRef.current.position.y = Math.sin(t * 0.42) * 0.28 + scrollP * 0.9;
      } else if (scene3d === 'fireworks') {
        const pulse = 0.8 + ((t * 0.45) % 1) * 0.5;
        pointsRef.current.scale.setScalar(pulse);
        pointsRef.current.rotation.z = t * 0.06;
      } else if (scene3d === 'lanterns' || scene3d === 'floating-lotus' || scene3d === 'hearts') {
        pointsRef.current.position.y = ((t * 0.34) % 3) - 1.5;
        pointsRef.current.rotation.y = Math.sin(t * 0.15) * 0.14;
      } else if (scene3d === 'rain') {
        pointsRef.current.position.y = 1.8 - ((t * 1.15) % 3.6);
        pointsRef.current.rotation.z = -0.08;
      } else if (scene3d === 'snowfall' || scene3d === 'christmas-tree' || scene3d === 'santa-sleigh' || scene3d === 'petals') {
        pointsRef.current.position.y = 1.5 - ((t * 0.35) % 3);
        pointsRef.current.rotation.y = Math.sin(t * 0.2) * 0.2;
      } else {
        pointsRef.current.rotation.y = t * 0.05;
        pointsRef.current.rotation.x = Math.sin(t * 0.18) * 0.08;
      }
    }

    if (secondaryRef.current) {
      secondaryRef.current.rotation.y = -t * 0.04;
      secondaryRef.current.rotation.z = Math.sin(t * 0.2) * 0.06;
    }

    if (rainGroupRef.current) {
      const cycle = (t * 2.4) % 4;
      rainGroupRef.current.position.y = 2 - cycle;
      rainGroupRef.current.position.x = -cycle * 0.22;
    }

    if (meteorGroupRef.current) {
      const cycle = (t * 1.5) % 6;
      meteorGroupRef.current.position.x = 3 - cycle * 1.8;
      meteorGroupRef.current.position.y = 2 - cycle * 0.98;
    }
  });

  const basePointSize =
    scene3d === 'bokeh-orbs'
      ? 0.48
      : scene3d === 'lanterns' || scene3d === 'floating-lotus'
      ? 0.22
      : scene3d === 'confetti'
      ? 0.17
      : 0.16;

  const bufferKey = `${scene3d}-${motionIntensity}-${count}`;

  return (
    <group>
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 5, 4]} intensity={1.1} color={accent} />
      <pointLight position={[-3, -2, 3]} intensity={0.9} color={secondary || accent} />

      <points ref={pointsRef}>
        <bufferGeometry key={`pts-${bufferKey}`}>
          <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          size={basePointSize * glowProfile.sizeMult}
          map={glowTexture}
          alphaTest={0.01}
          depthWrite={false}
          blending={lightBg ? THREE.NormalBlending : THREE.AdditiveBlending}
          vertexColors
          transparent
          opacity={Math.min(1, (scene3d === 'fireworks' ? 0.92 : 0.85) * glowProfile.opacityMult)}
          sizeAttenuation
        />
      </points>

      {scene3d === 'constellation' && edgePositions.length > 0 && (
        <lineSegments ref={secondaryRef}>
          <bufferGeometry key={`const-${bufferKey}`}>
            <bufferAttribute
              attach="attributes-position"
              count={edgePositions.length / 3}
              array={edgePositions}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color={accent} transparent opacity={Math.min(0.6, 0.28 * glowProfile.opacityMult)} />
        </lineSegments>
      )}

      {scene3d === 'rain' && edgePositions.length > 0 && (
        <lineSegments ref={rainGroupRef}>
          <bufferGeometry key={`rain-${bufferKey}`}>
            <bufferAttribute
              attach="attributes-position"
              count={edgePositions.length / 3}
              array={edgePositions}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color={accent} transparent opacity={Math.min(0.75, 0.48 * glowProfile.opacityMult)} />
        </lineSegments>
      )}

      {scene3d === 'meteor-shower' && edgePositions.length > 0 && (
        <lineSegments ref={meteorGroupRef}>
          <bufferGeometry key={`meteor-${bufferKey}`}>
            <bufferAttribute
              attach="attributes-position"
              count={edgePositions.length / 3}
              array={edgePositions}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color={secondary || accent} transparent opacity={Math.min(0.95, 0.72 * glowProfile.opacityMult)} />
        </lineSegments>
      )}

      {scene3d === 'christmas-tree' && (
        <ChristmasTreesScene speedMult={speedMult} glowProfile={glowProfile} />
      )}

      {scene3d === 'santa-sleigh' && (
        <SantaSleighScene speedMult={speedMult} glowProfile={glowProfile} />
      )}

      <Floating3DShapes
        scene3d={scene3d}
        accent={accent}
        secondary={secondary}
        speedMult={speedMult}
        glowProfile={glowProfile}
        lightBg={lightBg}
        scrollProgressRef={scrollProgressRef}
      />
    </group>
  );
}

export default function ThreeBackdrop({
  accentColor = '#e5b84b',
  secondaryColor = '#f43f5e',
  scene3d = 'aurora',
  atmosphereSpeed = 'balanced',
  atmosphereGlow = 'studio',
  parallaxDepth = 'immersive',
  motionIntensity = 'normal',
  lightBg = false,
  scrollProgressRef = null,
  className = '',
}) {
  const reducedMotion = useReducedMotion();
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (reducedMotion || parallaxDepth === 'off') {
      pointerRef.current = { x: 0, y: 0 };
      return undefined;
    }

    const handleMove = (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerRef.current = { x: nx, y: ny };
    };

    const handleReset = () => {
      pointerRef.current = { x: 0, y: 0 };
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerleave', handleReset);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerleave', handleReset);
    };
  }, [reducedMotion, parallaxDepth]);

  const fallback = (
    <StaticBackdropFallback
      accentColor={accentColor}
      secondaryColor={secondaryColor}
      className={className}
    />
  );

  if (reducedMotion) {
    return fallback;
  }

  return (
    <div className={`pointer-events-none absolute inset-0 ${className}`}>
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas camera={{ position: [0, 0, 5.8], fov: 52 }} dpr={[1, 1.5]}>
          <AtmosphericCameraRig
            pointerRef={pointerRef}
            parallaxDepth={parallaxDepth}
            scrollProgressRef={scrollProgressRef}
          />
          <SceneParticles
            scene3d={scene3d}
            accent={accentColor}
            secondary={secondaryColor}
            atmosphereSpeed={atmosphereSpeed}
            atmosphereGlow={atmosphereGlow}
            motionIntensity={motionIntensity}
            lightBg={lightBg}
            scrollProgressRef={scrollProgressRef}
          />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
