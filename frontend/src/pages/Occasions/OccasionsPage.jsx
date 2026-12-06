import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import OccasionCard from '../../components/OccasionCard/OccasionCard';
import { wishoraApi } from '../../services/api';
import { useGreetingDraft } from '../../contexts/GreetingDraftContext';

export default function OccasionsPage() {
  const [occasions, setOccasions] = useState([]);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const { draft, updateDraft, resetDraftWith } = useGreetingDraft();
  const navigate = useNavigate();

  useEffect(() => {
    wishoraApi
      .getOccasions()
      .then(setOccasions)
      .finally(() => setLoading(false));
  }, []);

  const categories = ['All', ...new Set(occasions.map((o) => o.category))];
  const filtered = category === 'All' ? occasions : occasions.filter((o) => o.category === category);

  const handleSelect = (occ) => {
    const occPatch = { occasionId: occ.id, occasionSlug: occ.slug, occasionName: occ.name };
    if (draft.occasionId !== occ.id) {
      resetDraftWith(occPatch, { step: 1, unlockStep: 2 });
    } else {
      updateDraft(occPatch, { step: 1, unlockStep: 2 });
    }
    navigate(`/themes?occasionId=${occ.id}`);
  };

  return (
    <div className="wishora-shell py-8 sm:py-12">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-amber-500">
          <Sparkles className="h-3.5 w-3.5" /> Step 1 of Your Surprise
        </span>
        <h1 className="mt-2 font-serif text-4xl font-bold">Select an Occasion</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Choose the celebration you are crafting for. Every occasion unlocks curated visual themes, music, and AI prompts.
        </p>
      </div>

      <div className="md:hidden mt-5">
        <Link
          to="/themes"
          className="flex items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-400/15 via-rose-500/10 to-indigo-500/10 p-4 text-left"
        >
          <div>
            <p className="text-xs font-bold text-amber-500 dark:text-amber-300">✨ Prefer a General Theme?</p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              Skip occasions and jump straight into general themes.
            </p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-amber-400" />
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              category === cat
                ? 'bg-amber-400 text-slate-950'
                : 'border border-slate-200 dark:border-white/15 hover:bg-white/10'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-white/5" />
          ))}
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((occ) => (
            <OccasionCard key={occ.id} occasion={occ} onSelect={handleSelect} />
          ))}
        </div>
      )}
    </div>
  );
}
