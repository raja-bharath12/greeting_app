import { useId } from 'react';

function PatternBackdrop({ pattern, accent, secondary }) {
  const uid = useId().replace(/:/g, '');
  if (!pattern || pattern === 'none') return null;

  if (pattern === 'bokeh') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-40" aria-hidden="true">
        <div
          className="absolute -left-16 top-10 h-64 w-64 rounded-full blur-3xl"
          style={{ background: `${accent}33` }}
        />
        <div
          className="absolute -right-12 bottom-10 h-72 w-72 rounded-full blur-3xl"
          style={{ background: `${secondary || accent}2e` }}
        />
        <div
          className="absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          style={{ background: `${accent}1e` }}
        />
      </div>
    );
  }

  if (pattern === 'grid') {
    return (
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        aria-hidden="true"
        style={{
          backgroundImage: `linear-gradient(${accent}55 1px, transparent 1px), linear-gradient(90deg, ${accent}55 1px, transparent 1px)`,
          backgroundSize: '36px 36px',
        }}
      />
    );
  }

  if (pattern === 'dots') {
    return (
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.18]"
        aria-hidden="true"
        style={{
          backgroundImage: `radial-gradient(${accent}88 1.4px, transparent 1.4px)`,
          backgroundSize: '24px 24px',
        }}
      />
    );
  }

  if (pattern === 'stripes') {
    return (
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.09]"
        aria-hidden="true"
        style={{
          backgroundImage: `repeating-linear-gradient(125deg, ${accent} 0px, ${accent} 1px, transparent 1px, transparent 28px)`,
        }}
      />
    );
  }

  if (pattern === 'mandala' || pattern === 'kolam') {
    return (
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]"
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id={`pat-${uid}`} width="96" height="96" patternUnits="userSpaceOnUse">
            {pattern === 'kolam' ? (
              <g fill="none" stroke={accent} strokeWidth="1.2">
                <circle cx="48" cy="48" r="32" strokeDasharray="4 4" />
                <path d="M48 8 C64 28, 68 28, 88 48 C68 68, 64 68, 48 88 C32 68, 28 68, 8 48 C28 28, 32 28, 48 8 Z" />
                <circle cx="48" cy="48" r="6" fill={accent} fillOpacity="0.45" />
                <circle cx="16" cy="16" r="2.2" fill={secondary || accent} />
                <circle cx="80" cy="16" r="2.2" fill={secondary || accent} />
                <circle cx="16" cy="80" r="2.2" fill={secondary || accent} />
                <circle cx="80" cy="80" r="2.2" fill={secondary || accent} />
              </g>
            ) : (
              <g fill="none" stroke={accent} strokeWidth="1">
                <circle cx="48" cy="48" r="36" />
                <circle cx="48" cy="48" r="22" strokeDasharray="3 3" />
                <polygon points="48,12 62,34 84,48 62,62 48,84 34,62 12,48 34,34" />
                <polygon points="22,22 48,30 74,22 66,48 74,74 48,66 22,74 30,48" opacity="0.6" />
              </g>
            )}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#pat-${uid})`} />
      </svg>
    );
  }

  if (pattern === 'waves') {
    return (
      <svg
        className="pointer-events-none absolute inset-x-0 bottom-0 h-48 w-full opacity-[0.16]"
        viewBox="0 0 1200 200"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,120 C240,180 420,40 680,110 C920,170 1050,60 1200,100 L1200,200 L0,200 Z"
          fill={accent}
        />
        <path
          d="M0,150 C300,80 540,190 840,120 C1020,80 1120,140 1200,130 L1200,200 L0,200 Z"
          fill={secondary || accent}
          opacity="0.55"
        />
      </svg>
    );
  }

  return null;
}

