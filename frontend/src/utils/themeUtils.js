export function parseThemeConfig(configJson) {
  const defaults = {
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
    cardStyle: 'glass',
    layout: 'centered',
    recommendedReveal: 'GIFT_BOX',
    font: 'Playfair Display',
    motionIntensity: 'normal',
    interactiveProp: 'balloons',
    parallaxDepth: 'immersive',
    safeZoneMode: 'adaptive',
    photoLayout: 'polaroid-scatter',
    photoFit: 'contain',
    photoFitMap: {},
    photoMotion: 'fade-rise',
    photoMotionSpeed: 'normal',
    bgMode: 'default',
    bgPhotoStyle: 'single',
    bgPhotoUrls: [],
    bgCustomPhotos: [],
    bgCustomVideos: [],
    fullPagePhotoUrl: '',
    fullPagePhotoFit: 'smart',
    fullPagePhotoPosX: 50,
    fullPagePhotoPosY: 50,
    fullPagePhotoScale: 1,
    fullPagePhotoOverlay: 0.45,
    fullPagePhotoFilter: 'none',
    fullPageVideoUrl: '',
    fullPageVideoFit: 'smart',
    fullPageVideoPosX: 50,
    fullPageVideoPosY: 50,
    fullPageVideoScale: 1,
    fullPageVideoOverlay: 0.45,
    fullPageVideoMuted: true,
  };
  try {
    const parsed = typeof configJson === 'string' ? JSON.parse(configJson) : configJson || {};
    const clampNum = (val, min, max, fallback) => {
      const n = Number(val);
      return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
    };
    const parsedBgPhotoUrls = Array.isArray(parsed.bgPhotoUrls)
      ? parsed.bgPhotoUrls.filter((u) => typeof u === 'string' && u.trim())
      : defaults.bgPhotoUrls;
    const parsedBgCustomPhotos = Array.isArray(parsed.bgCustomPhotos)
      ? parsed.bgCustomPhotos.filter((u) => typeof u === 'string' && u.trim())
      : defaults.bgCustomPhotos;
    const parsedBgCustomVideos = Array.isArray(parsed.bgCustomVideos)
      ? parsed.bgCustomVideos.filter((u) => typeof u === 'string' && u.trim())
      : defaults.bgCustomVideos;
    const inferredBgMode = parsed.bgMode
      ? parsed.bgMode
      : parsed.fullPageVideoUrl
      ? 'video'
      : parsed.fullPagePhotoUrl || parsedBgPhotoUrls.length > 0
      ? 'photo'
      : 'default';
    return {
      ...defaults,
      ...parsed,
      bg: parsed.bg || defaults.bg,
      bgGradient: parsed.bgGradient || parsed.bg || defaults.bgGradient,
      accent: parsed.accent || defaults.accent,
      secondary: parsed.secondary || parsed.accent || defaults.secondary,
      particle: parsed.particle || defaults.particle,
      scene3d: parsed.scene3d || defaults.scene3d,
      atmosphereSpeed: parsed.atmosphereSpeed || defaults.atmosphereSpeed,
      atmosphereGlow: parsed.atmosphereGlow || defaults.atmosphereGlow,
      motif: parsed.motif || defaults.motif,
      pattern: parsed.pattern || defaults.pattern,
      cardStyle: parsed.cardStyle || defaults.cardStyle,
      layout: parsed.layout || defaults.layout,
      recommendedReveal: parsed.recommendedReveal || defaults.recommendedReveal,
      font: parsed.font || defaults.font,
      motionIntensity: parsed.motionIntensity || defaults.motionIntensity,
      interactiveProp: parsed.interactiveProp || defaults.interactiveProp,
      parallaxDepth: parsed.parallaxDepth || defaults.parallaxDepth,
      safeZoneMode: parsed.safeZoneMode || defaults.safeZoneMode,
      photoLayout: parsed.photoLayout || defaults.photoLayout,
      photoFit: parsed.photoFit === 'cover' ? 'cover' : 'contain',
      photoFitMap:
        parsed.photoFitMap && typeof parsed.photoFitMap === 'object' && !Array.isArray(parsed.photoFitMap)
          ? parsed.photoFitMap
          : {},
      photoMotion: parsed.photoMotion || defaults.photoMotion,
      photoMotionSpeed: parsed.photoMotionSpeed || defaults.photoMotionSpeed,
      bgMode: inferredBgMode,
      bgPhotoStyle: parsed.bgPhotoStyle || defaults.bgPhotoStyle,
      bgPhotoUrls: parsedBgPhotoUrls,
      bgCustomPhotos: parsedBgCustomPhotos,
      bgCustomVideos: parsedBgCustomVideos,
      fullPagePhotoUrl: parsed.fullPagePhotoUrl || defaults.fullPagePhotoUrl,
      fullPagePhotoFit: parsed.fullPagePhotoFit || defaults.fullPagePhotoFit,
      fullPagePhotoPosX: clampNum(parsed.fullPagePhotoPosX, 0, 100, defaults.fullPagePhotoPosX),
      fullPagePhotoPosY: clampNum(parsed.fullPagePhotoPosY, 0, 100, defaults.fullPagePhotoPosY),
      fullPagePhotoScale: clampNum(parsed.fullPagePhotoScale, 1, 2.5, defaults.fullPagePhotoScale),
      fullPagePhotoOverlay: clampNum(parsed.fullPagePhotoOverlay, 0.05, 0.85, defaults.fullPagePhotoOverlay),
      fullPagePhotoFilter: parsed.fullPagePhotoFilter || defaults.fullPagePhotoFilter,
      fullPageVideoUrl: parsed.fullPageVideoUrl || defaults.fullPageVideoUrl,
      fullPageVideoFit: parsed.fullPageVideoFit || defaults.fullPageVideoFit,
      fullPageVideoPosX: clampNum(parsed.fullPageVideoPosX, 0, 100, defaults.fullPageVideoPosX),
      fullPageVideoPosY: clampNum(parsed.fullPageVideoPosY, 0, 100, defaults.fullPageVideoPosY),
      fullPageVideoScale: clampNum(parsed.fullPageVideoScale, 1, 2.5, defaults.fullPageVideoScale),
      fullPageVideoOverlay: clampNum(parsed.fullPageVideoOverlay, 0.05, 0.85, defaults.fullPageVideoOverlay),
      fullPageVideoMuted: parsed.fullPageVideoMuted !== undefined ? Boolean(parsed.fullPageVideoMuted) : defaults.fullPageVideoMuted,
    };
  } catch {
    return defaults;
  }
}

