import { useId } from 'react';

function PatternBackdrop({ pattern, accent, secondary }) {
  const uid = useId().replace(/:/g, '');
  if (!pattern || pattern === 'none') return null;

  if (pattern === 'bokeh') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-45" aria-hidden="true">
        <div
          className="absolute -left-20 top-6 h-72 w-72 rounded-full blur-3xl"
          style={{ background: `${accent}36` }}
        />
        <div
          className="absolute -right-16 bottom-6 h-80 w-80 rounded-full blur-3xl"
          style={{ background: `${secondary || accent}30` }}
        />
        <div
          className="absolute left-1/2 top-1/2 h-60 w-60 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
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
        className="pointer-events-none absolute inset-0 opacity-[0.2]"
        aria-hidden="true"
        style={{
          backgroundImage: `radial-gradient(${accent}88 1.4px, transparent 1.4px)`,
          backgroundSize: '22px 22px',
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
        className="pointer-events-none absolute inset-x-0 bottom-0 h-48 w-full opacity-[0.18]"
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

/* --------------------------------------------------------------------------
 * FULL-BLEED BESPOKE ARTWORK COMPOSITIONS (inspired by classic fine-art cards)
 * -------------------------------------------------------------------------- */

function HollyCornerSprig({ color = '#2b4c7e', berry = '#3b649c', flip = '' }) {
  return (
    <svg
      viewBox="0 0 220 220"
      className={`h-full w-full ${flip}`}
      fill="none"
      aria-hidden="true"
    >
      {/* Pine needles radiating from corner */}
      <g stroke={color} strokeWidth="1.25" strokeLinecap="round" opacity="0.82">
        <path d="M8,8 Q60,26 112,24" />
        {[24, 38, 52, 66, 80, 94].map((x, i) => (
          <g key={x}>
            <line x1={x} y1={14 + i * 1.4} x2={x - 10} y2={2 + i * 1.5} />
            <line x1={x} y1={16 + i * 1.4} x2={x + 8} y2={38 + i * 2} />
          </g>
        ))}
        <path d="M8,8 Q24,62 22,126" />
        {[24, 42, 60, 78, 96, 112].map((y, i) => (
          <g key={y}>
            <line x1={14 + i} y1={y} x2={34 + i * 2} y2={y + 8} />
            <line x1={12 + i} y1={y} x2={2} y2={y + 12} />
          </g>
        ))}
      </g>

      {/* Engraved Holly Leaf 1 */}
      <path
        d="M16,66 C36,56 50,42 66,52 C68,68 80,72 86,86 C68,94 60,104 46,112 C34,98 20,90 16,66 Z"
        fill={color}
        fillOpacity="0.16"
        stroke={color}
        strokeWidth="1.6"
      />
      <path d="M18,68 L84,84" stroke={color} strokeWidth="1.2" opacity="0.8" />
      <path d="M36,72 L46,56 M50,76 L62,60 M40,74 L48,96 M58,79 L68,92" stroke={color} strokeWidth="0.9" opacity="0.65" />

      {/* Engraved Holly Leaf 2 */}
      <path
        d="M66,18 C82,34 102,38 118,48 C108,64 114,76 106,90 C90,82 76,82 64,68 C62,52 54,36 66,18 Z"
        fill={color}
        fillOpacity="0.12"
        stroke={color}
        strokeWidth="1.4"
      />
      <path d="M68,22 L106,88" stroke={color} strokeWidth="1.1" opacity="0.72" />

      {/* Delicate mistletoe branch */}
      <path d="M12,118 Q58,108 104,132" stroke={color} strokeWidth="1.2" opacity="0.7" />
      <ellipse cx="78" cy="118" rx="14" ry="5" transform="rotate(-18 78 118)" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="1.1" />
      <ellipse cx="52" cy="112" rx="13" ry="4.8" transform="rotate(24 52 112)" fill={color} fillOpacity="0.16" stroke={color} strokeWidth="1.1" />

      {/* Clustered Berries */}
      {[
        [44, 52, 6.2],
        [54, 44, 5.4],
        [58, 56, 5.8],
        [28, 108, 4.6],
        [36, 114, 4.2],
        [98, 128, 4.4],
        [106, 134, 3.8],
      ].map(([cx, cy, r], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r={r} fill={berry} fillOpacity="0.28" stroke={color} strokeWidth="1.2" />
          <circle cx={cx - r * 0.3} cy={cy - r * 0.3} r={r * 0.28} fill="#ffffff" fillOpacity="0.75" />
        </g>
      ))}
    </svg>
  );
}

function WinterBotanicalArt({ accent = '#b08a4a', secondary = '#2b4c7e', compact = false }) {
  const ink = secondary || '#2b4c7e';
  const cornerCls = compact ? 'h-24 w-24' : 'h-48 w-48 sm:h-64 sm:w-64 lg:h-72 lg:w-72';
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className={`absolute -left-2 -top-2 ${cornerCls}`}>
        <HollyCornerSprig color={ink} berry={ink} />
      </div>
      <div className={`absolute -right-2 -top-2 ${cornerCls}`}>
        <HollyCornerSprig color={ink} berry={ink} flip="-scale-x-100" />
      </div>
      <div className={`absolute -bottom-2 -left-2 ${cornerCls}`}>
        <HollyCornerSprig color={ink} berry={ink} flip="-scale-y-100" />
      </div>
      <div className={`absolute -bottom-2 -right-2 ${cornerCls}`}>
        <HollyCornerSprig color={ink} berry={ink} flip="-scale-x-100 -scale-y-100" />
      </div>
      {!compact && (
        <div
          className="absolute inset-4 sm:inset-6 rounded-2xl border opacity-45"
          style={{ borderColor: accent }}
        />
      )}
      <svg
        viewBox="0 0 64 64"
        className={`absolute left-1/2 -translate-x-1/2 ${compact ? 'top-3 h-7 w-7' : 'top-8 sm:top-10 h-11 w-11'}`}
        fill="none"
      >
        {[0, 60, 120].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 32 32)`} stroke={accent} strokeWidth="2.4" strokeLinecap="round">
            <line x1="32" y1="8" x2="32" y2="56" />
            <path d="M25,15 L32,22 L39,15 M25,49 L32,42 L39,49" strokeWidth="1.8" />
          </g>
        ))}
        <circle cx="32" cy="32" r="4" fill={accent} />
      </svg>
    </div>
  );
}

function SapphireBaublesArt({ compact = false }) {
  const uid = useId().replace(/:/g, '');
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Sparkling star snow field */}
      {[
        [10, 14, 10], [24, 30, 7], [78, 12, 11], [90, 34, 8], [14, 72, 9],
        [86, 76, 10], [32, 86, 6], [68, 82, 7], [52, 18, 6], [6, 46, 7],
      ].map(([x, y, s], i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          className="absolute opacity-80"
          style={{ left: `${x}%`, top: `${y}%`, width: compact ? s * 1.1 : s * 1.8, height: compact ? s * 1.1 : s * 1.8 }}
        >
          <path d="M12 0 Q12 12 24 12 Q12 12 12 24 Q12 12 0 12 Q12 12 12 0 Z" fill="#ffffff" />
        </svg>
      ))}

      {/* Three glossy suspended sapphire glass baubles with bows */}
      <svg
        viewBox="0 0 600 420"
        preserveAspectRatio="xMidYMin slice"
        className={`absolute inset-x-0 top-0 w-full ${compact ? 'h-[65%] opacity-90' : 'h-[78%] opacity-90'}`}
      >
        <defs>
          <radialGradient id={`bauble-${uid}`} cx="34%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="28%" stopColor="#38bdf8" />
            <stop offset="68%" stopColor="#1d4ed8" />
            <stop offset="100%" stopColor="#0a1f63" />
          </radialGradient>
        </defs>

        {/* Left ornament */}
        <g>
          <line x1="155" y1="0" x2="155" y2="108" stroke="#60a5fa" strokeWidth="3" />
          <path d="M155,108 Q128,88 122,108 Q138,118 155,112 Q172,118 188,108 Q182,88 155,108 Z" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="1.5" />
          <rect x="142" y="106" width="26" height="16" rx="4" fill="#cbd5e1" />
          <circle cx="155" cy="186" r="66" fill={`url(#bauble-${uid})`} stroke="rgba(224,242,254,0.45)" strokeWidth="1.5" />
          <g fill="#e0f2fe" opacity="0.65">
            <circle cx="132" cy="166" r="4" /><circle cx="176" cy="182" r="3" />
            <circle cx="150" cy="212" r="3.5" /><circle cx="182" cy="212" r="2.5" />
            <path d="M168,154 L170,160 L176,162 L170,164 L168,170 L166,164 L160,162 L166,160 Z" />
          </g>
        </g>

        {/* Right ornament */}
        <g opacity="0.92">
          <line x1="445" y1="0" x2="445" y2="128" stroke="#60a5fa" strokeWidth="3" />
          <path d="M445,128 Q418,110 412,128 Q428,138 445,132 Q462,138 478,128 Q472,110 445,128 Z" fill="#1e40af" stroke="#93c5fd" strokeWidth="1.5" />
          <rect x="433" y="126" width="24" height="14" rx="4" fill="#cbd5e1" />
          <circle cx="445" cy="196" r="58" fill={`url(#bauble-${uid})`} stroke="rgba(224,242,254,0.45)" strokeWidth="1.5" />
          <g stroke="#e0f2fe" strokeWidth="2" strokeLinecap="round" opacity="0.65">
            <line x1="445" y1="168" x2="445" y2="224" />
            <line x1="418" y1="196" x2="472" y2="196" />
            <line x1="426" y1="177" x2="464" y2="215" />
            <line x1="464" y1="177" x2="426" y2="215" />
          </g>
        </g>

        {/* Center hero ornament (only peeks cleanly above/around text) */}
        {compact && (
          <g>
            <line x1="300" y1="0" x2="300" y2="152" stroke="#93c5fd" strokeWidth="3.5" />
            <path d="M300,152 Q268,130 262,154 Q282,166 300,158 Q318,166 338,154 Q332,130 300,152 Z" fill="#2563eb" stroke="#bfdbfe" strokeWidth="1.6" />
            <rect x="286" y="150" width="28" height="18" rx="4" fill="#e2e8f0" />
            <circle cx="300" cy="238" r="72" fill={`url(#bauble-${uid})`} stroke="rgba(255,255,255,0.55)" strokeWidth="1.8" />
            <g stroke="#f0f9ff" strokeWidth="2.4" strokeLinecap="round" opacity="0.78">
              <line x1="300" y1="198" x2="300" y2="278" />
              <line x1="260" y1="238" x2="340" y2="238" />
              <line x1="272" y1="210" x2="328" y2="266" />
              <line x1="328" y1="210" x2="272" y2="266" />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}

function GlitterSnowflakeArt({ accent = '#eab308', compact = false }) {
  const uid = useId().replace(/:/g, '');
  const armAngles = [0, 60, 120, 180, 240, 300];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Scattered shimmering gold glitter trail drifting left to right */}
      {Array.from({ length: compact ? 28 : 54 }, (_, i) => {
        const x = ((i * 23) % 72) + (i % 3) * 4;
        const y = ((i * 41) % 92) + 4;
        const size = (i % 4 === 0 ? 5 : 2.5);
        return (
          <span
            key={i}
            className="absolute rounded-full"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: size,
              height: size,
              background: i % 3 === 0 ? '#fef08a' : accent,
              opacity: Math.max(0.18, 0.9 - x / 95),
              boxShadow: `0 0 ${size * 2}px ${accent}`,
            }}
          />
        );
      })}

      {/* Massive gleaming golden snowflake anchored off the left edge */}
      <svg
        viewBox="0 0 360 360"
        className={`absolute top-1/2 -translate-y-1/2 ${
          compact ? '-left-24 h-72 w-72 opacity-90' : '-left-32 sm:-left-28 h-[420px] w-[420px] sm:h-[580px] sm:w-[580px] opacity-90'
        }`}
        style={{ filter: `drop-shadow(0 14px 28px rgba(0,0,0,0.55))` }}
      >
        <defs>
          <linearGradient id={`goldfoil-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="35%" stopColor="#f59e0b" />
            <stop offset="68%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        <g transform="translate(180,180)">
          {armAngles.map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <line x1="0" y1="0" x2="0" y2="-155" stroke={`url(#goldfoil-${uid})`} strokeWidth="11" strokeLinecap="round" />
              <line x1="0" y1="-62" x2="-34" y2="-92" stroke={`url(#goldfoil-${uid})`} strokeWidth="8" strokeLinecap="round" />
              <line x1="0" y1="-62" x2="34" y2="-92" stroke={`url(#goldfoil-${uid})`} strokeWidth="8" strokeLinecap="round" />
              <line x1="0" y1="-108" x2="-42" y2="-142" stroke={`url(#goldfoil-${uid})`} strokeWidth="7" strokeLinecap="round" />
              <line x1="0" y1="-108" x2="42" y2="-142" stroke={`url(#goldfoil-${uid})`} strokeWidth="7" strokeLinecap="round" />
              <circle cx="0" cy="-156" r="10" fill={`url(#goldfoil-${uid})`} />
              <circle cx="-42" cy="-142" r="6" fill="#fef08a" />
              <circle cx="42" cy="-142" r="6" fill="#fef08a" />
            </g>
          ))}
          <circle cx="0" cy="0" r="24" fill={`url(#goldfoil-${uid})`} />
          <circle cx="0" cy="0" r="11" fill="#1e293b" fillOpacity="0.35" />
        </g>
      </svg>
    </div>
  );
}

function WatercolorPineArt({ accent = '#be123c', secondary = '#0f766e', compact = false }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Soft frosty watercolor snowbank at bottom */}
      <div
        className="absolute inset-x-0 bottom-0 h-[28%]"
        style={{
          background: 'linear-gradient(to top, rgba(255,255,255,0.92), rgba(255,255,255,0.45), transparent)',
        }}
      />
      {/* Painterly snowflake washes */}
      {[
        [12, 18, 28], [86, 14, 34], [18, 52, 22], [84, 58, 26], [30, 26, 18], [72, 28, 20],
      ].map(([x, y, s], i) => (
        <svg
          key={i}
          viewBox="0 0 40 40"
          className="absolute opacity-75"
          style={{ left: `${x}%`, top: `${y}%`, width: compact ? s * 0.7 : s * 1.4, height: compact ? s * 0.7 : s * 1.4 }}
        >
          {[0, 60, 120].map((d) => (
            <line key={d} x1="20" y1="4" x2="20" y2="36" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${d} 20 20)`} />
          ))}
        </svg>
      ))}
      {/* Watercolor Christmas Tree */}
      <svg
        viewBox="0 0 260 320"
        className={`absolute bottom-0 left-1/2 -translate-x-1/2 ${
          compact ? 'h-[78%] w-auto opacity-85' : 'h-[86%] sm:h-[94%] w-auto opacity-30 sm:opacity-38'
        }`}
      >
        {/* Star topper halo */}
        <circle cx="130" cy="46" r="28" fill="#fef2f2" opacity="0.7" />
        <polygon points="130,12 138,34 162,36 143,50 150,74 130,58 110,74 117,50 98,36 122,34" fill="#e11d48" />
        <polygon points="130,24 134,38 148,40 136,48 140,62 130,53 120,62 124,48 112,40 126,38" fill="#fef08a" />
        {/* Trunk */}
        <rect x="116" y="264" width="28" height="44" rx="4" fill="#92400e" opacity="0.78" />
        {/* Painterly crimson-berry pine tiers */}
        <path d="M130,64 L54,264 Q130,282 206,264 Z" fill={accent} fillOpacity="0.4" />
        <path d="M130,72 L72,226 Q130,244 188,226 Z" fill="#9f1239" fillOpacity="0.45" />
        <path d="M130,74 L92,162 Q130,178 168,162 Z" fill={secondary} fillOpacity="0.35" />
        {/* Painted white ribbon swirls */}
        <path d="M98,136 Q136,158 166,142" stroke="#ffffff" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.82" />
        <path d="M78,192 Q132,222 186,198" stroke="#ffffff" strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.82" />
        <path d="M58,248 Q130,276 202,250" stroke="#ffffff" strokeWidth="7.5" fill="none" strokeLinecap="round" opacity="0.82" />
        {/* Pastel painted baubles */}
        {[
          [116, 134, 8, '#0d9488'], [148, 166, 9, '#e11d48'], [96, 188, 9, '#e11d48'],
          [166, 212, 10, '#0d9488'], [122, 232, 10, '#f43f5e'], [84, 240, 8, '#0891b2'],
          [184, 244, 8, '#e11d48'], [142, 118, 7, '#0d9488'],
        ].map(([cx, cy, r, c], idx) => (
          <circle key={idx} cx={cx} cy={cy} r={r} fill={c} fillOpacity="0.82" stroke="#ffffff" strokeWidth="1.5" />
        ))}
      </svg>
    </div>
  );
}

function FestiveArchArt({ accent, secondary, compact = false }) {
  const c2 = secondary || accent;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Ornate Grand Palace Arch framing edges */}
      <svg
        viewBox="0 0 800 560"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full opacity-45"
        fill="none"
      >
        <path
          d="M28,560 L28,180 Q28,36 400,20 Q772,36 772,180 L772,560"
          stroke={accent}
          strokeWidth={compact ? '6' : '3'}
        />
        <path
          d="M52,560 L52,196 Q52,66 400,48 Q748,66 748,196 L748,560"
          stroke={c2}
          strokeWidth={compact ? '3' : '1.5'}
          strokeDasharray="10 8"
        />
      </svg>
      {/* Top scalloped marigold/garland festoon */}
      <div className="absolute inset-x-0 top-0 flex justify-around opacity-65">
        {Array.from({ length: compact ? 5 : 9 }, (_, i) => (
          <div key={i} className="flex flex-col items-center">
            <div className="h-4 sm:h-7 w-0.5" style={{ background: accent }} />
            <div
              className="h-3 w-3 sm:h-4 sm:w-4 rounded-full shadow-lg"
              style={{ background: i % 2 === 0 ? accent : c2, boxShadow: `0 0 14px ${accent}` }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function HoliPowderFrameArt({ compact = false }) {
  const blobs = [
    ['-12%', '-10%', '46%', '#ec4899'],
    ['72%', '-12%', '44%', '#facc15'],
    ['-14%', '66%', '46%', '#06b6d4'],
    ['70%', '64%', '46%', '#a855f7'],
    ['32%', '-18%', '36%', '#22c55e'],
  ];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {blobs.map(([left, top, size, color], i) => (
        <div
          key={i}
          className="absolute rounded-full blur-3xl"
          style={{
            left,
            top,
            width: size,
            height: size,
            background: color,
            opacity: compact ? 0.36 : 0.28,
          }}
        />
      ))}
    </div>
  );
}

function SunburstRaysArt({ accent, secondary, compact = false }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className={`absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full ${
          compact ? 'h-80 w-80 opacity-28' : 'h-[760px] w-[760px] opacity-20'
        }`}
        style={{
          background: `repeating-conic-gradient(from 0deg, ${accent} 0deg 6deg, transparent 6deg 20deg)`,
        }}
      />
      <div
        className="absolute inset-x-0 top-0 h-2"
        style={{ background: `linear-gradient(90deg, transparent, ${accent}, ${secondary || accent}, transparent)` }}
      />
    </div>
  );
}

function FloralCornersArt({ accent, secondary, compact = false }) {
  const c2 = secondary || accent;
  const sz = compact ? 'h-24 w-24' : 'h-44 w-44 sm:h-56 sm:w-56';
  const FloralCorner = ({ flip = '' }) => (
    <svg viewBox="0 0 180 180" className={`h-full w-full ${flip}`} fill="none">
      <path d="M0,12 Q60,40 120,16" stroke={c2} strokeWidth="2" opacity="0.65" />
      <path d="M12,0 Q42,68 18,136" stroke={c2} strokeWidth="2" opacity="0.65" />
      {[
        [34, 34, 22, accent],
        [72, 24, 14, c2],
        [24, 78, 16, c2],
        [58, 62, 11, accent],
      ].map(([cx, cy, r, col], idx) => (
        <g key={idx} opacity="0.68">
          <circle cx={cx} cy={cy - r * 0.4} r={r * 0.48} fill={col} fillOpacity="0.45" />
          <circle cx={cx + r * 0.4} cy={cy} r={r * 0.48} fill={col} fillOpacity="0.4" />
          <circle cx={cx} cy={cy + r * 0.4} r={r * 0.48} fill={col} fillOpacity="0.45" />
          <circle cx={cx - r * 0.4} cy={cy} r={r * 0.48} fill={col} fillOpacity="0.4" />
          <circle cx={cx} cy={cy} r={r * 0.25} fill="#fef08a" fillOpacity="0.85" />
        </g>
      ))}
    </svg>
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className={`absolute left-0 top-0 ${sz}`}><FloralCorner /></div>
      <div className={`absolute right-0 bottom-0 ${sz}`}><FloralCorner flip="rotate-180" /></div>
    </div>
  );
}

function CrescentLanternsArt({ accent, secondary, compact = false }) {
  const c2 = secondary || accent;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Upper-left glowing crescent moon */}
      <svg
        viewBox="0 0 120 120"
        className={`absolute ${compact ? 'left-3 top-10 h-16 w-16 opacity-80' : 'left-6 top-16 sm:left-12 sm:top-20 h-28 w-28 sm:h-36 sm:w-36 opacity-70'}`}
      >
        <path d="M76 20 A36 36 0 1 0 98 84 A28 28 0 1 1 76 20 Z" fill={accent} />
        <polygon points="86,38 89,47 98,47 91,53 94,62 86,56 78,62 81,53 74,47 83,47" fill={c2} />
      </svg>
      {/* Hanging Brass Lanterns on right */}
      <div className={`absolute right-6 top-0 flex items-start gap-4 sm:gap-7 ${compact ? 'opacity-70' : 'opacity-60'}`}>
        {[compact ? 26 : 52, compact ? 42 : 90].map((len, i) => (
          <div key={i} className="flex flex-col items-center">
            <div className="w-px" style={{ height: len, background: accent }} />
            <div
              className="h-7 w-5 sm:h-10 sm:w-7 rounded-t-full rounded-b-lg border-2 flex items-center justify-center"
              style={{ borderColor: accent, background: `${accent}26`, boxShadow: `0 0 22px ${accent}77` }}
            >
              <div className="h-2.5 w-1.5 rounded-full bg-amber-200 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PastelCloudsArt({ accent, secondary, compact = false }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg viewBox="0 0 800 200" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-28 sm:h-40 w-full opacity-55">
        <path
          d="M0,130 Q90,70 180,120 Q260,55 370,115 Q490,45 610,110 Q710,60 800,120 L800,200 L0,200 Z"
          fill="#ffffff"
        />
        <path
          d="M0,155 Q120,105 240,150 Q380,95 520,148 Q670,100 800,152 L800,200 L0,200 Z"
          fill={secondary || accent}
          fillOpacity="0.2"
        />
      </svg>
      {!compact && (
        <div className="absolute inset-x-0 top-14 flex justify-between px-10 opacity-60">
          {['✦', '★', '✦', '★'].map((ch, i) => (
            <span key={i} className="text-xl sm:text-2xl" style={{ color: i % 2 === 0 ? accent : secondary }}>
              {ch}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function LaurelCrestArt({ accent, secondary, compact = false }) {
  const c2 = secondary || accent;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg
        viewBox="0 0 400 400"
        className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 ${
          compact ? 'h-56 w-56 opacity-25' : 'h-[480px] w-[480px] sm:h-[620px] sm:w-[620px] opacity-[0.16]'
        }`}
        fill="none"
      >
        <circle cx="200" cy="200" r="168" stroke={accent} strokeWidth="2.5" strokeDasharray="8 6" />
        <circle cx="200" cy="200" r="150" stroke={c2} strokeWidth="1.5" />
        {Array.from({ length: 16 }, (_, i) => {
          const deg = i * 22.5;
          return (
            <ellipse
              key={deg}
              cx="200"
              cy="38"
              rx="6"
              ry="14"
              fill={accent}
              fillOpacity="0.45"
              transform={`rotate(${deg} 200 200)`}
            />
          );
        })}
      </svg>
    </div>
  );
}

function MotifArtwork({ motif, accent, secondary, compact = false }) {
  const c2 = secondary || accent;
  const sizeClass = compact ? 'h-16 w-16 opacity-80' : 'h-28 w-28 sm:h-32 sm:w-32 opacity-85';

  switch (motif) {
    case 'diya-lamps':
    case 'rangoli-mandala':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="48" stroke={accent} strokeWidth="1.2" strokeDasharray="4 4" opacity="0.55" />
          <path d="M60 22 C67 36, 68 46, 60 54 C52 46, 53 36, 60 22 Z" fill="#fbbf24" />
          <path d="M60 31 C64 40, 64 46, 60 51 C56 46, 56 40, 60 31 Z" fill="#fef08a" />
          <path d="M26 58 Q60 88 94 58 Q84 88 60 90 Q36 88 26 58 Z" fill={accent} opacity="0.9" />
          <ellipse cx="60" cy="58" rx="34" ry="7" fill={c2} opacity="0.55" />
        </svg>
      );

    case 'tamil-kolam':
    case 'sugarcane-sun':
    case 'pookalam-kasavu':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <circle cx="60" cy="60" r="42" stroke={c2} strokeWidth="2" strokeDasharray="6 4" fill={c2} fillOpacity="0.1" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <ellipse
              key={deg}
              cx="60"
              cy="30"
              rx="6.5"
              ry="14"
              transform={`rotate(${deg} 60 60)`}
              fill={deg % 60 === 0 ? accent : c2}
              fillOpacity="0.34"
              stroke={deg % 60 === 0 ? accent : c2}
              strokeWidth="1.2"
            />
          ))}
          <circle cx="60" cy="60" r="12" fill={c2} fillOpacity="0.4" stroke={accent} strokeWidth="1.8" />
        </svg>
      );

    case 'golden-rings':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <circle cx="48" cy="64" r="24" stroke={accent} strokeWidth="3.5" />
          <circle cx="72" cy="64" r="24" stroke={c2} strokeWidth="3.5" />
          <polygon points="60,18 66,28 60,38 54,28" fill={accent} />
        </svg>
      );

    case 'pine-ornaments':
    case 'holiday-wreath':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <circle cx="60" cy="64" r="32" stroke={c2} strokeWidth="6" strokeDasharray="8 5" />
          <circle cx="60" cy="30" r="6" fill={accent} />
          <circle cx="34" cy="54" r="5" fill={accent} />
          <circle cx="86" cy="54" r="5" fill={accent} />
          <circle cx="44" cy="88" r="5" fill={c2} />
          <circle cx="76" cy="88" r="5" fill={c2} />
          <polygon points="60,12 63,20 71,20 65,25 67,33 60,28 53,33 55,25 49,20 57,20" fill={accent} />
        </svg>
      );

    case 'polaroid-collage':
    case 'cassette-retro':
    case 'vinyl-record':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <circle cx="56" cy="64" r="36" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2.2" />
          <circle cx="56" cy="64" r="22" stroke={c2} strokeWidth="1.4" strokeDasharray="8 5" />
          <circle cx="56" cy="64" r="10" fill={c2} fillOpacity="0.55" />
          <circle cx="56" cy="64" r="3" fill="#fff" />
        </svg>
      );

    case 'rakhi-thread':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M12 96 Q44 68 60 60 Q76 52 108 24" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="60" cy="60" r="18" fill={accent} fillOpacity="0.24" stroke={c2} strokeWidth="2.2" />
          <polygon points="60,44 65,55 76,60 65,65 60,76 55,65 44,60 55,55" fill={c2} fillOpacity="0.72" />
        </svg>
      );

    case 'twin-stars':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M36 74 Q60 40 86 44" stroke={c2} strokeWidth="1.6" strokeDasharray="4 4" />
          <polygon points="40,50 45,62 58,64 47,72 50,84 40,77 30,84 33,72 22,64 35,62" fill={accent} fillOpacity="0.32" stroke={accent} strokeWidth="1.8" />
          <polygon points="84,26 88,36 99,38 90,44 92,54 84,48 76,54 78,44 69,38 80,36" fill={c2} fillOpacity="0.36" stroke={c2} strokeWidth="1.8" />
        </svg>
      );

    case 'golden-quill':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M26 94 C36 68 58 40 94 24 C84 56 64 78 36 88 Z" fill={c2} fillOpacity="0.24" stroke={c2} strokeWidth="2" />
          <path d="M22 98 L84 32" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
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

    case 'sunlit-tea':
      return (
        <svg viewBox="0 0 120 120" className={sizeClass} fill="none" aria-hidden="true">
          <path d="M46 42 Q42 32 48 24 M62 40 Q58 30 64 22" stroke={c2} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M34 52 H82 V68 A22 22 0 0 1 34 68 Z" fill={accent} fillOpacity="0.24" stroke={accent} strokeWidth="2" />
          <path d="M82 56 A8 8 0 0 1 82 70" stroke={accent} strokeWidth="2" />
        </svg>
      );

    default:
      return null;
  }
}

