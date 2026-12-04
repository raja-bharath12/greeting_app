export const VOICE_CATALOG = [
  {
    id: 'en-IN-female',
    name: 'Neerja (Female)',
    language: 'English',
    langCode: 'en-IN',
    gender: 'FEMALE',
    description: 'Warm expressive English female narration',
    pitch: 1.08,
    rate: 0.95,
  },
  {
    id: 'en-IN-male',
    name: 'Prabhat (Male)',
    language: 'English',
    langCode: 'en-IN',
    gender: 'MALE',
    description: 'Deep reassuring English male narration',
    pitch: 0.84,
    rate: 0.94,
  },
  {
    id: 'ta-IN-female',
    name: 'Pallavi (Female)',
    language: 'Tamil',
    langCode: 'ta-IN',
    gender: 'FEMALE',
    description: 'Gentle melodic Tamil female voice',
    pitch: 1.08,
    rate: 0.94,
  },
  {
    id: 'ta-IN-male',
    name: 'Valluvar (Male)',
    language: 'Tamil',
    langCode: 'ta-IN',
    gender: 'MALE',
    description: 'Rich dignified Tamil male voice',
    pitch: 0.84,
    rate: 0.93,
  },
  {
    id: 'hi-IN-female',
    name: 'Swara (Female)',
    language: 'Hindi',
    langCode: 'hi-IN',
    gender: 'FEMALE',
    description: 'Heartfelt Hindi female narration',
    pitch: 1.08,
    rate: 0.94,
  },
  {
    id: 'hi-IN-male',
    name: 'Madhur (Male)',
    language: 'Hindi',
    langCode: 'hi-IN',
    gender: 'MALE',
    description: 'Warm storytelling Hindi male voice',
    pitch: 0.84,
    rate: 0.93,
  },
  {
    id: 'ml-IN-female',
    name: 'Sobhana (Female)',
    language: 'Malayalam',
    langCode: 'ml-IN',
    gender: 'FEMALE',
    description: 'Soft affectionate Malayalam female voice',
    pitch: 1.08,
    rate: 0.94,
  },
  {
    id: 'ml-IN-male',
    name: 'Midhun (Male)',
    language: 'Malayalam',
    langCode: 'ml-IN',
    gender: 'MALE',
    description: 'Clear grounded Malayalam male voice',
    pitch: 0.84,
    rate: 0.93,
  },
  {
    id: 'te-IN-female',
    name: 'Shruti (Female)',
    language: 'Telugu',
    langCode: 'te-IN',
    gender: 'FEMALE',
    description: 'Bright celebratory Telugu female voice',
    pitch: 1.08,
    rate: 0.94,
  },
  {
    id: 'te-IN-male',
    name: 'Mohan (Male)',
    language: 'Telugu',
    langCode: 'te-IN',
    gender: 'MALE',
    description: 'Warm ceremonial Telugu male voice',
    pitch: 0.84,
    rate: 0.93,
  },
];

const FEMALE_KEYWORDS = [
  'female', 'neerja', 'pallavi', 'swara', 'sobhana', 'shruti', 'zira', 'hazel',
  'heera', 'kalpana', 'aditi', 'lekha', 'samantha', 'victoria', 'aria', 'jenny',
  'susan', 'karen', 'raveena', 'veena', 'kanya', 'priya',
];

const MALE_KEYWORDS = [
  'male', 'prabhat', 'valluvar', 'madhur', 'midhun', 'mohan', 'david', 'mark',
  'ravi', 'hemant', 'daniel', 'george', 'alex', 'ryan', 'guy', 'christopher', 'arjun',
];

export function getVoicesForLanguage(language = 'English') {
  const matched = VOICE_CATALOG.filter(
    (v) => v.language.toLowerCase() === String(language).toLowerCase()
  );
  return matched.length > 0 ? matched : VOICE_CATALOG.slice(0, 2);
}

export function resolveVoicePreset(voiceId, language = 'English') {
  if (voiceId) {
    const direct = VOICE_CATALOG.find(
      (v) => v.id.toLowerCase() === String(voiceId).trim().toLowerCase()
    );
    if (direct) return direct;
  }
  const langVoices = getVoicesForLanguage(language);
  const looksMale = voiceId === 'pNInz6obpgDQGcFmaJgB';
  return (
    langVoices.find((v) => v.gender === (looksMale ? 'MALE' : 'FEMALE')) || langVoices[0]
  );
}