export function isLightColor(hex) {
  if (!hex || !hex.startsWith('#') || hex.length < 7) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

export function getSafeTextPalette(cfg) {
  const lightBg = isLightColor(cfg.bg);
  const highContrast = cfg.safeZoneMode === 'high-contrast';

  if (lightBg) {
    return {
      lightBg: true,
      primaryText: '#0f172a',
      mutedText: '#334155',
      safeSurface: highContrast ? 'rgba(255, 255, 255, 0.82)' : 'rgba(255, 255, 255, 0.14)',
      safeBorder: 'rgba(15, 23, 42, 0.2)',
      textShadow: highContrast
        ? 'none'
        : '0 1px 12px rgba(255, 255, 255, 0.92), 0 0 3px rgba(255, 255, 255, 0.95)',
      scrimOverlay: highContrast
        ? 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.1) 70%)'
        : 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.12) 0%, transparent 65%)',
    };
  }

  return {
    lightBg: false,
    primaryText: '#f8fafc',
    mutedText: '#e2e8f0',
    safeSurface: highContrast ? 'rgba(9, 9, 15, 0.72)' : 'rgba(10, 8, 18, 0.12)',
    safeBorder: `${cfg.accent}55`,
    textShadow: highContrast
      ? '0 1px 4px rgba(0, 0, 0, 0.45)'
      : '0 2px 14px rgba(0, 0, 0, 0.82), 0 1px 3px rgba(0, 0, 0, 0.7)',
    scrimOverlay: highContrast
      ? 'radial-gradient(circle at 50% 45%, rgba(5,5,12,0.58) 0%, rgba(5,5,12,0.16) 72%)'
      : 'radial-gradient(circle at 50% 45%, rgba(8,6,18,0.12) 0%, transparent 65%)',
  };
}

export const EMOTION_OPTIONS = [
  { id: 'smile', label: 'Make them smile', emoji: '😊', desc: 'Warm, cheerful, uplifting energy' },
  { id: 'emotional', label: 'Make them emotional', emoji: '🥹', desc: 'Deep heartfelt storytelling & memories' },
  { id: 'special', label: 'Make them feel special', emoji: '✨', desc: 'Royal luxury, golden accents, elegance' },
  { id: 'surprise', label: 'Surprise them', emoji: '🎁', desc: 'Playful mystery reveal & fireworks' },
  { id: 'laugh', label: 'Make them laugh', emoji: '😂', desc: 'Bright pop energy & joyful banter' },
];

