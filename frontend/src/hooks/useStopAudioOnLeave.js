import { useEffect, useRef } from 'react';

/**
 * Stops active audio playback whenever the user minimizes the browser/app,
 * switches tabs, locks the screen, closes/navigates away, or unmounts.
 */
export function useStopAudioOnLeave(onStop) {
  const stopRef = useRef(onStop);
  stopRef.current = onStop;

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopRef.current?.();
      }
    };
    const handleLeave = () => {
      stopRef.current?.();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handleLeave);
    window.addEventListener('beforeunload', handleLeave);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handleLeave);
      window.removeEventListener('beforeunload', handleLeave);
      stopRef.current?.();
    };
  }, []);
}
