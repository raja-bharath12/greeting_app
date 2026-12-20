import RealAtmosphereCanvas from './RealAtmosphereCanvas';
import { useReducedMotion } from '../../hooks/useReducedMotion';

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

export default function ThreeBackdrop({
  accentColor = '#e5b84b',
  secondaryColor = '#f43f5e',
  scene3d = 'aurora',
  atmosphereSpeed = 'balanced',
  atmosphereGlow = 'studio',
  motionIntensity = 'normal',
  lightBg = false,
  className = '',
}) {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return (
      <StaticBackdropFallback
        accentColor={accentColor}
        secondaryColor={secondaryColor}
        className={className}
      />
    );
  }

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <StaticBackdropFallback
        accentColor={accentColor}
        secondaryColor={secondaryColor}
        className="opacity-25"
      />
      <RealAtmosphereCanvas
        accentColor={accentColor}
        secondaryColor={secondaryColor}
        scene3d={scene3d}
        atmosphereSpeed={atmosphereSpeed}
        atmosphereGlow={atmosphereGlow}
        motionIntensity={motionIntensity}
        lightBg={lightBg}
      />
    </div>
  );
}