export const REVEAL_TYPES = [
  { id: 'CANDLE_LIGHT_UP', label: 'Light the Room Candles', desc: 'Tap 5 candles in darkness — each flame lights up the page, then blow!' },
  { id: 'SUNRISE_DAWN', label: 'Interactive Sunrise', desc: 'Slide the sun upward from midnight sky to golden daylight' },
  { id: 'BULB_GLOW', label: 'Pull Edison Bulb Cord', desc: 'Tug the swinging chain 3 times to brighten the dark room to 100%' },
  { id: 'CANDLE_BLOW_WISH', label: 'Blow Out Wish Candles', desc: 'Blow into your mic (or tap) to bend flames & reveal your surprise' },
  { id: 'FIREWORK_IGNITE', label: 'Ignite Sky Fireworks', desc: 'Launch 3 glowing rockets that flash & light the night sky' },
  { id: 'DIYA_AURA', label: 'Festival Diya Glow', desc: 'Light 5 oil lamps to spread warm saffron radiance across the page' },
  { id: 'CONSTELLATION_CONNECT', label: 'Trace Starlight', desc: 'Connect 5 twinkling stars to spark a supernova reveal' },
  { id: 'CURTAIN_SPOTLIGHT', label: 'Velvet Spotlight Stage', desc: 'Sweep a golden spotlight across velvet curtains & draw them open' },
  { id: 'FROST_MELT', label: 'Warm Frost Glass', desc: 'Rub icy frosted glass to melt it away and warm the greeting' },
  { id: 'WAX_ENVELOPE_GLOW', label: 'Glowing Wax Seal', desc: 'Crack an embossed royal monogram seal radiating golden light' },
];

export const INTERACTIVE_PROP_OPTIONS = [
  { id: 'balloons', label: 'Poppable Balloons', desc: 'Tap floating balloons around the card to pop confetti' },
  { id: 'fireworks', label: 'Interactive Fireworks', desc: 'Tap anywhere in the sky to launch custom firework bursts' },
  { id: 'swaying-decor', label: 'Swaying Festive Decor', desc: 'Spring-physics garlands, lanterns & ornaments along top corners' },
  { id: 'floating-hearts', label: 'Interactive Hearts', desc: 'Tap floating luminous hearts to burst sparkles' },
  { id: 'color-splash', label: 'Holi Color Splash', desc: 'Tap anywhere to splash vibrant gulal clouds & pigment bursts' },
  { id: 'all-festive', label: 'Studio All-In-One', desc: 'Swaying garlands + poppable balloons + tap fireworks' },
  { id: 'none', label: 'Minimal Calm', desc: 'No extra interactive perimeter props' },
];

export const PARALLAX_OPTIONS = [
  { id: 'immersive', label: 'Immersive 4-Layer Depth' },
  { id: 'subtle', label: 'Subtle Gentle Depth' },
  { id: 'off', label: 'Flat Static Stage' },
];

export const SAFE_ZONE_OPTIONS = [
  { id: 'adaptive', label: 'Transparent Glass (Photo & 3D Visible)' },
  { id: 'high-contrast', label: 'Maximum Contrast Lock' },
];