export function switchLanguageKeepGender(currentVoiceId, nextLanguage) {
  const current = resolveVoicePreset(currentVoiceId, nextLanguage);
  const nextVoices = getVoicesForLanguage(nextLanguage);
  const matched = nextVoices.find((v) => v.gender === current.gender) || nextVoices[0];
  return matched.id;
}

export function buildVoiceSampleText(
  language = 'English',
  recipientName = '',
  senderName = '',
  occasionName = 'celebration'
) {
  const recipient = recipientName?.trim() || 'friend';
  const sender = senderName?.trim() || 'Wishora';
  const occasion = occasionName?.trim() || 'celebration';

  switch (language) {
    case 'Tamil':
      return `வணக்கம் ${recipient}! ${sender} அனுப்பும் இனிய ${occasion} நல்வாழ்த்துக்கள்.`;
    case 'Hindi':
      return `नमस्ते ${recipient}! ${sender} की ओर से आपको हार्दिक शुभकामनाएँ।`;
    case 'Malayalam':
      return `നമസ്കാരം ${recipient}! ${sender} നേരുന്ന സ്നേഹപൂർണ്ണമായ ആശംസകൾ.`;
    case 'Telugu':
      return `నమస్కారం ${recipient}! ${sender} పంపిన హృదయపూర్వక శుభాకాంక్షలు.`;
    default:
      return `Hello ${recipient}! Wishing you a joyful ${occasion} from ${sender}.`;
  }
}

function scoreBrowserVoice(voice, langCode, desiredGender) {
  const vLang = (voice.lang || '').toLowerCase();
  const vName = (voice.name || '').toLowerCase();
  const prefix = langCode.split('-')[0].toLowerCase();

  let score = 0;
  if (vLang === langCode.toLowerCase()) score += 100;
  else if (vLang.startsWith(prefix)) score += 65;
  else if (prefix === 'en' && vLang.startsWith('en')) score += 45;
  else return -1;

  const targetWords = desiredGender === 'MALE' ? MALE_KEYWORDS : FEMALE_KEYWORDS;
  const oppositeWords = desiredGender === 'MALE' ? FEMALE_KEYWORDS : MALE_KEYWORDS;

  if (targetWords.some((kw) => vName.includes(kw))) score += 30;
  if (oppositeWords.some((kw) => vName.includes(kw))) score -= 25;
  if (vName.includes('natural') || vName.includes('neural') || vName.includes('google')) score += 10;

  return score;
}

export function pickBrowserSpeechVoice(langCode, desiredGender) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  let bestVoice = null;
  let bestScore = -1;

  for (const voice of voices) {
    const score = scoreBrowserVoice(voice, langCode, desiredGender);
    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
    }
  }
  return bestVoice;
}

export function speakWithBrowserVoice({
  text,
  language = 'English',
  voiceId,
  onBoundary,
  onEnd,
  onError,
}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text?.trim()) {
    onError?.('Speech synthesis is unavailable in this browser.');
    return { supported: false, matchedVoice: false, langCode: 'en-IN', preset: resolveVoicePreset(voiceId, language) };
  }

  const preset = resolveVoicePreset(voiceId, language);
  window.speechSynthesis.cancel();

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = preset.langCode;
  utter.rate = preset.rate;
  utter.pitch = preset.pitch;

  const selectedVoice = pickBrowserSpeechVoice(preset.langCode, preset.gender);
  if (selectedVoice) {
    utter.voice = selectedVoice;
    utter.lang = selectedVoice.lang || preset.langCode;
  }

  if (onBoundary) utter.onboundary = onBoundary;
  if (onEnd) utter.onend = onEnd;
  if (onError) utter.onerror = onError;

  window.speechSynthesis.speak(utter);

  return {
    supported: true,
    matchedVoice: Boolean(selectedVoice),
    matchedVoiceName: selectedVoice?.name || null,
    langCode: preset.langCode,
    preset,
  };
}
