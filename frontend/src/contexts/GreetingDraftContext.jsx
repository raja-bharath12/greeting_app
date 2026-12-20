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

const EMPTY_CHANGED_STEPS = {
  1: false,
  2: false,
  3: false,
  4: false,
  5: false,
};

const INITIAL_DRAFT = {
  id: null,
  occasionId: 1,
  occasionSlug: 'birthday',
  occasionName: 'Birthday',
  customOccasionName: '',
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
  closeMode: 'never',
  closeDurationValue: 1,
  closeDurationUnit: 'days',
  customCloseAt: '',
  postOpenPreset: 'off',
  postOpenValue: 24,
  postOpenUnit: 'hours',
  media: [],
  chaptersJson: '[]',
  stickersJson: '[]',
  eventConfigJson: '',
  giftConfigJson: '',
  changedSteps: { ...EMPTY_CHANGED_STEPS },
  maxUnlockedStep: 1,
};

export function GreetingDraftProvider({ children }) {
  const [draft, setDraft] = useState(() => {
    try {
      const saved = sessionStorage.getItem('wishora_draft');
      if (!saved) return INITIAL_DRAFT;
      const parsed = JSON.parse(saved);
      return {
        ...INITIAL_DRAFT,
        ...parsed,
        changedSteps: { ...EMPTY_CHANGED_STEPS, ...(parsed.changedSteps || {}) },
        maxUnlockedStep: Math.min(5, Math.max(1, Number(parsed.maxUnlockedStep) || 1)),
      };
    } catch {
      return INITIAL_DRAFT;
    }
  });

  const persist = (next) => {
    try {
      sessionStorage.setItem('wishora_draft', JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
    return next;
  };

  const updateDraft = (patch, options = {}) => {
    setDraft((prev) => {
      const patchObj = typeof patch === 'function' ? patch(prev) : patch;
      const next = { ...prev, ...patchObj };
      const stepFlag = options?.step;
      const stepsFlag = options?.steps;
      const unlockStep = options?.unlockStep;

      if (stepFlag || Array.isArray(stepsFlag)) {
        const nextChanged = { ...EMPTY_CHANGED_STEPS, ...(prev.changedSteps || {}), ...(patchObj.changedSteps || {}) };
        if (stepFlag) nextChanged[stepFlag] = true;
        if (Array.isArray(stepsFlag)) {
          stepsFlag.forEach((s) => {
            nextChanged[s] = true;
          });
        }
        next.changedSteps = nextChanged;
      }
      if (unlockStep) {
        next.maxUnlockedStep = Math.max(Number(prev.maxUnlockedStep) || 1, Number(next.maxUnlockedStep) || 1, unlockStep);
      }
      return persist(next);
    });
  };

  const markStepChanged = (stepNum, changed = true) => {
    setDraft((prev) =>
      persist({
        ...prev,
        changedSteps: {
          ...EMPTY_CHANGED_STEPS,
          ...(prev.changedSteps || {}),
          [stepNum]: changed,
        },
      })
    );
  };

  const unlockStep = (stepNum) => {
    setDraft((prev) => {
      const target = Math.min(5, Math.max(Number(prev.maxUnlockedStep) || 1, Number(stepNum) || 1));
      if (target === prev.maxUnlockedStep) return prev;
      return persist({ ...prev, maxUnlockedStep: target });
    });
  };

  const resetDraftWith = (patch = {}, options = {}) => {
    const nextChanged = { ...EMPTY_CHANGED_STEPS };
    if (options?.step) nextChanged[options.step] = true;
    if (Array.isArray(options?.steps)) {
      options.steps.forEach((s) => {
        nextChanged[s] = true;
      });
    }
    const next = persist({
      ...INITIAL_DRAFT,
      ...patch,
      changedSteps: nextChanged,
      maxUnlockedStep: Math.min(5, Math.max(1, Number(options?.unlockStep) || 1)),
    });
    setDraft(next);
  };

  const resetDraft = () => {
    sessionStorage.removeItem('wishora_draft');
    setDraft(INITIAL_DRAFT);
  };

  return (
    <GreetingDraftContext.Provider
      value={{ draft, updateDraft, markStepChanged, unlockStep, resetDraft, resetDraftWith }}
    >
      {children}
    </GreetingDraftContext.Provider>
  );
}

export const useGreetingDraft = () => useContext(GreetingDraftContext);