export const SCENE_3D_OPTIONS = [
  { id: 'white-blizzard', label: 'Full White Snow', tag: 'Pure Blizzard', category: 'nature', desc: 'Dense pure-white snowstorm & snowy ground banks' },
  { id: 'grand-christmas-forest', label: 'Christmas Forest', tag: '5 Pine Trees', category: 'festive', desc: 'Snowy forest of blinking trees, stars & gifts' },
  { id: 'living-flame', label: 'Living Flame', tag: 'Fire & Embers', category: 'festive', desc: 'Glowing rising flames & swirling warm sparks' },
  { id: 'water-flow', label: 'Water Flow & Waves', tag: 'Ocean Current', category: 'nature', desc: 'Undulating aqua waves, caustic rays & spray' },
  { id: 'lightning-storm', label: 'Thunder & Lightning', tag: 'Storm Bolts', category: 'nature', desc: 'Heavy rain with forked sky lightning flashes' },
  { id: 'golden-spark-waterfall', label: 'Spark Waterfall', tag: 'Champagne Rain', category: 'festive', desc: 'Shimmering golden curtains raining downward' },
  { id: 'firefly-meadow', label: 'Firefly Meadow', tag: 'Glowing Night', category: 'nature', desc: 'Pulsing emerald-gold fireflies over swaying grass' },
  { id: 'underwater-bubbles', label: 'Ocean Bubbles', tag: 'Deep Aqua', category: 'nature', desc: 'Underwater light shafts & rising soap bubbles' },
  { id: 'golden-sunbeams', label: 'Golden Sunbeams', tag: 'Cathedral Rays', category: 'romantic', desc: 'Diagonal sunlight shafts & floating gold dust' },
  { id: 'cherry-blossom-wind', label: 'Sakura Wind', tag: 'Pink Gust', category: 'romantic', desc: 'Sweeping gusts of blush cherry blossom petals' },
  { id: 'lava-lamp-aura', label: 'Liquid Silk Flow', tag: 'Molten Glow', category: 'romantic', desc: 'Slow-morphing glowing liquid-glass color blobs' },
  { id: 'autumn-leaves', label: 'Autumn Breeze', tag: 'Falling Leaves', category: 'nature', desc: 'Crimson & gold leaves tumbling in the wind' },
  { id: 'snowfall', label: 'Real Snowfall', tag: 'Crystals & Wind', category: 'nature', desc: '3-depth rotating snow crystals & soft bokeh' },
  { id: 'fireworks', label: 'Real Firecrackers', tag: 'Aerial Rockets', category: 'festive', desc: 'Launching shells with trails & gravity sparks' },
  { id: 'holi-gulal', label: 'Holi Color Clouds', tag: 'Gulal Powder', category: 'festive', desc: 'Billowing vibrant pink, cyan & marigold bursts' },
  { id: 'christmas-tree', label: 'Christmas Tree Lights', tag: 'Multicolor Glow', category: 'festive', desc: 'Glowing pine trees with blinking fairy bulbs' },
  { id: 'santa-sleigh', label: "Santa's Sleigh & Deer", tag: 'Flying Sky Ride', category: 'festive', desc: 'Moonlit Santa & Rudolph trailing stardust' },
  { id: 'lanterns', label: 'Sky Lanterns', tag: 'Warm Embers', category: 'festive', desc: 'Glowing paper lanterns drifting upward' },
  { id: 'floating-lotus', label: 'Sacred Lotus Glow', tag: 'Temple Aura', category: 'festive', desc: 'Warm rising golden glow & serene embers' },
  { id: 'confetti', label: 'Metallic Confetti', tag: 'Tumbling Foil', category: 'festive', desc: 'Flipping shiny foil strips for parties' },
  { id: 'petals', label: 'Falling Rose Petals', tag: '3D Tumble', category: 'romantic', desc: 'Soft blossoms swaying in a gentle breeze' },
  { id: 'hearts', label: 'Floating Hearts', tag: 'Warm Blush', category: 'romantic', desc: 'Luminous glowing hearts rising gently' },
  { id: 'bokeh-orbs', label: 'Cinema Bokeh Lights', tag: 'Soft Depth', category: 'romantic', desc: 'Dreamy glowing out-of-focus light orbs' },
  { id: 'rain', label: 'Monsoon Rain', tag: 'Streaks & Ripples', category: 'nature', desc: 'Angled rain drops & rippling water rings' },
  { id: 'aurora', label: 'Northern Lights', tag: 'Aurora Waves', category: 'sky', desc: 'Shimmering polar curtains & twinkling stars' },
  { id: 'meteor-shower', label: 'Shooting Stars', tag: 'Meteor Trails', category: 'sky', desc: 'Fast blazing meteors across night sky' },
  { id: 'galaxy', label: 'Galaxy Spiral', tag: '4-Arm Nebula', category: 'sky', desc: 'Rotating cosmic nebula & stardust core' },
  { id: 'constellation', label: 'Star Constellation', tag: 'Linked Nodes', category: 'sky', desc: 'Floating stars joined by glowing beams' },
  { id: 'rings', label: 'Golden Orbit Rings', tag: 'Royal Halo', category: 'sky', desc: 'Smooth rotating rings & glowing pearls' },
  { id: 'crystal-prisms', label: 'Crystal Gem Prisms', tag: 'Facet Shimmer', category: 'romantic', desc: 'Floating glassy diamond prisms' },
];

export const OCCASION_RECOMMENDED_SCENES = {
  christmas: ['white-blizzard', 'grand-christmas-forest', 'christmas-tree', 'santa-sleigh', 'snowfall', 'golden-spark-waterfall'],
  holi: ['holi-gulal', 'confetti', 'fireworks', 'lava-lamp-aura', 'water-flow'],
  diwali: ['living-flame', 'fireworks', 'lanterns', 'golden-spark-waterfall', 'floating-lotus'],
  'new-year': ['golden-spark-waterfall', 'fireworks', 'confetti', 'meteor-shower', 'aurora'],
  birthday: ['golden-spark-waterfall', 'fireworks', 'confetti', 'living-flame', 'bokeh-orbs'],
  anniversary: ['cherry-blossom-wind', 'golden-sunbeams', 'hearts', 'petals', 'firefly-meadow'],
  wedding: ['golden-spark-waterfall', 'cherry-blossom-wind', 'petals', 'rings', 'golden-sunbeams'],
  love: ['cherry-blossom-wind', 'hearts', 'firefly-meadow', 'petals', 'lava-lamp-aura'],
  pongal: ['golden-sunbeams', 'living-flame', 'water-flow', 'floating-lotus', 'petals'],
  onam: ['water-flow', 'golden-sunbeams', 'petals', 'floating-lotus', 'firefly-meadow'],
  eid: ['lanterns', 'firefly-meadow', 'meteor-shower', 'constellation', 'aurora'],
  'miss-you': ['lightning-storm', 'rain', 'water-flow', 'firefly-meadow', 'constellation'],
  'get-well': ['golden-sunbeams', 'water-flow', 'cherry-blossom-wind', 'autumn-leaves', 'underwater-bubbles'],
  graduation: ['golden-spark-waterfall', 'fireworks', 'golden-sunbeams', 'confetti', 'rings'],
  'baby-shower': ['underwater-bubbles', 'white-blizzard', 'cherry-blossom-wind', 'bokeh-orbs', 'firefly-meadow'],
};