function MotifArtwork({ motif, accent, secondary, compact = false }) {
  const c2 = secondary || accent;
  const sizeClass = compact ? 'h-14 w-14 opacity-70' : 'h-24 w-24 sm:h-28 sm:w-28 opacity-85';

  switch (motif) {
    case 'diya-lamps':
    case 'rangoli-mandala':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="48" stroke={accent} strokeWidth="1.2" strokeDasharray="4 4" opacity="0.5" />
          <circle cx="60" cy="60" r="36" stroke={c2} strokeWidth="1" opacity="0.45" />
          <path d="M60 22 C67 36, 68 46, 60 54 C52 46, 53 36, 60 22 Z" fill="#fbbf24" />
          <path d="M60 31 C64 40, 64 46, 60 51 C56 46, 56 40, 60 31 Z" fill="#fef08a" />
          <path d="M26 58 Q60 88 94 58 Q84 88 60 90 Q36 88 26 58 Z" fill={accent} opacity="0.9" />
          <ellipse cx="60" cy="58" rx="34" ry="7" fill={c2} opacity="0.55" />
        </svg>
      );

    case 'tamil-kolam':
    case 'sugarcane-sun':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="14" stroke={accent} strokeWidth="2" />
          <path d="M60 12 C76 34, 86 44, 108 60 C86 76, 76 86, 60 108 C44 86, 34 76, 12 60 C34 44, 44 34, 60 12 Z" stroke={accent} strokeWidth="2" />
          <path d="M26 26 C52 38, 68 38, 94 26 C82 52, 82 68, 94 94 C68 82, 52 82, 26 94 C38 68, 38 52, 26 26 Z" stroke={c2} strokeWidth="1.5" />
          <circle cx="60" cy="60" r="5" fill={accent} />
        </svg>
      );

    case 'mandap-arch':
    case 'floral-garland':
    case 'arabesque-arch':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M22 104 L22 54 Q22 22 60 14 Q98 22 98 54 L98 104" stroke={accent} strokeWidth="2.4" />
          <path d="M32 104 L32 58 Q32 32 60 24 Q88 32 88 58 L88 104" stroke={c2} strokeWidth="1.3" strokeDasharray="3 3" />
          <circle cx="60" cy="48" r="10" stroke={accent} strokeWidth="1.8" />
          <circle cx="48" cy="54" r="5" fill={c2} opacity="0.6" />
          <circle cx="72" cy="54" r="5" fill={c2} opacity="0.6" />
          <circle cx="60" cy="14" r="4" fill={accent} />
        </svg>
      );

    case 'moon-crescent':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M76 24 A34 34 0 1 0 96 82 A27 27 0 1 1 76 24 Z" fill={accent} opacity="0.92" />
          <polygon points="82,40 85,48 93,48 87,53 89,61 82,56 75,61 77,53 71,48 79,48" fill={c2} />
          <circle cx="32" cy="36" r="2.5" fill={c2} />
          <circle cx="94" cy="24" r="2" fill={accent} />
        </svg>
      );

    case 'golden-rings':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <circle cx="48" cy="64" r="24" stroke={accent} strokeWidth="3.5" />
          <circle cx="72" cy="64" r="24" stroke={c2} strokeWidth="3.5" />
          <polygon points="60,18 66,28 60,38 54,28" fill={accent} />
          <circle cx="60" cy="28" r="15" stroke={accent} strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
        </svg>
      );

    case 'rose-silhouette':
    case 'eiffel-bokeh':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M60 96 C26 72 18 50 28 34 C38 20 54 26 60 38 C66 26 82 20 92 34 C102 50 94 72 60 96 Z" stroke={accent} strokeWidth="2.2" fill={accent} fillOpacity="0.16" />
          <circle cx="60" cy="54" r="14" stroke={c2} strokeWidth="1.5" />
          <path d="M44 54 C48 42, 72 42, 76 54" stroke={c2} strokeWidth="1.5" />
        </svg>
      );

    case 'laurel-crest':
    case 'grad-cap':
    case 'trophy-burst':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M26 78 C20 50, 32 30, 50 22" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M94 78 C100 50, 88 30, 70 22" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="60,30 88,44 60,58 32,44" stroke={c2} strokeWidth="2" fill={c2} fillOpacity="0.2" />
          <path d="M44 52 L44 68 Q60 76 76 68 L76 52" stroke={accent} strokeWidth="2" />
          <circle cx="60" cy="88" r="4" fill={accent} />
        </svg>
      );

    case 'pine-ornaments':
    case 'holiday-wreath':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <circle cx="60" cy="64" r="32" stroke={c2} strokeWidth="5" strokeDasharray="8 5" />
          <circle cx="60" cy="30" r="6" fill={accent} />
          <circle cx="34" cy="54" r="4.5" fill={accent} />
          <circle cx="86" cy="54" r="4.5" fill={accent} />
          <circle cx="44" cy="88" r="4.5" fill={c2} />
          <circle cx="76" cy="88" r="4.5" fill={c2} />
          <polygon points="60,12 63,20 71,20 65,25 67,33 60,28 53,33 55,25 49,20 57,20" fill={accent} />
        </svg>
      );

    case 'midnight-clock':
    case 'champagne-rays':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="36" stroke={accent} strokeWidth="2.2" />
          <circle cx="60" cy="60" r="28" stroke={c2} strokeWidth="1" strokeDasharray="2 5" />
          <line x1="60" y1="60" x2="60" y2="34" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="60" y1="60" x2="74" y2="44" stroke={c2} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="60" cy="60" r="4" fill={accent} />
        </svg>
      );

    case 'cloud-cradle':
    case 'bunting-flags':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M32 76 H86 A16 16 0 0 0 88 45 A22 22 0 0 0 46 40 A18 18 0 0 0 32 76 Z" fill={accent} fillOpacity="0.24" stroke={accent} strokeWidth="2" />
          <polygon points="84,22 87,29 94,29 88,33 90,40 84,36 78,40 80,33 74,29 81,29" fill={c2} />
          <circle cx="34" cy="28" r="3" fill={c2} />
        </svg>
      );

    case 'key-hearth':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M22 60 L60 28 L98 60" stroke={accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M34 54 V92 H86 V54" stroke={c2} strokeWidth="2" />
          <circle cx="60" cy="68" r="8" stroke={accent} strokeWidth="2.2" />
          <path d="M60 76 V88 H66" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'botanical-leaves':
    case 'origami-crane':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M60 98 C60 64 60 36 60 20" stroke={accent} strokeWidth="2" />
          <path d="M60 72 C36 68 28 46 42 36 C56 42 60 58 60 72 Z" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.8" />
          <path d="M60 58 C84 54 92 32 78 24 C64 30 60 44 60 58 Z" fill={c2} fillOpacity="0.22" stroke={c2} strokeWidth="1.8" />
        </svg>
      );

    case 'polaroid-collage':
    case 'cassette-retro':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <rect x="24" y="28" width="52" height="62" rx="4" transform="rotate(-7 24 28)" stroke={accent} strokeWidth="2" fill={accent} fillOpacity="0.1" />
          <rect x="46" y="24" width="52" height="62" rx="4" transform="rotate(6 46 24)" stroke={c2} strokeWidth="2" fill={c2} fillOpacity="0.14" />
          <circle cx="72" cy="52" r="8" fill={accent} opacity="0.65" />
        </svg>
      );

    case 'pookalam-kasavu':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="42" stroke={c2} strokeWidth="2" strokeDasharray="6 4" fill={c2} fillOpacity="0.08" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <ellipse
              key={deg}
              cx="60"
              cy="30"
              rx="6.5"
              ry="14"
              transform={`rotate(${deg} 60 60)`}
              fill={deg % 60 === 0 ? accent : c2}
              fillOpacity="0.32"
              stroke={deg % 60 === 0 ? accent : c2}
              strokeWidth="1.2"
            />
          ))}
          <circle cx="60" cy="60" r="14" fill={c2} fillOpacity="0.35" stroke={accent} strokeWidth="1.8" />
          <circle cx="60" cy="60" r="6" fill={accent} />
        </svg>
      );

    case 'rakhi-thread':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M12 96 Q44 68 60 60 Q76 52 108 24" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M12 96 Q44 68 60 60 Q76 52 108 24" stroke={c2} strokeWidth="1.5" strokeDasharray="4 4" strokeLinecap="round" />
          <circle cx="34" cy="77" r="4.5" fill={c2} />
          <circle cx="86" cy="43" r="4.5" fill={c2} />
          <circle cx="60" cy="60" r="18" fill={accent} fillOpacity="0.22" stroke={c2} strokeWidth="2.2" />
          <polygon points="60,44 65,55 76,60 65,65 60,76 55,65 44,60 55,55" fill={c2} fillOpacity="0.7" />
          <circle cx="60" cy="60" r="5" fill={accent} />
        </svg>
      );

    case 'holi-splash':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <circle cx="48" cy="54" r="24" fill="#ec4899" fillOpacity="0.28" />
          <circle cx="72" cy="48" r="20" fill="#facc15" fillOpacity="0.28" />
          <circle cx="64" cy="74" r="21" fill="#22d3ee" fillOpacity="0.26" />
          <circle cx="58" cy="58" r="14" fill={accent} fillOpacity="0.38" stroke={c2} strokeWidth="1.5" />
          <circle cx="24" cy="34" r="5" fill="#ec4899" opacity="0.65" />
          <circle cx="94" cy="30" r="4.5" fill="#22d3ee" opacity="0.7" />
          <circle cx="92" cy="86" r="5.5" fill="#facc15" opacity="0.7" />
          <circle cx="28" cy="84" r="4" fill={c2} opacity="0.65" />
        </svg>
      );

    case 'monsoon-rain':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path
            d="M32 62 H88 A14 14 0 0 0 90 35 A18 18 0 0 0 56 26 A16 16 0 0 0 30 38 A12 12 0 0 0 32 62 Z"
            fill={accent}
            fillOpacity="0.2"
            stroke={accent}
            strokeWidth="2"
          />
          {[36, 52, 68, 82].map((x, idx) => (
            <line
              key={x}
              x1={x}
              y1="72"
              x2={x - 7}
              y2="94"
              stroke={idx % 2 === 0 ? c2 : accent}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          ))}
        </svg>
      );

    case 'vinyl-record':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <circle cx="56" cy="64" r="36" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="2.2" />
          <circle cx="56" cy="64" r="27" stroke={accent} strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="10 6" />
          <circle cx="56" cy="64" r="18" stroke={c2} strokeOpacity="0.6" strokeWidth="1.2" />
          <circle cx="56" cy="64" r="11" fill={c2} fillOpacity="0.5" stroke={accent} strokeWidth="1.5" />
          <circle cx="56" cy="64" r="3" fill="#ffffff" />
          <path d="M88 46 V24 L104 20 V38" stroke={c2} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="84" cy="46" r="4" fill={c2} />
          <circle cx="100" cy="39" r="4" fill={accent} />
        </svg>
      );

    case 'twin-stars':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M36 74 Q60 40 86 44" stroke={c2} strokeWidth="1.6" strokeDasharray="4 4" />
          <polygon points="40,50 45,62 58,64 47,72 50,84 40,77 30,84 33,72 22,64 35,62" fill={accent} fillOpacity="0.3" stroke={accent} strokeWidth="1.8" />
          <polygon points="84,26 88,36 99,38 90,44 92,54 84,48 76,54 78,44 69,38 80,36" fill={c2} fillOpacity="0.35" stroke={c2} strokeWidth="1.8" />
        </svg>
      );

    case 'golden-quill':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M26 94 C36 68 58 40 94 24 C84 56 64 78 36 88 Z" fill={c2} fillOpacity="0.22" stroke={c2} strokeWidth="2" />
          <path d="M22 98 L84 32" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M54 96 H94" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeDasharray="5 3" />
          <circle cx="94" cy="24" r="3.5" fill={accent} />
        </svg>
      );

    case 'sunlit-tea':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M46 42 Q42 32 48 24" stroke={c2} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M62 40 Q58 30 64 22" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M34 52 H82 V68 A22 22 0 0 1 34 68 Z" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="2" />
          <path d="M82 56 A8 8 0 0 1 82 70" stroke={accent} strokeWidth="2" />
          <ellipse cx="58" cy="90" rx="30" ry="5" fill={c2} fillOpacity="0.25" stroke={c2} strokeWidth="1.8" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="36" stroke={accent} strokeWidth="1.5" strokeDasharray="5 4" />
          <polygon points="60,18 68,46 96,54 68,62 60,90 52,62 24,54 52,46" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.8" />
          <circle cx="60" cy="54" r="7" fill={c2} />
        </svg>
      );
  }
}