export default function OccasionMotifOverlay({ cfg, compact = false }) {
  const m = cfg.motif || '';

  return (
    <>
      <PatternBackdrop pattern={cfg.pattern} accent={cfg.accent} secondary={cfg.secondary} />

      {/* 4 Signature Full-Bleed Christmas Fine-Art Compositions */}
      {m === 'winter-botanical' && (
        <WinterBotanicalArt accent={cfg.accent} secondary={cfg.secondary} compact={compact} />
      )}
      {m === 'sapphire-baubles' && (
        <SapphireBaublesArt compact={compact} />
      )}
      {m === 'glitter-snowflake' && (
        <GlitterSnowflakeArt accent={cfg.accent} compact={compact} />
      )}
      {m === 'watercolor-pine' && (
        <WatercolorPineArt accent={cfg.accent} secondary={cfg.secondary} compact={compact} />
      )}

      {/* Full-bleed Artistic Compositions across ALL other occasions */}
      {(m === 'mandap-arch' || m === 'floral-garland' || m === 'arabesque-arch' || m === 'diya-lamps' || m === 'rangoli-mandala' || m === 'tamil-kolam' || m === 'pookalam-kasavu') && (
        <FestiveArchArt accent={cfg.accent} secondary={cfg.secondary} compact={compact} />
      )}
      {m === 'holi-splash' && <HoliPowderFrameArt compact={compact} />}
      {(m === 'champagne-rays' || m === 'midnight-clock' || m === 'trophy-burst' || m === 'cinema-spotlight') && (
        <SunburstRaysArt accent={cfg.accent} secondary={cfg.secondary} compact={compact} />
      )}
      {(m === 'rose-silhouette' || m === 'botanical-leaves' || m === 'origami-crane' || m === 'sunlit-tea') && (
        <FloralCornersArt accent={cfg.accent} secondary={cfg.secondary} compact={compact} />
      )}
      {m === 'moon-crescent' && (
        <CrescentLanternsArt accent={cfg.accent} secondary={cfg.secondary} compact={compact} />
      )}
      {(m === 'cloud-cradle' || m === 'bunting-flags') && (
        <PastelCloudsArt accent={cfg.accent} secondary={cfg.secondary} compact={compact} />
      )}
      {(m === 'laurel-crest' || m === 'grad-cap' || m === 'golden-quill' || m === 'golden-rings') && (
        <LaurelCrestArt accent={cfg.accent} secondary={cfg.secondary} compact={compact} />
      )}

      {/* Decorative Corner Filigree for royal-frame & parchment */}
      {!compact && m !== 'winter-botanical' && (cfg.cardStyle === 'royal-frame' || cfg.cardStyle === 'parchment') && (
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

      {/* Subtle signature emblem for compact previews & non-fullscreen motifs */}
      {!['winter-botanical', 'sapphire-baubles', 'glitter-snowflake', 'watercolor-pine', 'holi-splash'].includes(m) && (
        <div
          className={`pointer-events-none absolute ${
            compact ? 'right-3 top-1/2 -translate-y-1/2' : 'right-6 top-16 sm:right-10 sm:top-20'
          }`}
        >
          <MotifArtwork motif={m} accent={cfg.accent} secondary={cfg.secondary} compact={compact} />
        </div>
      )}
    </>
  );
}