export const ATMOSPHERE_SPEED_OPTIONS = [
  { id: 'calm', label: 'Calm Drift' },
  { id: 'balanced', label: 'Balanced Studio' },
  { id: 'dynamic', label: 'Dynamic Energy' },
];

export const ATMOSPHERE_GLOW_OPTIONS = [
  { id: 'soft', label: 'Soft Ambient' },
  { id: 'studio', label: 'Studio Radiance' },
  { id: 'vivid', label: 'Vivid Bloom' },
];

export const ATMOSPHERE_MOOD_PRESETS = [
  { id: 'white-blizzard', label: 'Full White Snow', scene3d: 'white-blizzard', atmosphereSpeed: 'balanced', atmosphereGlow: 'vivid' },
  { id: 'living-flame', label: 'Living Flame', scene3d: 'living-flame', atmosphereSpeed: 'balanced', atmosphereGlow: 'vivid' },
  { id: 'water-flow', label: 'Water Flow', scene3d: 'water-flow', atmosphereSpeed: 'balanced', atmosphereGlow: 'studio' },
  { id: 'grand-christmas-forest', label: 'Christmas Forest', scene3d: 'grand-christmas-forest', atmosphereSpeed: 'balanced', atmosphereGlow: 'vivid' },
  { id: 'holi-blast', label: 'Holi Gulal Clouds', scene3d: 'holi-gulal', atmosphereSpeed: 'dynamic', atmosphereGlow: 'vivid' },
  { id: 'real-firecrackers', label: 'Real Firecrackers', scene3d: 'fireworks', atmosphereSpeed: 'balanced', atmosphereGlow: 'vivid' },
];

export const CARD_STYLE_OPTIONS = [
  { id: 'glass', label: 'Frosted Glass' },
  { id: 'royal-frame', label: 'Royal Filigree' },
  { id: 'polaroid', label: 'Polaroid Scrapbook' },
  { id: 'neon-cyber', label: 'Cyber Neon' },
  { id: 'editorial', label: 'Editorial Magazine' },
  { id: 'parchment', label: 'Warm Parchment' },
  { id: 'cinema-letterbox', label: 'Cinema Letterbox' },
];

export const LAYOUT_OPTIONS = [
  { id: 'centered', label: 'Centered Stage' },
  { id: 'split-showcase', label: 'Split Showcase' },
  { id: 'storybook', label: 'Storybook Chapters' },
  { id: 'marquee', label: 'Bold Marquee' },
];

export const PATTERN_OPTIONS = [
  { id: 'none', label: 'Clean' },
  { id: 'bokeh', label: 'Soft Bokeh' },
  { id: 'mandala', label: 'Mandala Lace' },
  { id: 'kolam', label: 'Tamil Kolam' },
  { id: 'grid', label: 'Cyber Grid' },
  { id: 'dots', label: 'Polka Stardust' },
  { id: 'stripes', label: 'Gala Rays' },
  { id: 'waves', label: 'Silk Waves' },
];

export const PARTICLE_OPTIONS = [
  { id: 'confetti', label: 'Confetti' },
  { id: 'hearts', label: 'Hearts' },
  { id: 'flowers', label: 'Blossoms' },
  { id: 'stars', label: 'Stars' },
  { id: 'fireworks', label: 'Fireworks' },
  { id: 'diyas', label: 'Festive Diyas' },
  { id: 'snow', label: 'Snowflakes' },
  { id: 'golddust', label: 'Gold Dust' },
  { id: 'sparkles', label: 'Sparkles' },
  { id: 'leaves', label: 'Botanical Leaves' },
  { id: 'bubbles', label: 'Dream Bubbles' },
  { id: 'raindrops', label: 'Raindrops' },
  { id: 'colorsplash', label: 'Holi Gulal Splash' },
];