export default function OccasionMotifOverlay({ cfg, compact = false }) {
  return (
    <>
      <PatternBackdrop pattern={cfg.pattern} accent={cfg.accent} secondary={cfg.secondary} />

      {/* Decorative Corner Filigree for royal-frame & parchment */}
      {!compact && (cfg.cardStyle === 'royal-frame' || cfg.cardStyle === 'parchment') && (
        <div className="pointer-events-none absolute inset-4 rounded-2xl border opacity-45" style={{ borderColor: cfg.accent }}>
          <div className="absolute -left-1 -top-1 h-4 w-4 border-l-2 border-t-2" style={{ borderColor: cfg.accent }} />
          <div className="absolute -right-1 -top-1 h-4 w-4 border-r-2 border-t-2" style={{ borderColor: cfg.accent }} />
          <div className="absolute -bottom-1 -left-1 h-4 w-4 border-b-2 border-l-2" style={{ borderColor: cfg.accent }} />
          <div className="absolute -bottom-1 -right-1 h-4 w-4 border-b-2 border-r-2" style={{ borderColor: cfg.accent }} />
        </div>
      )}

      {/* Cinema letterbox bars */}
      {!compact && cfg.cardStyle === 'cinema-letterbox' && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-black/75 border-b border-white/10" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-black/75 border-t border-white/10" />
        </>
      )}

      {/* Signature Motif Emblem */}
      <div
        className={`pointer-events-none absolute ${
          compact ? 'right-3 top-1/2 -translate-y-1/2' : 'right-6 top-14 sm:right-10 sm:top-16'
        }`}
      >
        <MotifArtwork motif={cfg.motif} accent={cfg.accent} secondary={cfg.secondary} compact={compact} />
      </div>
    </>
  );
}
