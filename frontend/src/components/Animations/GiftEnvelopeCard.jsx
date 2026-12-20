import { useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Copy, Check, ExternalLink, Gift } from 'lucide-react';
import { playPopSound, playSparkleChime } from '../../utils/soundEffects';

export default function GiftEnvelopeCard({ giftConfig, accent, safePalette }) {
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!giftConfig || !giftConfig.giftEnabled) return null;

  const isRedPacket = giftConfig.giftStyle === 'red-packet';
  const isVoucher = giftConfig.giftStyle === 'gift-voucher';
  const codeOrLink = (giftConfig.giftCodeOrLink || '').trim();
  const isUrl = codeOrLink.startsWith('http://') || codeOrLink.startsWith('https://');

  const openEnvelope = () => {
    if (opened) return;
    setOpened(true);
    playPopSound();
    playSparkleChime(2);
    confetti({
      particleCount: 70,
      spread: 75,
      origin: { y: 0.65 },
      colors: [accent, '#fbbf24', '#fb7185', '#ffffff'],
    });
  };

  const copyCode = async () => {
    if (!codeOrLink) return;
    await navigator.clipboard.writeText(codeOrLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-md font-sans">
      {!opened ? (
        <motion.button
          type="button"
          onClick={openEnvelope}
          whileHover={{ scale: 1.03, y: -2 }}
          whileTap={{ scale: 0.96 }}
          className={`w-full rounded-2xl border-2 p-5 text-center shadow-xl transition cursor-pointer ${
            isRedPacket
              ? 'border-amber-300/60 bg-gradient-to-br from-rose-700 via-red-800 to-rose-950 text-amber-100'
              : isVoucher
              ? 'border-amber-300/60 bg-gradient-to-br from-indigo-900 via-slate-900 to-amber-950 text-white'
              : 'border-amber-300/60 bg-gradient-to-br from-amber-600 via-amber-700 to-yellow-900 text-amber-50'
          }`}
        >
          <Gift className="mx-auto h-9 w-9 text-amber-200 animate-bounce" />
          <p className="mt-2 font-serif text-lg font-bold">
            {giftConfig.giftTitle || 'A Digital Gift Envelope Awaits'}
          </p>
          {giftConfig.giftAmountOrHint && (
            <p className="mt-0.5 text-xs opacity-90">{giftConfig.giftAmountOrHint}</p>
          )}
          <span className="mt-3 inline-block rounded-full bg-black/30 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider">
            Tap to Unwrap Gift
          </span>
        </motion.button>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-2xl border-2 p-5 text-center backdrop-blur-[2px] space-y-3 shadow-2xl"
          style={{
            borderColor: accent,
            background: safePalette.safeSurface,
            color: safePalette.primaryText,
            textShadow: safePalette.textShadow,
          }}
        >
          <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: accent }}>
            {giftConfig.giftTitle || 'Digital Gift Unlocked'}
          </p>
          {giftConfig.giftAmountOrHint && (
            <p className="font-serif text-2xl font-bold">{giftConfig.giftAmountOrHint}</p>
          )}
          {giftConfig.giftNote && <p className="text-xs opacity-85">{giftConfig.giftNote}</p>}

          {codeOrLink && (
            <div className="pt-1 flex items-center justify-center gap-2">
              {isUrl ? (
                <a
                  href={codeOrLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-slate-950"
                  style={{ background: accent }}
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Claim Gift Link
                </a>
              ) : (
                <button
                  type="button"
                  onClick={copyCode}
                  className="inline-flex items-center gap-2 rounded-xl border border-dashed px-4 py-2 text-xs font-mono font-bold"
                  style={{ borderColor: accent, color: accent }}
                >
                  <span>{codeOrLink}</span>
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