export const MOTIF_OPTIONS = [
  { id: 'cake-sparkle', label: 'Celebration Crown & Sparkle' },
  { id: 'balloons-pop', label: 'Floating Balloons' },
  { id: 'cinema-spotlight', label: 'Cinema Reels' },
  { id: 'constellation-orb', label: 'Celestial Orb' },
  { id: 'golden-rings', label: 'Intertwined Rings' },
  { id: 'velvet-drape', label: 'Velvet Drape' },
  { id: 'mandap-arch', label: 'Palace Mandap Arch' },
  { id: 'floral-garland', label: 'Marigold Garland' },
  { id: 'arabesque-arch', label: 'Arabesque Arch' },
  { id: 'polaroid-collage', label: 'Snapshot Frame' },
  { id: 'cassette-retro', label: 'Retro Mixtape' },
  { id: 'rose-silhouette', label: 'Rose & Vines' },
  { id: 'eiffel-bokeh', label: 'Twilight Horizon' },
  { id: 'laurel-crest', label: 'Laurel Crest' },
  { id: 'grad-cap', label: 'Academic Horizon' },
  { id: 'diya-lamps', label: 'Glowing Diya Lamps' },
  { id: 'rangoli-mandala', label: 'Rangoli Mandala' },
  { id: 'tamil-kolam', label: 'Tamil Kolam' },
  { id: 'sugarcane-sun', label: 'Harvest Sun & Cane' },
  { id: 'pine-ornaments', label: 'Winter Pines' },
  { id: 'holiday-wreath', label: 'Holiday Wreath' },
  { id: 'winter-botanical', label: 'Winter Botanical Engraving' },
  { id: 'sapphire-baubles', label: 'Sapphire Glass Baubles' },
  { id: 'glitter-snowflake', label: 'Midnight Glitter Snowflake' },
  { id: 'watercolor-pine', label: 'Watercolor Frost Pine' },
  { id: 'midnight-clock', label: 'Midnight Countdown' },
  { id: 'champagne-rays', label: 'Champagne Rays' },
  { id: 'heritage-frame', label: 'Heritage Hearth' },
  { id: 'botanical-leaves', label: 'Botanical Foliage' },
  { id: 'origami-crane', label: 'Golden Origami' },
  { id: 'trophy-burst', label: 'Trophy Burst' },
  { id: 'ribbon-banner', label: 'Milestone Ribbon' },
  { id: 'cloud-cradle', label: 'Pastel Clouds & Moon' },
  { id: 'bunting-flags', label: 'Festive Bunting' },
  { id: 'key-hearth', label: 'Golden Key & Home' },
  { id: 'moon-crescent', label: 'Crescent & Lantern' },
  { id: 'pookalam-kasavu', label: 'Onam Pookalam & Kasavu' },
  { id: 'rakhi-thread', label: 'Sacred Rakhi Thread' },
  { id: 'holi-splash', label: 'Holi Gulal Splash' },
  { id: 'monsoon-rain', label: 'Monsoon Rain Clouds' },
  { id: 'vinyl-record', label: 'Vintage Vinyl & Melodies' },
  { id: 'twin-stars', label: 'Twin Constellation Stars' },
  { id: 'golden-quill', label: 'Mentor Golden Quill' },
  { id: 'sunlit-tea', label: 'Sunlit Teacup & Flowers' },
];

export const FONT_OPTIONS = [
  'Playfair Display',
  'Cormorant Garamond',
  'Space Grotesk',
  'Plus Jakarta Sans',
  'Fredoka',
  'Noto Sans Tamil',
  'Noto Sans Devanagari',
  'Noto Sans Malayalam',
  'Noto Sans Telugu',
];

export const PALETTE_PRESETS = [
  { name: 'Royal Noir & Gold', bg: '#0f0c14', bgGradient: 'radial-gradient(circle at 20% 20%, #2d1b4e 0%, #0f0c14 60%, #1a1205 100%)', accent: '#d4af37', secondary: '#f59e0b' },
  { name: 'Crimson Velvet', bg: '#2a0813', bgGradient: 'radial-gradient(circle at 50% 0%, #701a32 0%, #2a0813 60%, #140308 100%)', accent: '#fb7185', secondary: '#fcd34d' },
  { name: 'Emerald Noor', bg: '#022c22', bgGradient: 'radial-gradient(circle at 50% 15%, #065f46 0%, #022c22 65%, #01130e 100%)', accent: '#fbbf24', secondary: '#34d399' },
  { name: 'Cyber Neon', bg: '#050214', bgGradient: 'linear-gradient(135deg, #050214 0%, #311042 45%, #082f49 100%)', accent: '#22d3ee', secondary: '#f43f5e' },
  { name: 'Diwali Saffron', bg: '#240a03', bgGradient: 'radial-gradient(circle at 50% 20%, #9a3412 0%, #240a03 65%, #120401 100%)', accent: '#f59e0b', secondary: '#fb7185' },
  { name: 'Ivory Champagne', bg: '#fdfbf7', bgGradient: 'radial-gradient(circle at 50% 15%, #fef3c7 0%, #fdfbf7 60%, #f5efe6 100%)', accent: '#b45309', secondary: '#db2777' },
  { name: 'Blush Pastel', bg: '#fff1f5', bgGradient: 'linear-gradient(135deg, #fff1f5 0%, #ffe4e6 50%, #fdf4ff 100%)', accent: '#ec4899', secondary: '#a855f7' },
  { name: 'Cloud Nursery', bg: '#eff6ff', bgGradient: 'linear-gradient(155deg, #eff6ff 0%, #fce7f3 50%, #fef9c3 100%)', accent: '#3b82f6', secondary: '#ec4899' },
  { name: 'Holi Rainbow Gulal', bg: '#1e1035', bgGradient: 'radial-gradient(circle at 20% 25%, #be185d 0%, #1e1035 55%, #0e7490 100%)', accent: '#facc15', secondary: '#ec4899' },
  { name: 'Onam Kasavu Gold', bg: '#fffbeb', bgGradient: 'radial-gradient(circle at 50% 15%, #fef3c7 0%, #fffbeb 62%, #ecfccb 100%)', accent: '#b45309', secondary: '#15803d' },
];

