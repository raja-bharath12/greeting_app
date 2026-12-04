import { createContext, useContext, useState } from 'react';

const GreetingDraftContext = createContext();

const DEFAULT_THEME_CONFIG = JSON.stringify({
  bg: '#0f0c14',
  bgGradient: 'radial-gradient(circle at 20% 20%, #2d1b4e 0%, #0f0c14 60%, #1a1205 100%)',
  accent: '#d4af37',
  secondary: '#f59e0b',
  particle: 'confetti',
  scene3d: 'aurora',
  atmosphereSpeed: 'balanced',
  atmosphereGlow: 'studio',
  motif: 'cake-sparkle',
  pattern: 'bokeh',
  cardStyle: 'royal-frame',
  layout: 'centered',
  recommendedReveal: 'GIFT_BOX',
  font: 'Playfair Display',
  motionIntensity: 'normal',
  interactiveProp: 'balloons',
  parallaxDepth: 'immersive',
  safeZoneMode: 'adaptive',
  photoLayout: 'polaroid-scatter',
  photoMotion: 'fade-rise',
  photoMotionSpeed: 'normal',
});

const INITIAL_DRAFT = {
  id: null,
  occasionId: 1,
  occasionSlug: 'birthday',
  occasionName: 'Birthday',
  themeId: 1,
  themeName: 'Royal Gold',
  themeConfigJson: DEFAULT_THEME_CONFIG,
  customThemeConfigJson: '',
  musicId: 1,
  musicTitle: 'Golden Celebration',
  musicAudioUrl: '',
  customMusicUrl: '',
  customMusicTitle: '',
  musicStartSec: 0,
  musicDurationSec: 30,
  recipientName: '',
  senderName: '',
  relationship: 'Best Friend',
  tone: 'Emotional',
  language: 'English',
  emotion: 'surprise',
  message: '',
  secretMessage: '',
  surpriseRevealType: 'GIFT_BOX',
  experienceType: 'INTERACTIVE',
  voiceNarrationEnabled: false,
  voiceId: 'en-IN-female',
  voiceAudioUrl: '',
  customVoiceUrl: '',
  videoResolution: '1080p',
  videoAspectRatio: '16:9',
  durationSeconds: 30,
  scheduledAt: '',
  media: [],
  chaptersJson: '[]',
  stickersJson: '[]',
  eventConfigJson: '',
  giftConfigJson: '',
};

export function GreetingDraftProvider({ children }) {
  const [draft, setDraft] = useState(() => {
    try {
      const saved = sessionStorage.getItem('wishora_draft');
      return saved ? { ...INITIAL_DRAFT, ...JSON.parse(saved) } : INITIAL_DRAFT;
    } catch {
      return INITIAL_DRAFT;
    }
  });

  const updateDraft = (patch) => {
    setDraft((prev) => {
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      sessionStorage.setItem('wishora_draft', JSON.stringify(next));
      return next;
    });
  };

  const resetDraft = () => {
    sessionStorage.removeItem('wishora_draft');
    setDraft(INITIAL_DRAFT);
  };

  return (
    <GreetingDraftContext.Provider value={{ draft, updateDraft, resetDraft }}>
      {children}
    </GreetingDraftContext.Provider>
  );
}

export const useGreetingDraft = () => useContext(GreetingDraftContext);
