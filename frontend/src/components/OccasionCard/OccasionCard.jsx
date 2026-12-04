import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import graduationArt from '../../assets/occasion-graduation.jpg';
import diwaliArt from '../../assets/occasion-diwali.jpg';

const LOCAL_OCCASION_FALLBACKS = {
  graduation: graduationArt,
  diwali: diwaliArt,
};

function resolveOccasionImage(occasion) {
  const raw = occasion?.previewImageUrl || '';
  const slug = String(occasion?.slug || '').toLowerCase();
  if (
    slug === 'graduation' ||
    raw.includes('photo-1523050854058-8df90110c9f1')
  ) {
    return graduationArt;
  }
  if (
    slug === 'diwali' ||
    raw.includes('photo-1574265932494-90f357432a99')
  ) {
    return diwaliArt;
  }
  return raw || LOCAL_OCCASION_FALLBACKS[slug] || '';
}

export default function OccasionCard({ occasion, onSelect }) {
  const [imgFailed, setImgFailed] = useState(false);
  const imageUrl = resolveOccasionImage(occasion);

  return (
    <motion.button
      type="button"
      onClick={() => onSelect(occasion)}
      whileHover={{ y: -4 }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-white/[0.04] text-left shadow-sm hover:shadow-glow transition-all"
    >
      <div className="relative h-44 w-full overflow-hidden bg-slate-900">
        {imageUrl && !imgFailed ? (
          <img
            src={imageUrl}
            alt={occasion.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-85"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-amber-500/20 to-indigo-600/30">
            <Sparkles className="h-8 w-8 text-amber-300" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-black/50 backdrop-blur-md px-2.5 py-1 text-[11px] font-medium text-amber-300 border border-white/15">
          {occasion.category}
        </span>
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
          <h3 className="font-serif text-xl font-bold text-white">{occasion.name}</h3>
          <span className="rounded-full bg-white/15 backdrop-blur-md px-2.5 py-0.5 text-[11px] text-white">
            {occasion.themeCount || 1}+ themes
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">{occasion.description}</p>
        <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300">
          Explore Themes <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
        </div>
      </div>
    </motion.button>
  );
}