export const STICKER_PRESETS = [
  'Made With Love',
  'Birthday Legend',
  'Forever & Always',
  'Festival of Lights',
  'Pongalo Pongal',
  'Eid Mubarak',
  'Warm New Home',
  'Little Miracle',
  'Class of Honor',
  'Cheers to 2027',
  'Day One Crew',
  'Grateful Heart',
  'Happy Onam',
  'Happy Holi',
  'Forever Rakhi Bond',
  'Best Parent Ever',
  'Best Mentor Ever',
  'Speedy Recovery',
  'Next Big Adventure',
  'Thinking of You',
];

export const LANGUAGES = ['English', 'Tamil', 'Hindi', 'Malayalam', 'Telugu'];

export const TONES = ['Emotional', 'Warm & Heartfelt', 'Funny & Playful', 'Romantic', 'Poetic', 'Formal & Respectful'];

export function safeParseJsonArray(jsonStr, fallback = []) {
  if (!jsonStr) return fallback;
  if (Array.isArray(jsonStr)) return jsonStr;
  try {
    const parsed = JSON.parse(jsonStr);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function safeParseJsonObject(jsonStr, fallback = {}) {
  if (!jsonStr) return fallback;
  if (typeof jsonStr === 'object' && !Array.isArray(jsonStr)) return jsonStr;
  try {
    const parsed = JSON.parse(jsonStr);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export const MAX_PHOTOS_PER_GREETING = 25;

export function getCollageGridMeta(count) {
  const n = Math.min(10, Math.max(1, Number(count) || 1));
  if (n === 1) return { gridClass: 'grid-cols-1', spanAt: () => '' };
  if (n === 2) return { gridClass: 'grid-cols-2', spanAt: () => '' };
  if (n === 3) return { gridClass: 'grid-cols-2', spanAt: (i) => (i === 0 ? 'row-span-2' : '') };
  if (n === 4) return { gridClass: 'grid-cols-2', spanAt: () => '' };
  if (n === 5) return { gridClass: 'grid-cols-6', spanAt: (i) => (i < 2 ? 'col-span-3' : 'col-span-2') };
  if (n === 6) return { gridClass: 'grid-cols-3', spanAt: () => '' };
  if (n === 7) {
    return {
      gridClass: 'grid-cols-6',
      spanAt: (i) => (i === 0 ? 'col-span-4' : i === 1 ? 'col-span-2' : i < 5 ? 'col-span-2' : 'col-span-3'),
    };
  }
  if (n === 8) return { gridClass: 'grid-cols-4', spanAt: () => '' };
  if (n === 9) return { gridClass: 'grid-cols-3', spanAt: () => '' };
  return {
    gridClass: 'grid-cols-6',
    spanAt: (i) => (i < 2 ? 'col-span-3' : i < 5 ? 'col-span-2' : i < 7 ? 'col-span-3' : 'col-span-2'),
  };
}

export const PHOTO_FILTERS = [
  { id: 'none', label: 'Original', css: 'none' },
  { id: 'golden-hour', label: 'Golden Hour', css: 'sepia(0.28) saturate(1.35) brightness(1.04)' },
  { id: 'vintage-film', label: 'Vintage Film', css: 'sepia(0.45) contrast(1.08) brightness(0.95)' },
  { id: 'bw-noir', label: 'B&W Noir', css: 'grayscale(1) contrast(1.18)' },
  { id: 'dreamy-soft', label: 'Dreamy Glow', css: 'brightness(1.08) saturate(1.15) contrast(0.94)' },
];

export const PHOTO_FIT_OPTIONS = [
  { id: 'contain', label: 'Full Photo (No Cropping)', desc: 'Shows the entire photo with a soft blurred ambient fill behind it' },
  { id: 'cover', label: 'Fill Frame (Crop Edges)', desc: 'Edge-to-edge zoom that fills the frame tightly' },
];

export function resolvePhotoFitMode(cfg, mediaUrl) {
  if (mediaUrl && cfg?.photoFitMap && typeof cfg.photoFitMap === 'object') {
    const specific = cfg.photoFitMap[mediaUrl];
    if (specific === 'cover' || specific === 'contain') return specific;
  }
  return cfg?.photoFit === 'cover' ? 'cover' : 'contain';
}

export const PHOTO_FRAME_STYLES = [
  { id: 'clean', label: 'Modern Rounded' },
  { id: 'polaroid', label: 'Polaroid Print' },
  { id: 'film-strip', label: 'Cinema Film Strip' },
  { id: 'arch', label: 'Royal Palace Arch' },
];

export const PHOTO_LAYOUT_THEMES = [
  { id: 'polaroid-scatter', label: 'Scrapbook Polaroids', desc: 'Alternating tilted Polaroid prints revealed on scroll' },
  { id: 'bento-collage', label: 'Editorial Bento', desc: 'Magazine collage grid balancing 1–10 memories cleanly' },
  { id: 'filmstrip-reel', label: '35mm Filmstrip', desc: 'Swipeable perforated cinema strip for memory reels' },
  { id: 'arch-gallery', label: 'Royal Palace Arches', desc: 'Arched heritage portraits accented with theme glow' },
  { id: 'timeline-zig', label: 'Memory Path Timeline', desc: 'Alternating journey connected by a glowing spine' },
  { id: 'full-page-stage', label: 'Full-Page Showcase', desc: 'Occupy the full screen edge-to-edge with each photo' },
  { id: 'carousel-classic', label: 'Single Focus Deck', desc: 'Classic compact swipe deck inside the main stage' },
];

export const PHOTO_MOTION_OPTIONS = [
  { id: 'fade-rise', label: 'Fade & Rise', desc: 'Staggered smooth glide upward as you scroll' },
  { id: 'float-drift', label: 'Dreamy Float', desc: 'Gentle alternating weightless hover wave' },
  { id: 'tilt-3d', label: '3D Tilt & Zoom', desc: 'Interactive 3D perspective tilt with soft zoom' },
  { id: 'polaroid-drop', label: 'Polaroid Snap Drop', desc: 'Playful spring drop landing with alternating tilt' },
  { id: 'flip-reveal', label: '3D Card Flip', desc: 'Dimensional flip-in reveal on scroll' },
  { id: 'calm-still', label: 'Calm Static', desc: 'Clean instant fade with minimal motion' },
];

export const PHOTO_MOTION_SPEEDS = [
  { id: 'gentle', label: 'Gentle Slow' },
  { id: 'normal', label: 'Studio Normal' },
  { id: 'lively', label: 'Lively Dynamic' },
];

export const GIFT_STYLES = [
  { id: 'gold-envelope', label: 'Royal Gold Envelope' },
  { id: 'red-packet', label: 'Festive Red Packet / Shagun' },
  { id: 'gift-voucher', label: 'Luxury Gift Voucher' },
];

// Curated all-purpose visual themes shown in Mobile General Theme mode
export const GENERAL_THEME_SLUGS = [
  'royal-gold',
  'pink-dream',
  'magical-aurora',
  'golden-hour-crew',
  'botanical-grace',
  'golden-origami',
  'skyline-gratitude',
  'crimson-velvet',
  'starlight-vows',
  'champagne-confetti',
  'midnight-spark',
  'galaxy-cosmos',
  'electric-milestone',
  'modern-loft-glow',
  'sunday-sunbeam',
  'polaroid-roadtrip',
];

export function getGeneralThemes(themes = []) {
  if (!Array.isArray(themes) || themes.length === 0) return [];
  const slugOrder = new Map(GENERAL_THEME_SLUGS.map((slug, idx) => [slug, idx]));
  const curated = themes
    .filter((t) => slugOrder.has(t.slug) || t.occasionSlug === 'general')
    .sort((a, b) => {
      const idxA = slugOrder.has(a.slug) ? slugOrder.get(a.slug) : 999;
      const idxB = slugOrder.has(b.slug) ? slugOrder.get(b.slug) : 999;
      return idxA - idxB;
    });

  if (curated.length >= 6) return curated;

  // Fallback for custom databases: pick up to 12 diverse themes across occasions
  const seenOccasions = new Set();
  const diverse = [];
  for (const t of themes) {
    if (!seenOccasions.has(t.occasionId)) {
      seenOccasions.add(t.occasionId);
      diverse.push(t);
    }
    if (diverse.length >= 12) break;
  }
  return diverse.length > 0 ? diverse : themes.slice(0, 12);
}

export function downloadCalendarIcs({ title, description = '', startIso, location = '', url = '' }) {
  const start = startIso ? new Date(startIso) : new Date();
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const esc = (s) => String(s || '').replace(/\n/g, '\\n').replace(/,/g, '\\,');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WISHORA//Celebration Reminder//EN',
    'BEGIN:VEVENT',
    `UID:wishora-${Date.now()}@wishora`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(description)}${url ? `\\nOpen: ${url}` : ''}`,
    location ? `LOCATION:${esc(location)}` : '',
    url ? `URL:${url}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${(title || 'celebration').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  a.click();
}
