import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { createAtmosphereRenderer } from './atmosphereEngine';

export default function RealAtmosphereCanvas({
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
  const canvasRef = useRef(null);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = 1;
    let height = 1;
    let dpr = 1;
    let rafId = 0;
    let lastTs = performance.now();
    let isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';

    const measure = () => {
      const parent = canvas.parentElement;
      width = Math.max(1, parent?.clientWidth || window.innerWidth);
      height = Math.max(1, parent?.clientHeight || window.innerHeight);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    measure();
    const renderer = createAtmosphereRenderer({
      accentColor,
      secondaryColor,
      scene3d,
      atmosphereSpeed,
      atmosphereGlow,
      motionIntensity,
      lightBg,
      width,
      height,
    });

    const resize = () => {
      measure();
      renderer.resize(width, height);
    };

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener('resize', resize, { passive: true });

    const frame = (ts) => {
      if (isHidden) {
        rafId = 0;
        return;
      }
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      renderer.renderFrame(ctx, rawDt, { clear: true });
      rafId = requestAnimationFrame(frame);
    };

    const handleVisibilityChange = () => {
      isHidden = document.visibilityState === 'hidden';
      if (isHidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(frame);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (!isHidden) {
      rafId = requestAnimationFrame(frame);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion, scene3d, accentColor, secondaryColor, atmosphereSpeed, atmosphereGlow, motionIntensity, lightBg]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
